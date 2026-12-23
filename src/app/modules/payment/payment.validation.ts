import { z } from "zod";

const confirmCOD = z.object({
  note: z.string().optional(),
});

export const paymentValidation = { confirmCOD };
