import express from "express";
import { UserRole } from "../../../../generated/prisma/client";
import auth from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validateRequest";
import { bannerController } from "./banner.controller";
import { bannerValidation } from "./banner.validation";

const router = express.Router();

router.post(
  "/",
  auth(UserRole.ADMIN),
  validateRequest(bannerValidation.create),
  bannerController.create,
);

router.get("/", bannerController.getAllPublic);

router.get("/admin", auth(UserRole.ADMIN), bannerController.getAllAdmin);

router.get("/:id", bannerController.getById);

router.patch(
  "/:id",
  auth(UserRole.ADMIN),
  validateRequest(bannerValidation.update),
  bannerController.update,
);
router.delete("/:id", auth(UserRole.ADMIN), bannerController.remove);

export const bannerRoutes = router;
