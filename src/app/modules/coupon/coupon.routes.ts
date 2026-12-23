import express from "express";
import { UserRole } from "../../../../generated/prisma/client";
import auth from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validateRequest";
import { couponController } from "./coupon.controller";
import { couponValidation } from "./coupon.validation";

const router = express.Router();

router.post(
  "/",
  auth(UserRole.ADMIN),
  validateRequest(couponValidation.create),
  couponController.create,
);

router.get("/", auth(UserRole.ADMIN), couponController.getAll);

router.post(
  "/validate",
  validateRequest(couponValidation.validate),
  couponController.validate,
);

router.get("/:id", auth(UserRole.ADMIN), couponController.getById);

router.patch(
  "/:id",
  auth(UserRole.ADMIN),
  validateRequest(couponValidation.update),
  couponController.update,
);

router.delete("/:id", auth(UserRole.ADMIN), couponController.remove);

export const couponRoutes = router;
