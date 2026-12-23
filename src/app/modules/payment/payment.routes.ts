import express from "express";
import { UserRole } from "../../../../generated/prisma/client";
import auth from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validateRequest";
import { paymentController } from "./payment.controller";
import { paymentValidation } from "./payment.validation";

const router = express.Router();

router.get(
  "/",
  auth(UserRole.ADMIN),
  paymentController.getAll,
);
router.get(
  "/:id",
  auth(UserRole.ADMIN),
  paymentController.getById,
);

router.get(
  "/order/:orderId",
   auth(UserRole.ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  paymentController.getByOrderId,
);


router.patch(
  "/:id/confirm-cod",
  auth(UserRole.ADMIN),
  validateRequest(paymentValidation.confirmCOD),
  paymentController.confirmCOD,
);

export const paymentRoutes = router;
