import express from "express";
import { UserRole } from "../../../../generated/prisma/client";
import auth from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validateRequest";
import { reviewController } from "./review.controller";
import { reviewValidation } from "./review.validation";

const router = express.Router();

router.post(
  "/",
   auth(UserRole.ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  validateRequest(reviewValidation.create),
  reviewController.create,
);

router.get(
  "/",
  auth(UserRole.ADMIN),
  reviewController.getAll,
);
router.get("/product/:productId", reviewController.getByProductId);


router.get("/:id", reviewController.getById);

router.patch(
  "/:id",
   auth(UserRole.ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  validateRequest(reviewValidation.update),
  reviewController.update,
);


router.patch(
  "/:id/status",
   auth(UserRole.ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  reviewController.updateStatus,
);

router.patch(
  "/:id/helpful",
  auth(UserRole.ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  reviewController.incrementHelpful,
);


router.delete(
  "/:id",
     auth(UserRole.ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
    reviewController.remove,
);

export const reviewRoutes = router;
