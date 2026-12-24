import express from "express";
import { UserRole } from "../../../../generated/prisma/enums";
import auth from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validateRequest";
import { reviewController } from "./review.controller";
import { reviewValidation } from "./review.validation";

const router = express.Router();

router.patch(
  "/:id",
  auth(UserRole.STUDENT, UserRole.ADMIN),
  validateRequest(reviewValidation.update),
  reviewController.updateReview,
);

router.delete(
  "/:id",
  auth(UserRole.STUDENT, UserRole.ADMIN),
  reviewController.deleteReview,
);

export const reviewRoutes = router;
