import express from "express";
import { UserRole } from "../../../../generated/prisma/enums";
import auth from "../../middlewares/auth.middleware";
import { validateQuery, validateRequest } from "../../middlewares/validateRequest";
import { paymentController } from "./payment.controller";
import { paymentValidation } from "./payment.validation";

const router = express.Router();

router.post(
  "/checkout-session",
  auth(UserRole.STUDENT, UserRole.ADMIN),
  validateRequest(paymentValidation.createCheckoutSession),
  paymentController.createCheckoutSession,
);

router.get(
  "/session/:sessionId",
  auth(UserRole.STUDENT, UserRole.MANAGER, UserRole.ADMIN),
  paymentController.getSessionStatus,
);

router.get(
  "/me",
  auth(UserRole.STUDENT, UserRole.ADMIN),
  validateQuery(paymentValidation.listPaymentsQuery),
  paymentController.getMyPayments,
);

export const paymentRoutes = router;
