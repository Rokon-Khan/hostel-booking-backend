import httpStatus from "http-status";
import { UserRole } from "../../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import { IAuthUser } from "../../interfaces/common";
import { enqueueInvoiceJob } from "../../queues/invoice.queue";
import { generateInvoicePdf, InvoicePdfInput } from "../../utils/invoicePdf";

async function getAuthorizedInvoice(invoiceId: string, viewer: IAuthUser) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      payment: true,
      booking: {
        include: {
          seat: {
            include: {
              room: {
                include: {
                  hostel: { select: { managerId: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!invoice) {
    throw new ApiError(httpStatus.NOT_FOUND, "Invoice not found.");
  }

  const isStudent = invoice.studentId === viewer.id;
  const isManager = invoice.booking.seat.room.hostel.managerId === viewer.id;
  const isAdmin = viewer.role === UserRole.ADMIN;

  if (!isStudent && !isManager && !isAdmin) {
    throw new ApiError(httpStatus.FORBIDDEN, "Access denied.");
  }

  return invoice;
}

const getMyInvoices = async (student: IAuthUser) => {
  return prisma.invoice.findMany({
    where: { studentId: student.id },
    orderBy: { issuedAt: "desc" },
  });
};

const getInvoicePdfBuffer = async (invoiceId: string, viewer: IAuthUser) => {
  const invoice = await getAuthorizedInvoice(invoiceId, viewer);
  const snapshot = invoice.snapshot as InvoicePdfInput["snapshot"];

  const buffer = await generateInvoicePdf({
    invoiceNumber: invoice.invoiceNumber,
    status: invoice.status,
    issuedAt: invoice.issuedAt,
    currency: invoice.currency,
    subtotal: invoice.subtotal,
    totalAmount: invoice.totalAmount,
    snapshot,
  });

  return {
    filename: `${invoice.invoiceNumber}.pdf`,
    buffer,
  };
};

const resendInvoiceEmail = async (invoiceId: string, viewer: IAuthUser) => {
  const invoice = await getAuthorizedInvoice(invoiceId, viewer);
  await enqueueInvoiceJob(invoice.id);
  return { queued: true, invoiceNumber: invoice.invoiceNumber };
};

export const invoiceService = {
  getMyInvoices,
  getInvoicePdfBuffer,
  resendInvoiceEmail,
};
