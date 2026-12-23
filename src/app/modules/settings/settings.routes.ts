import { Router } from "express";
import multer from "multer";
import { UserRole } from "../../../../generated/prisma/browser";
import auth from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validateRequest";
import { SettingsController } from "./settings.controller";
import { settingsSchema, updateSettingsSchema } from "./settings.validation";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed"));
    }
    cb(null, true);
  },
});

const uploadFields = upload.fields([
  { name: "site_logo", maxCount: 1 },
  { name: "site_favicon", maxCount: 1 },
]);

router.post(
  "/",
  auth(UserRole.ADMIN),
  uploadFields,
  (req, res, next) => {
    console.log("data: ", req.body, req.files);
    next();
  },
  validateRequest(settingsSchema),
  SettingsController.createSettings,
);

router.patch(
  "/",
  auth(UserRole.ADMIN),
  uploadFields,
  (req, res, next) => {
    console.log("data: ", req.body, req.files);
    next();
  },
  validateRequest(updateSettingsSchema),
  SettingsController.updateSettings,
);

router.get("/", SettingsController.getSettings);

router.get("/delivery-charges", SettingsController.getDeliveryCharges);

router.get("/logo-url", SettingsController.getLogoUrl);

router.get("/social-links", SettingsController.getSocialLinks);

router.get("/contact-info", SettingsController.getContactInfo);

export default router;
