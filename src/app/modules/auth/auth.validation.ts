import { z } from "zod";

const registration = z.object({
  email: z.email("Invalid email format").transform((v) => v.trim().toLowerCase()),
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name is too long"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password is too long"),
  // Ignored on server — every registration is forced to STUDENT role
  phoneNumber: z.string().trim().min(6).max(20).optional(),
  gender: z.enum(["MALE", "FEMALE"], {
    message: "Please select your gender (Male or Female).",
  }),
  university: z.string().trim().max(120).optional(),
});

const verifyEmail = z.object({
  email: z.email("Invalid email format").transform((v) => v.trim().toLowerCase()),
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
});

const loginUser = z.object({
  email: z.email("Invalid email format").transform((v) => v.trim().toLowerCase()),
  password: z.string().min(1, "Password is required"),
});

const changePassword = z.object({
  oldPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(72, "New password is too long"),
});

const forgotPassword = z.object({
  email: z.email("Invalid email format").transform((v) => v.trim().toLowerCase()),
});

const resetPassword = z.object({
  email: z.email("Invalid email format").transform((v) => v.trim().toLowerCase()),
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(72, "New password is too long"),
});

const resendOTP = z.object({
  email: z.email("Invalid email format").transform((v) => v.trim().toLowerCase()),
  purpose: z.enum(["email_verification", "password_reset"]).default("email_verification"),
});

export const AuthValidation = {
  registration,
  verifyEmail,
  loginUser,
  changePassword,
  forgotPassword,
  resetPassword,
  resendOTP,
};
