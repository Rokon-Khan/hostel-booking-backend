import { z } from "zod";

const updateProfile = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(80).optional(),
  phoneNumber: z.string().trim().max(25).optional().nullable(),
  address: z.string().trim().max(240).optional().nullable(),
  profession: z.string().trim().max(80).optional().nullable(),
  bio: z.string().trim().max(500).optional().nullable(),
  university: z.string().trim().max(150).optional().nullable(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional().nullable(),
  dateOfBirth: z.string().optional().nullable(),
});

const updateStatus = z.object({
  status: z.enum(["ACTIVE", "INACTIVE", "BLOCKED", "DELETED"]),
});

export const userValidation = {
  updateProfile,
  updateStatus,
};
