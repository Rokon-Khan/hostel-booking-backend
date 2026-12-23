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

/**
 * @swagger
 * /settings:
 *   post:
 *     tags: [Settings]
 *     summary: Create site settings (Admin only, one-time)
 *     description: |
 *       Creates the global site settings record. Only one settings record is allowed.
 *       Send `site_logo` and `site_favicon` as image files via `multipart/form-data`.
 *       All other fields can be sent as form fields or JSON body fields.
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/CreateSettingsRequest'
 *     responses:
 *       201:
 *         description: Settings created successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Settings'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       409:
 *         description: Settings already exist
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post(
  "/",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  uploadFields,
  (req, res, next) => {
    console.log("data: ", req.body, req.files);
    next();
  },
  validateRequest(settingsSchema),
  SettingsController.createSettings,
);

/**
 * @swagger
 * /settings:
 *   patch:
 *     tags: [Settings]
 *     summary: Update site settings (Admin only)
 *     description: |
 *       Updates the global site settings. Send `site_logo` and/or `site_favicon` as image files
 *       via `multipart/form-data`. Old Cloudreve images are deleted automatically on replacement.
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/UpdateSettingsRequest'
 *     responses:
 *       200:
 *         description: Settings updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Settings'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Settings not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.patch(
  "/",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  uploadFields,
  (req, res, next) => {
    console.log("data: ", req.body, req.files);
    next();
  },
  validateRequest(updateSettingsSchema),
  SettingsController.updateSettings,
);

/**
 * @swagger
 * /settings:
 *   get:
 *     tags: [Settings]
 *     summary: Get full site settings (public)
 *     security: []
 *     responses:
 *       200:
 *         description: Full settings object
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Settings'
 *       404:
 *         description: Settings not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get("/", SettingsController.getSettings);

/**
 * @swagger
 * /settings/delivery-charges:
 *   get:
 *     tags: [Settings]
 *     summary: Get delivery charge zones (public)
 *     security: []
 *     responses:
 *       200:
 *         description: Array of delivery charge zones
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/DeliveryCharge'
 *       404:
 *         description: Settings not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get("/delivery-charges", SettingsController.getDeliveryCharges);

/**
 * @swagger
 * /settings/logo-url:
 *   get:
 *     tags: [Settings]
 *     summary: Get site logo and favicon URLs (public)
 *     security: []
 *     responses:
 *       200:
 *         description: Logo and favicon direct URLs
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         site_logo_url:
 *                           type: string
 *                           nullable: true
 *                           example: "https://cdn.example.com/logo.png"
 *                         site_favicon_url:
 *                           type: string
 *                           nullable: true
 *                           example: "https://cdn.example.com/favicon.ico"
 *       404:
 *         description: Settings not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get("/logo-url", SettingsController.getLogoUrl);

/**
 * @swagger
 * /settings/social-links:
 *   get:
 *     tags: [Settings]
 *     summary: Get social media links (public)
 *     security: []
 *     responses:
 *       200:
 *         description: Social media link arrays
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/SocialLinks'
 *       404:
 *         description: Settings not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get("/social-links", SettingsController.getSocialLinks);

/**
 * @swagger
 * /settings/contact-info:
 *   get:
 *     tags: [Settings]
 *     summary: Get contact and company info (public)
 *     security: []
 *     responses:
 *       200:
 *         description: Contact and company details
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/ContactInfo'
 *       404:
 *         description: Settings not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get("/contact-info", SettingsController.getContactInfo);

export default router;
