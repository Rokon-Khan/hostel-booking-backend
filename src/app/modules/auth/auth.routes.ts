import express from "express";
import { UserRole } from "../../../../generated/prisma/enums";
import auth from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validateRequest";
import { AuthController } from "./auth.controller";
import { AuthValidation } from "./auth.validation";

const router = express.Router();

// Existing endpoint kept + /register alias
router.post(
  "/registration",
  validateRequest(AuthValidation.registration),
  AuthController.registration,
);
router.post(
  "/register",
  validateRequest(AuthValidation.registration),
  AuthController.registration,
);

router.post(
  "/verify-email",
  validateRequest(AuthValidation.verifyEmail),
  AuthController.verifyEmail,
);

router.post(
  "/login",
  validateRequest(AuthValidation.loginUser),
  AuthController.loginUser,
);

router.post("/refresh-token", AuthController.refreshToken);

router.post(
  "/change-password",
  auth(UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  validateRequest(AuthValidation.changePassword),
  AuthController.changePassword,
);

router.post(
  "/forgot-password",
  validateRequest(AuthValidation.forgotPassword),
  AuthController.forgotPassword,
);

router.post(
  "/reset-password",
  validateRequest(AuthValidation.resetPassword),
  AuthController.resetPassword,
);

router.post(
  "/resend-otp",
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
