import httpStatus from "http-status";
import Stripe from "stripe";
import { Prisma } from "../../../../generated/prisma/client";
import {
  BookingStatus,
  InvoiceStatus,
  PaymentStatus,
  UserRole,
} from "../../../../generated/prisma/enums";
import config from "../../../config";
import { getStripe, isStripeConfigured } from "../../../config/stripe.config";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import {
  buildPaginationMeta,
  paginationHelper,
} from "../../helpers/paginationHelper";
import { IAuthUser } from "../../interfaces/common";
import { enqueueInvoiceJob } from "../../queues/invoice.queue";
import { writeAuditLog } from "../../utils/auditLog";
import { buildDateRangeFilter } from "../../utils/dateFilter";
import { sendRefundEmail } from "../../utils/emailTemplates";
import logger from "../../utils/logger";

export interface PaymentFilterParams {
  search?: string;
  status?: PaymentStatus;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

const paymentInclude = {
  invoice: {
    select: {
      id: true,
      invoiceNumber: true,
      status: true,
      pdfUrl: true,
      issuedAt: true,
      emailedAt: true,
    },
  },
  booking: {
    include: {
      student: {
        select: { id: true, fullName: true, email: true, phoneNumber: true },
      },
      seat: {
        include: {
          room: {
            include: {
              hostel: {
                select: {
                  id: true,
                  name: true,
                  city: true,
                  area: true,
                  address: true,
                  managerId: true,
                },
              },
            },
          },
        },
      },
    },
  },
} as const;

async function generateInvoiceNumber(
  tx: Prisma.TransactionClient,
): Promise<string> {
  const year = new Date().getUTCFullYear();
  const count = await tx.invoice.count();
  const candidate = `THK-INV-${year}-${String(count + 1).padStart(5, "0")}`;
  const exists = await tx.invoice.findUnique({
    where: { invoiceNumber: candidate },
  });
  if (!exists) return candidate;
  return `THK-INV-${year}-${String(count + 1).padStart(5, "0")}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
}

function buildPaymentSearchAndDateWhere(
  params: PaymentFilterParams,
): Prisma.PaymentWhereInput[] {
  const conditions: Prisma.PaymentWhereInput[] = [];
  if (params.status) {
    conditions.push({ status: params.status });
  }
  const dateFilter = buildDateRangeFilter(params.dateFrom, params.dateTo);
  if (dateFilter) {
    conditions.push({ createdAt: dateFilter });
  }
  if (params.search) {
    conditions.push({
      OR: [
        { stripeSessionId: { contains: params.search, mode: "insensitive" } },
        {
          stripePaymentIntentId: {
            contains: params.search,
            mode: "insensitive",
          },
        },
        {
          invoice: {
            invoiceNumber: { contains: params.search, mode: "insensitive" },
          },
        },
        {
          booking: {
            student: {
              fullName: { contains: params.search, mode: "insensitive" },
            },
          },
        },
        {
          booking: {
            student: {
              email: { contains: params.search, mode: "insensitive" },
            },
          },
        },
        {
          booking: {
            seat: {
              room: {
                hostel: {
                  name: { contains: params.search, mode: "insensitive" },
                },
              },
            },
          },
        },
      ],
    });
  }
  return conditions;
}

/**
 * Shared atomic helper used by both the Stripe webhook AND Admin server-to-server reconciliation.
 * Never trusts client input — accepts only a Stripe.Checkout.Session retrieved/verified from Stripe.
 */
async function finalizeCheckoutSessionTx(
  tx: Prisma.TransactionClient,
  session: Stripe.Checkout.Session,
): Promise<string | null> {
  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : (session.payment_intent?.id ?? null);

  const payment = await tx.payment.findUnique({
    where: { stripeSessionId: session.id },
    include: {
      invoice: true,
      booking: {
        include: {
          student: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phoneNumber: true,
            },
          },
          seat: {
            include: {
              room: {
                include: { hostel: true },
              },
            },
          },
        },
      },
    },
  });

  if (!payment) {
    logger.warn(
      { sessionId: session.id, bookingId: session.metadata?.bookingId },
      "Payment record not found for checkout.session.completed",
    );
    return null;
  }

  const paidAt = new Date();

  if (payment.status !== PaymentStatus.SUCCEEDED) {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.SUCCEEDED,
        stripePaymentIntentId: paymentIntentId,
        paidAt,
      },
    });
  }

  if (payment.booking.status !== BookingStatus.PAID) {
    await tx.booking.update({
      where: { id: payment.bookingId },
      data: {
        status: BookingStatus.PAID,
        paidAt,
      },
    });
  }

  await tx.payment.updateMany({
    where: {
      bookingId: payment.bookingId,
      id: { not: payment.id },
      status: PaymentStatus.PENDING,
    },
    data: { status: PaymentStatus.EXPIRED },
  });

  if (!payment.invoice) {
    const invoiceNumber = await generateInvoiceNumber(tx);
    const b = payment.booking;
    const h = b.seat.room.hostel;
    const r = b.seat.room;

    const invoice = await tx.invoice.create({
      data: {
        invoiceNumber,
        paymentId: payment.id,
        bookingId: b.id,
        studentId: b.studentId,
        currency: payment.currency,
        subtotal: payment.amount,
        totalAmount: payment.amount,
        status: InvoiceStatus.ISSUED,
        issuedAt: paidAt,
        snapshot: {
          studentName: b.student.fullName,
          studentEmail: b.student.email,
          studentPhone: b.student.phoneNumber,
          hostelName: h.name,
          hostelAddress: `${h.address}, ${h.area}, ${h.city}`,
          roomNumber: r.roomNumber,
          floor: r.floor,
          isAc: r.isAc,
          seatLabel: b.seat.label,
          startDate: b.startDate.toISOString().slice(0, 10),
          months: b.months,
          monthlyRent: b.monthlyRent,
          totalAmount: payment.amount,
          stripeSessionId: session.id,
          stripePaymentIntentId: paymentIntentId,
        },
      },
    });
    return invoice.id;
  }

  return null;
}

const createCheckoutSession = async (student: IAuthUser, bookingId: string) => {
  if (!isStripeConfigured()) {
    throw new ApiError(
      httpStatus.SERVICE_UNAVAILABLE,
      "Stripe is not configured on this server.",
    );
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      student: { select: { id: true, email: true, fullName: true } },
      seat: {
        include: {
          room: {
            include: { hostel: true },
          },
        },
      },
      payments: {
        where: { status: PaymentStatus.PENDING },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!booking) throw new ApiError(httpStatus.NOT_FOUND, "Booking not found.");
  if (booking.studentId !== student.id && student.role !== UserRole.ADMIN) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "You can only pay for your own booking.",
    );
  }
  if (booking.status !== BookingStatus.APPROVED) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Only approved bookings can proceed to payment.",
    );
  }

  const nowMs = Date.now();
  if (booking.paymentDueAt && booking.paymentDueAt.getTime() <= nowMs) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "The payment window for this booking has expired.",
    );
  }

  const stripe = getStripe();

  for (const pendingPayment of booking.payments) {
    if (pendingPayment.stripeSessionId.startsWith("cs_")) {
      try {
        const existingSession = await stripe.checkout.sessions.retrieve(
          pendingPayment.stripeSessionId,
        );
        if (existingSession.status === "open" && existingSession.url) {
          return {
            sessionId: existingSession.id,
            url: existingSession.url,
            paymentId: pendingPayment.id,
            reused: true,
          };
        }
        if (existingSession.status === "expired") {
          await prisma.payment.update({
            where: { id: pendingPayment.id },
            data: { status: PaymentStatus.EXPIRED },
          });
        }
      } catch {
        // Ignore retrieval failure and create a fresh session
      }
    }
  }

  const minExpiresAt = Math.floor((nowMs + 31 * 60 * 1000) / 1000);
  const maxExpiresAt = Math.floor((nowMs + 23.5 * 60 * 60 * 1000) / 1000);
  let expiresAt = maxExpiresAt;

  if (booking.paymentDueAt) {
    const dueUnix = Math.floor(booking.paymentDueAt.getTime() / 1000);
    if (dueUnix < minExpiresAt) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Less than 30 minutes remain before the payment deadline. Please ask the manager to re-approve.",
      );
    }
    expiresAt = Math.min(dueUnix, maxExpiresAt);
  }

  const frontendUrl = config.frontend_url.replace(/\/$/, "");
  const hostel = booking.seat.room.hostel;
  const room = booking.seat.room;

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: booking.student.email,
    expires_at: expiresAt,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "bdt",
          unit_amount: booking.totalAmount,
          product_data: {
            name: `${hostel.name} — Room ${room.roomNumber}, Seat ${booking.seat.label}`,
            description: `${booking.months} month(s) starting ${booking.startDate.toISOString().slice(0, 10)}`,
          },
        },
      },
    ],
    metadata: {
      bookingId: booking.id,
      studentId: booking.studentId,
    },
    success_url: `${frontendUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${frontendUrl}/payment/cancel?booking_id=${booking.id}`,
  });

  if (!session.url) {
    throw new ApiError(
      httpStatus.BAD_GATEWAY,
      "Stripe did not return a checkout URL.",
    );
  }

  const payment = await prisma.payment.create({
    data: {
      bookingId: booking.id,
      amount: booking.totalAmount,
      currency: "bdt",
      status: PaymentStatus.PENDING,
      stripeSessionId: session.id,
    },
  });

  return {
    sessionId: session.id,
    url: session.url,
    paymentId: payment.id,
    reused: false,
  };
};

// Strictly read-only status endpoint for /payment/success page (never mutates DB!)
const getSessionStatus = async (sessionId: string, viewer: IAuthUser) => {
  const payment = await prisma.payment.findUnique({
    where: { stripeSessionId: sessionId },
    include: paymentInclude,
  });

  if (!payment) {
    throw new ApiError(httpStatus.NOT_FOUND, "Payment session not found.");
  }

  const isOwner = payment.booking.studentId === viewer.id;
  const isManager = payment.booking.seat.room.hostel.managerId === viewer.id;
  if (!isOwner && !isManager && viewer.role !== UserRole.ADMIN) {
    throw new ApiError(httpStatus.FORBIDDEN, "Access denied.");
  }

  return payment;
};

const getMyPayments = async (
  student: IAuthUser,
  params: PaymentFilterParams = {},
) => {
  const { page, limit, skip } = paginationHelper.calculatePagination(params);
  const andConditions: Prisma.PaymentWhereInput[] = [
    { booking: { studentId: student.id } },
    ...buildPaymentSearchAndDateWhere(params),
  ];
  const where: Prisma.PaymentWhereInput = { AND: andConditions };

  const baseWhere: Prisma.PaymentWhereInput = {
    booking: { studentId: student.id },
  };

  const [data, total, succeededAgg, refundedAgg] = await Promise.all([
    prisma.payment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: paymentInclude,
    }),
    prisma.payment.count({ where }),
    prisma.payment.aggregate({
      where: { ...baseWhere, status: PaymentStatus.SUCCEEDED },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.payment.aggregate({
      where: { ...baseWhere, status: PaymentStatus.REFUNDED },
      _sum: { amount: true },
      _count: { _all: true },
    }),
  ]);

  return {
    meta: buildPaginationMeta(page, limit, total),
    data: {
      payments: data,
      summary: {
        totalPaid: succeededAgg._sum.amount ?? 0,
        succeededCount: succeededAgg._count._all,
        totalRefunded: refundedAgg._sum.amount ?? 0,
        refundedCount: refundedAgg._count._all,
        totalAttempts: total,
      },
    },
  };
};

const listManagerPayments = async (
  actor: IAuthUser,
  params: PaymentFilterParams = {},
) => {
  const { page, limit, skip } = paginationHelper.calculatePagination(params);

  const scopeWhere: Prisma.PaymentWhereInput =
    actor.role === UserRole.ADMIN
      ? {}
      : {
          booking: {
            seat: { room: { hostel: { managerId: actor.id } } },
          },
        };

  const andConditions: Prisma.PaymentWhereInput[] = [
    ...(Object.keys(scopeWhere).length ? [scopeWhere] : []),
    ...buildPaymentSearchAndDateWhere(params),
  ];
  const where: Prisma.PaymentWhereInput = andConditions.length
    ? { AND: andConditions }
    : {};

  const [data, total, succeededAgg, refundedAgg, pendingCount] =
    await Promise.all([
      prisma.payment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: paymentInclude,
      }),
      prisma.payment.count({ where }),
      prisma.payment.aggregate({
        where: { ...scopeWhere, status: PaymentStatus.SUCCEEDED },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.payment.aggregate({
        where: { ...scopeWhere, status: PaymentStatus.REFUNDED },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.payment.count({
        where: { ...scopeWhere, status: PaymentStatus.PENDING },
      }),
    ]);

  return {
    meta: buildPaginationMeta(page, limit, total),
    data: {
      payments: data,
      summary: {
        collected: succeededAgg._sum.amount ?? 0,
        succeededCount: succeededAgg._count._all,
        refunded: refundedAgg._sum.amount ?? 0,
        refundedCount: refundedAgg._count._all,
        pendingCount,
      },
    },
  };
};

const handleStripeWebhook = async (rawBody: Buffer, signature: string) => {
  if (!config.stripe.webhook_secret) {
    throw new ApiError(
      httpStatus.INTERNAL_SERVER_ERROR,
      "STRIPE_WEBHOOK_SECRET is not configured.",
    );
  }

  const stripe = getStripe();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      config.stripe.webhook_secret,
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid signature";
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      `Webhook signature verification failed: ${message}`,
    );
  }

  const alreadyProcessed = await prisma.stripeEvent.findUnique({
    where: { id: event.id },
  });
  if (alreadyProcessed) {
    return { received: true, duplicate: true };
  }

  let invoiceToEnqueue: string | null = null;

  await prisma.$transaction(async (tx) => {
    await tx.stripeEvent.create({
      data: { id: event.id, type: event.type },
    });

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      invoiceToEnqueue = await finalizeCheckoutSessionTx(tx, session);
    } else if (event.type === "checkout.session.expired") {
      const session = event.data.object as Stripe.Checkout.Session;
      await tx.payment.updateMany({
        where: {
          stripeSessionId: session.id,
          status: PaymentStatus.PENDING,
        },
        data: { status: PaymentStatus.EXPIRED },
      });
    } else if (event.type === "payment_intent.payment_failed") {
      const intent = event.data.object as Stripe.PaymentIntent;
      await tx.payment.updateMany({
        where: {
          stripePaymentIntentId: intent.id,
          status: PaymentStatus.PENDING,
        },
        data: { status: PaymentStatus.FAILED },
      });
    } else if (event.type === "charge.refunded") {
      const charge = event.data.object as Stripe.Charge;
      const paymentIntentId =
        typeof charge.payment_intent === "string"
          ? charge.payment_intent
          : charge.payment_intent?.id;
      if (paymentIntentId) {
        const payment = await tx.payment.findUnique({
          where: { stripePaymentIntentId: paymentIntentId },
        });
        if (payment && payment.status !== PaymentStatus.REFUNDED) {
          const refundedAt = new Date();
          await tx.payment.update({
            where: { id: payment.id },
            data: { status: PaymentStatus.REFUNDED, refundedAt },
          });
          await tx.invoice.updateMany({
            where: { paymentId: payment.id },
            data: { status: InvoiceStatus.REFUNDED },
          });
        }
      }
    }
  });

  if (invoiceToEnqueue) {
    await enqueueInvoiceJob(invoiceToEnqueue);
  }

  logger.info(
    { eventId: event.id, eventType: event.type, invoiceQueued: Boolean(invoiceToEnqueue) },
    "Stripe webhook processed",
  );

  return { received: true };
};

/**
 * Admin-only server-to-server reconciliation against Stripe API for missed webhooks
 * (e.g. local dev before Stripe CLI was running). Never called from the student success page.
 */
const syncPaymentWithStripe = async (
  paymentId: string,
  admin: IAuthUser,
  ip?: string,
) => {
  if (!isStripeConfigured()) {
    throw new ApiError(
      httpStatus.SERVICE_UNAVAILABLE,
      "Stripe is not configured on this server.",
    );
  }

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: paymentInclude,
  });
  if (!payment) throw new ApiError(httpStatus.NOT_FOUND, "Payment not found.");
  if (!payment.stripeSessionId.startsWith("cs_")) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Cannot sync a payment without a valid Stripe Checkout session ID.",
    );
  }

  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(
    payment.stripeSessionId,
  );

  let invoiceToEnqueue: string | null = null;
  if (session.payment_status === "paid" || session.status === "complete") {
    invoiceToEnqueue = await prisma.$transaction(async (tx) => {
      const invoiceId = await finalizeCheckoutSessionTx(tx, session);
      await writeAuditLog(
        {
          actorId: admin.id,
          action: "PAYMENT_SYNCED",
          targetType: "Payment",
          targetId: payment.id,
          deviceIp: ip,
          metadata: {
            stripeSessionId: session.id,
            stripePaymentStatus: session.payment_status,
          },
        },
        tx,
      );
      return invoiceId;
    });
  } else if (session.status === "expired" && payment.status === PaymentStatus.PENDING) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: PaymentStatus.EXPIRED },
    });
  }

  if (invoiceToEnqueue) {
    await enqueueInvoiceJob(invoiceToEnqueue);
  }

  const updated = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: paymentInclude,
  });

  return {
    payment: updated,
    stripeStatus: session.status,
    stripePaymentStatus: session.payment_status,
    invoiceQueued: Boolean(invoiceToEnqueue),
  };
};

const refundPayment = async (
  paymentId: string,
  admin: IAuthUser,
  reason = "Refund issued by admin.",
  ip?: string,
) => {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: paymentInclude,
  });

  if (!payment) throw new ApiError(httpStatus.NOT_FOUND, "Payment not found.");
  if (payment.status !== PaymentStatus.SUCCEEDED) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Only successful payments can be refunded.",
    );
  }

  if (
    payment.stripePaymentIntentId &&
    !payment.stripePaymentIntentId.startsWith("pi_seed_") &&
    isStripeConfigured()
  ) {
    const stripe = getStripe();
    await stripe.refunds.create({
      payment_intent: payment.stripePaymentIntentId,
      reason: "requested_by_customer",
    });
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.REFUNDED,
        refundedAt: now,
      },
      include: paymentInclude,
    });

    await tx.invoice.updateMany({
      where: { paymentId: payment.id },
      data: { status: InvoiceStatus.REFUNDED },
    });

    await tx.booking.update({
      where: { id: payment.bookingId },
      data: {
        status: BookingStatus.CANCELLED,
        cancelReason: reason,
        cancelledAt: now,
      },
    });

    await tx.payment.updateMany({
      where: {
        bookingId: payment.bookingId,
        status: PaymentStatus.PENDING,
      },
      data: { status: PaymentStatus.EXPIRED },
    });

    await writeAuditLog(
      {
        actorId: admin.id,
        action: "REFUND_ISSUED",
        targetType: "Payment",
        targetId: payment.id,
        deviceIp: ip,
        metadata: {
          amount: payment.amount,
          bookingId: payment.bookingId,
          student: payment.booking.student.fullName,
        },
      },
      tx,
    );

    await writeAuditLog(
      {
        actorId: admin.id,
        action: "BOOKING_CANCELLED",
        targetType: "Booking",
        targetId: payment.bookingId,
        deviceIp: ip,
        metadata: {
          reason,
          hostel: payment.booking.seat.room.hostel.name,
        },
      },
      tx,
    );

    return updatedPayment;
  });

  void sendRefundEmail(payment.booking.student.email, {
    studentName: payment.booking.student.fullName,
    hostelName: payment.booking.seat.room.hostel.name,
    amount: payment.amount,
    reason,
  }).catch((err) =>
    logger.warn({ err, paymentId }, "Failed to send refund email"),
  );

  return updated;
};

export const paymentService = {
  createCheckoutSession,
  getSessionStatus,
  getMyPayments,
  listManagerPayments,
  handleStripeWebhook,
  syncPaymentWithStripe,
  refundPayment,
  paymentInclude,
  buildPaymentSearchAndDateWhere,
};
