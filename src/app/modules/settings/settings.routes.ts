import { Router } from "express";
import { UserRole } from "../../../../generated/prisma/enums";
import { fileUploader } from "../../helpers/fileUploader";
import auth from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validateRequest";
import { SettingsController } from "./settings.controller";
import { settingsSchema, updateSettingsSchema } from "./settings.validation";

const router = Router();

const uploadFields = fileUploader.upload.fields([
  { name: "site_logo", maxCount: 1 },
  { name: "site_favicon", maxCount: 1 },
]);

router.post(
  "/",
  auth(UserRole.ADMIN),
  uploadFields,
  validateRequest(settingsSchema),
  SettingsController.createSettings,
);

router.patch(
  "/",
  auth(UserRole.ADMIN),
  uploadFields,
  validateRequest(updateSettingsSchema),
  SettingsController.updateSettings,
);

router.get("/", SettingsController.getSettings);
router.get("/logo-url", SettingsController.getLogoUrl);
router.get("/social-links", SettingsController.getSocialLinks);
router.get("/contact-info", SettingsController.getContactInfo);

export default router;
