import { z } from "zod";

const create = z.object({
  title: z.string().min(1, "Title is required"),
  image: z.string().min(1, "Image URL/public_id is required"),
  sortOrder: z.number().int().default(0),
  startsAt: z.string().datetime().optional().nullable(),
  endsAt: z.string().datetime().optional().nullable(),
  isActive: z.boolean().default(true),
});

const update = z.object({
  title: z.string().min(1).optional(),
  image: z.string().min(1).optional(),
  sortOrder: z.number().int().optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const bannerValidation = { create, update };
