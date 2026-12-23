import express from "express";
import { UserRole } from "../../../../generated/prisma/client";
import auth from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validateRequest";
import { bannerController } from "./banner.controller";
import { bannerValidation } from "./banner.validation";

const router = express.Router();

/**
 * @swagger
 * /banners:
 *   post:
 *     tags: [Banners]
 *     summary: Create a banner (Admin only). Image needs to be uploaded first via /images/banners/image.
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateBannerRequest'
 *     responses:
 *       201:
 *         description: Banner created successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Banner'
 */
router.post(
  "/",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  validateRequest(bannerValidation.create),
  bannerController.create,
);

/**
 * @swagger
 * /banners:
 *   get:
 *     tags: [Banners]
 *     summary: Get active banners for public display (filtered by scheduling and status)
 *     security: []
 *     parameters:
 *       - in: query
 *         name: searchTerm
 *         schema:
 *           type: string
 *         description: Search by banner title
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           default: sortOrder
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *     responses:
 *       200:
 *         description: List of active banners
 */
router.get("/", bannerController.getAllPublic);

/**
 * @swagger
 * /banners/admin:
 *   get:
 *     tags: [Banners]
 *     summary: Get all banners (including inactive/scheduled) (Admin only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: searchTerm
 *         schema:
 *           type: string
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: List of all banners
 */
router.get(
  "/admin",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  bannerController.getAllAdmin,
);

/**
 * @swagger
 * /banners/{id}:
 *   get:
 *     tags: [Banners]
 *     summary: Get a banner by ID
 *     security: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Banner details
 */
router.get("/:id", bannerController.getById);

/**
 * @swagger
 * /banners/{id}:
 *   patch:
 *     tags: [Banners]
 *     summary: Update banner details (Admin only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateBannerRequest'
 *     responses:
 *       200:
 *         description: Banner updated successfully
 */
router.patch(
  "/:id",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  validateRequest(bannerValidation.update),
  bannerController.update,
);

/**
 * @swagger
 * /banners/{id}:
 *   delete:
 *     tags: [Banners]
 *     summary: Delete a banner (Admin only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Banner deleted successfully
 */
router.delete(
  "/:id",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  bannerController.remove,
);

export const bannerRoutes = router;
