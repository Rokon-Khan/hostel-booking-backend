import { z } from "zod";

const createCheckoutSession = z.object({
  bookingId: z.string().uuid("Invalid booking ID"),
});

const refundPayment = z.object({
  reason: z.string().trim().min(3, "Provide a brief refund reason").max(300).optional(),
});

const listPaymentsQuery = z.object({
  search: z.string().trim().optional(),
  status: z
    .enum([
      "PENDING",
      "PROCESSING",
      "PAID",
      "FAILED",
      "REFUNDED",
      "PARTIALLY_REFUNDED",
      "CANCELLED",
      "SUCCEEDED",
      "EXPIRED",
    ])
    .optional(),
  dateFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .optional(),
  dateTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const paymentValidation = {
  createCheckoutSession,
  refundPayment,
  listPaymentsQuery,
};
