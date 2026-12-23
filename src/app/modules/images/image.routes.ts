import { Router } from "express";
import { UserRole } from "../../../../generated/prisma/client";
import auth from "../../middlewares/auth.middleware";
import { uploadAvatar, uploadSingle } from "../../middlewares/uploadMiddleware";
import { validateParams } from "../../middlewares/validation.middleware";
import { ImageController } from "./image.controller";
import {
  uploadProductImageSchema,
  userIdParamSchema,
} from "./image.validation";

const router = Router();
const imageController = new ImageController();
const uploadProductImage = uploadSingle("image");

/**
 * @swagger
 * /images/{userId}/avatar:
 *   post:
 *     tags: [Images]
 *     summary: Upload or replace user avatar
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [avatar]
 *             properties:
 *               avatar:
 *                 type: string
 *                 format: binary
 *                 description: Avatar image file (jpg, png, webp — max 2MB)
 *     responses:
 *       200:
 *         description: Avatar uploaded successfully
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
 *                         public_id:
 *                           type: string
 *                         secure_url:
 *                           type: string
 *                         width:
 *                           type: integer
 *                         height:
 *                           type: integer
 *       400:
 *         description: No file provided or invalid user ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post(
  "/:userId/avatar",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.CUSTOMER, UserRole.STAFF),
  validateParams(userIdParamSchema),
  uploadAvatar,
  imageController.uploadUserAvatar,
);

/**
 * @swagger
 * /images/{productId}/image:
 *   post:
 *     tags: [Images]
 *     summary: Upload a product image
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Product ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Product image file
 *               altText:
 *                 type: string
 *                 description: Optional alt text
 *               position:
 *                 type: integer
 *                 description: Optional sort position
 *               isPrimary:
 *                 type: boolean
 *                 description: Mark as primary image
 *     responses:
 *       201:
 *         description: Product image uploaded successfully
 *       400:
 *         description: Invalid product ID or missing image file
 *       404:
 *         description: Product not found
 */
router.post(
  "/products/:productId/image",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.STAFF),
  validateParams(uploadProductImageSchema),
  uploadProductImage,
  imageController.uploadProductImage,
);

/**
 * @swagger
 * /images/{userId}/avatar:
 *   delete:
 *     tags: [Images]
 *     summary: Delete user avatar
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     responses:
 *       200:
 *         description: Avatar deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: User has no avatar
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.delete(
  "/:userId/avatar",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.CUSTOMER, UserRole.STAFF),
  validateParams(userIdParamSchema),
  imageController.deleteUserAvatar,
);

/**
 * @swagger
 * /images/optimize:
 *   get:
 *     tags: [Images]
 *     summary: Generate an optimized Cloudinary URL for a given public ID
 *     security: []
 *     parameters:
 *       - in: query
 *         name: publicId
 *         required: true
 *         schema:
 *           type: string
 *         description: Cloudinary public ID of the image
 *         example: "avatars/user_1_avatar"
 *     responses:
 *       200:
 *         description: Optimized URL generated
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
 *                         url:
 *                           type: string
 *                           example: "https://res.cloudinary.com/demo/image/upload/q_auto,f_auto/avatars/user_1_avatar"
 *       400:
 *         description: Public ID is required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get("/optimize", imageController.getOptimizedUrl);

/**
 * @swagger
 * /images/banners/image:
 *   post:
 *     tags: [Images]
 *     summary: Upload banner image (Admin only)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Banner image uploaded successfully
 */
router.post(
  "/banners/image",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  uploadSingle("image"),
  imageController.uploadBannerImage,
);

/**
 * @swagger
 * /images/blogs/{blogId}/image:
 *   post:
 *     tags: [Images]
 *     summary: Upload blog cover image (Admin/Staff)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: blogId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Blog cover image uploaded successfully
 */
router.post(
  "/blogs/:blogId/image",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.STAFF),
  uploadSingle("image"),
  imageController.uploadBlogCoverImage,
);

/**
 * @swagger
 * /images/reviews/image:
 *   post:
 *     tags: [Images]
 *     summary: Upload review image
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Review image uploaded successfully
 */
router.post(
  "/reviews/image",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.CUSTOMER, UserRole.STAFF),
  uploadSingle("image"),
  imageController.uploadReviewImage,
);

export default router;
