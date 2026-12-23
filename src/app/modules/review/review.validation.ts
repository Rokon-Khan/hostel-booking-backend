import { z } from "zod";

const create = z.object({
  productId: z.number().int().positive("Product ID is required"),
  orderItemId: z.number().int().positive().optional().nullable(),
  rating: z.number().int().min(1).max(5, "Rating must be between 1 and 5"),
  title: z.string().optional().nullable(),
  comment: z.string().optional().nullable(),
  images: z.array(z.string()).default([]),
});

const update = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  title: z.string().nullable().optional(),
  comment: z.string().nullable().optional(),
  images: z.array(z.string()).optional(),
});

const updateStatus = z.object({
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "FLAGGED"]),
});

const addReply = z.object({
  reply: z.string().min(1, "Reply content cannot be empty"),
});

export const reviewValidation = { create, update, updateStatus, addReply };
