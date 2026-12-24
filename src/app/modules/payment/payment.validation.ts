import { z } from "zod";

const createCheckoutSession = z.object({
  bookingId: z.string().uuid("Invalid booking ID"),
});

const refundPayment = z.object({
  reason: z.string().trim().min(3, "Provide a brief refund reason").max(300).optional(),
});

export const paymentValidation = {
  createCheckoutSession,
  refundPayment,
};
