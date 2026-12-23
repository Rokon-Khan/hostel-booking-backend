import express from "express";
import { UserRole } from "../../../../generated/prisma/client";
import auth from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validateRequest";
import { faqController } from "./faq.controller";
import { faqValidation } from "./faq.validation";

const router = express.Router();

router.post(
  "/",
  auth(UserRole.ADMIN),
  validateRequest(faqValidation.create),
  faqController.create,
);

router.get("/", faqController.getAllPublic);

router.get("/admin", auth(UserRole.ADMIN), faqController.getAllAdmin);

router.get("/:id", faqController.getById);

router.delete("/:id", auth(UserRole.ADMIN), faqController.remove);

export const faqRoutes = router;
