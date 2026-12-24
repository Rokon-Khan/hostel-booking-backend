import { Worker } from "bullmq";
import { BookingStatus, PaymentStatus } from "../../../generated/prisma/enums";
import config from "../../config";
import { createBullMQConnection } from "../../config/ioredis.config";
import { getStripe, isStripeConfigured } from "../../config/stripe.config";
import { prisma } from "../../lib/prisma";
import { fileUploader } from "../helpers/fileUploader";
import {
  BULLMQ_PREFIX,
  EXPIRY_QUEUE_NAME,
  INVOICE_QUEUE_NAME,
  InvoiceJobData,
  scheduleBookingExpiryJob,
} from "../queues/invoice.queue";
import { sendInvoiceEmail } from "../utils/emailTemplates";
import { generateInvoicePdf, InvoicePdfInput } from "../utils/invoicePdf";
import logger from "../utils/logger";

let invoiceWorker: Worker<InvoiceJobData> | null = null;
let expiryWorker: Worker | null = null;

export async function expireOverdueBookings(): Promise<number> {
  const now = new Date();
  const overdue = await prisma.booking.findMany({
    where: {
      status: BookingStatus.APPROVED,
      paymentDueAt: { lt: now },
    },
    include: {
      payments: {
        where: { status: PaymentStatus.PENDING },
      },
    },
  });

  if (overdue.length === 0) return 0;

  for (const booking of overdue) {
    // Expire open Stripe sessions outside DB transaction
    if (isStripeConfigured()) {
      const stripe = getStripe();
      for (const p of booking.payments) {
        if (p.stripeSessionId && p.stripeSessionId.startsWith("cs_")) {
          await stripe.checkout.sessions
            .expire(p.stripeSessionId)
            .catch((err) =>
              logger.warn(
                { err: err.message, sessionId: p.stripeSessionId },
                "Stripe session expire warning during auto-expiry",
              ),
            );
        }
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: BookingStatus.CANCELLED,
          cancelReason: "Payment window expired — cancelled automatically.",
          cancelledAt: now,
        },
      });
      await tx.payment.updateMany({
        where: {
          bookingId: booking.id,
          status: PaymentStatus.PENDING,
        },
        data: { status: PaymentStatus.EXPIRED },
      });
    });
  }

  logger.info({ count: overdue.length }, "Expired overdue approved bookings");
  return overdue.length;
}

export function startWorkers(): void {
  if (!config.redis.host) {
    logger.warn("Redis host not configured; BullMQ workers not started.");
    return;
  }

  invoiceWorker = new Worker<InvoiceJobData>(
    INVOICE_QUEUE_NAME,
    async (job) => {
      const { invoiceId } = job.data;
      const invoice = await prisma.invoice.findUnique({
        where: { id: invoiceId },
        include: { payment: true },
      });

      if (!invoice) {
        logger.warn({ invoiceId }, "Invoice not found for worker job");
        return;
      }

      const snapshot = invoice.snapshot as InvoicePdfInput["snapshot"];
      const pdfBuffer = await generateInvoicePdf({
        invoiceNumber: invoice.invoiceNumber,
        status: invoice.status,
        issuedAt: invoice.issuedAt,
        currency: invoice.currency,
        subtotal: invoice.subtotal,
        totalAmount: invoice.totalAmount,
        snapshot,
      });

      // Optionally archive PDF on Cloudinary
      let pdfUrl = invoice.pdfUrl;
      let pdfPublicId = invoice.pdfPublicId;
      if (config.cloudinary.cloud_name && config.cloudinary.api_key && !pdfUrl) {
        try {
          const uploaded = await fileUploader.uploadBufferToCloudinary(pdfBuffer, {
            folder: "thikana/invoices",
            publicId: invoice.invoiceNumber,
            resourceType: "raw",
            format: "pdf",
          });
          pdfUrl = uploaded.secure_url;
          pdfPublicId = uploaded.public_id;
        } catch (err) {
          logger.warn({ err, invoiceId }, "Cloudinary invoice PDF upload skipped");
        }
      }

      await sendInvoiceEmail(
        snapshot.studentEmail,
        {
          invoiceNumber: invoice.invoiceNumber,
          studentName: snapshot.studentName,
          hostelName: snapshot.hostelName,
          roomNumber: snapshot.roomNumber,
          seatLabel: snapshot.seatLabel,
          months: snapshot.months,
          startDate: snapshot.startDate,
          totalAmount: invoice.totalAmount,
          paidAt: invoice.payment.paidAt ?? invoice.issuedAt,
        },
        pdfBuffer,
      );

      await prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          pdfUrl,
          pdfPublicId,
          emailedAt: new Date(),
        },
      });

      logger.info({ invoiceId, invoiceNumber: invoice.invoiceNumber }, "Invoice PDF generated and emailed");
    },
    { connection: createBullMQConnection(), prefix: BULLMQ_PREFIX, concurrency: 3 },
  );

  invoiceWorker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, "Invoice worker job failed");
  });

  expiryWorker = new Worker(
    EXPIRY_QUEUE_NAME,
    async () => {
      await expireOverdueBookings();
    },
    { connection: createBullMQConnection(), prefix: BULLMQ_PREFIX, concurrency: 1 },
  );

  expiryWorker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, "Expiry worker job failed");
  });

  void scheduleBookingExpiryJob();
  logger.info("BullMQ workers started (invoice + booking expiry)");
}

export async function stopWorkers(): Promise<void> {
  await invoiceWorker?.close().catch(() => undefined);
  await expiryWorker?.close().catch(() => undefined);
  invoiceWorker = null;
  expiryWorker = null;
}
