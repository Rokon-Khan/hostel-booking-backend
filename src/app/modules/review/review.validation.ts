import { z } from "zod";

const create = z.object({
  rating: z.coerce.number().int().min(1, "Rating must be 1-5").max(5, "Rating must be 1-5"),
  comment: z
    .string()
    .trim()
    .min(12, "Please write at least 12 characters")
    .max(600, "Comment cannot exceed 600 characters"),
});

const update = z
  .object({
    rating: z.coerce.number().int().min(1).max(5).optional(),
    comment: z.string().trim().min(12).max(600).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Provide rating or comment");

export const reviewValidation = { create, update };
