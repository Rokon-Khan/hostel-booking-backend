import { z } from "zod";

const createBooking = z.object({
  seatId: z.string().uuid("Invalid seat ID"),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format"),
  months: z.coerce
    .number()
    .int("Stay length must be a whole number")
    .min(1, "Minimum stay is 1 month")
    .max(12, "Maximum stay is 12 months"),
  note: z.string().trim().max(300, "Note must be 300 characters or less").optional().nullable(),
});

const updateBooking = z
  .object({
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format")
      .optional(),
    months: z.coerce.number().int().min(1).max(12).optional(),
    note: z.string().trim().max(300).optional().nullable(),
  })
  .refine((v) => Object.keys(v).length > 0, "Provide at least one field to update");

const cancelBooking = z.object({
  reason: z.string().trim().max(300).optional(),
});

const rejectBooking = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Please provide a clear rejection reason (at least 5 characters)")
    .max(300),
});

const listBookingsQuery = z.object({
  status: z
    .enum(["PENDING", "APPROVED", "PAID", "COMPLETED", "REJECTED", "CANCELLED"])
    .optional(),
  search: z.string().trim().optional(),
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

export const bookingValidation = {
  createBooking,
  updateBooking,
  cancelBooking,
  rejectBooking,
  listBookingsQuery,
};
