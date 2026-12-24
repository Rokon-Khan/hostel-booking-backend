import { z } from "zod";

export const userIdParamSchema = z.object({
  userId: z.string().uuid("Invalid user ID"),
});

export const hostelIdParamSchema = z.object({
  hostelId: z.string().uuid("Invalid hostel ID"),
});
