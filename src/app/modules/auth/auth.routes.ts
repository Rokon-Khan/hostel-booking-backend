import express from "express";
import { UserRole } from "../../../../generated/prisma/enums";
import auth from "../../middlewares/auth.middleware";
import { authLimiter, otpLimiter } from "../../middlewares/rateLimiter";
import { validateRequest } from "../../middlewares/validateRequest";
import { AuthController } from "./auth.controller";
import { AuthValidation } from "./auth.validation";

const router = express.Router();

// Existing endpoint kept + /register alias
router.post(
  "/registration",
  authLimiter,
  validateRequest(AuthValidation.registration),
  AuthController.registration,
);
router.post(
  "/register",
  authLimiter,
  validateRequest(AuthValidation.registration),
  AuthController.registration,
);

router.post(
  "/verify-email",
  authLimiter,
  validateRequest(AuthValidation.verifyEmail),
  AuthController.verifyEmail,
);

router.post(
  "/login",
  authLimiter,
  validateRequest(AuthValidation.loginUser),
  AuthController.loginUser,
);

router.post("/refresh-token", authLimiter, AuthController.refreshToken);

router.post(
  "/change-password",
  auth(UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  validateRequest(AuthValidation.changePassword),
  AuthController.changePassword,
);

router.post(
  "/forgot-password",
  otpLimiter,
  validateRequest(AuthValidation.forgotPassword),
  AuthController.forgotPassword,
);

router.post(
  "/reset-password",
  otpLimiter,
  validateRequest(AuthValidation.resetPassword),
  AuthController.resetPassword,
);

router.post(
  "/resend-otp",
  otpLimiter,
  validateRequest(AuthValidation.resendOTP),
  AuthController.resendOTP,
);

router.get(
  "/me",
  auth(UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  AuthController.getMe,
);

router.post("/logout", AuthController.logout);

export const AuthRoutes = router;
