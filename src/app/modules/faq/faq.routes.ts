import express from "express";
import { UserRole } from "../../../../generated/prisma/client";
import auth from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validateRequest";
import { faqController } from "./faq.controller";
import { faqValidation } from "./faq.validation";

const router = express.Router();

/**
 * @swagger
 * /faqs:
 *   post:
 *     tags: [FAQs]
 *     summary: Create a new FAQ (Admin only)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateFAQRequest'
 *     responses:
 *       201:
 *         description: FAQ created successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/FAQ'
 */
router.post(
  "/",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  validateRequest(faqValidation.create),
  faqController.create,
);

/**
 * @swagger
 * /faqs:
 *   get:
 *     tags: [FAQs]
 *     summary: Get active FAQs for public display (position sorted)
 *     security: []
 *     parameters:
 *       - in: query
 *         name: searchTerm
 *         schema:
 *           type: string
 *         description: Search by question or answer
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by FAQ category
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
 *           default: position
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *     responses:
 *       200:
 *         description: List of FAQs
 */
router.get("/", faqController.getAllPublic);

/**
 * @swagger
 * /faqs/admin:
 *   get:
 *     tags: [FAQs]
 *     summary: Get all FAQs (including inactive) (Admin only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: searchTerm
 *         schema:
 *           type: string
 *       - in: query
 *         name: category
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
 *         description: List of all FAQs
 */
router.get(
  "/admin",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  faqController.getAllAdmin,
);

/**
 * @swagger
 * /faqs/{id}:
 *   get:
 *     tags: [FAQs]
 *     summary: Get an FAQ by ID
 *     security: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: FAQ details
 */
router.get("/:id", faqController.getById);

/**
 * @swagger
 * /faqs/{id}:
 *   patch:
 *     tags: [FAQs]
 *     summary: Update an FAQ (Admin only)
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
 *             $ref: '#/components/schemas/UpdateFAQRequest'
 *     responses:
 *       200:
 *         description: FAQ updated successfully
 */
router.patch(
  "/:id",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  validateRequest(faqValidation.update),
  faqController.update,
);

/**
 * @swagger
 * /faqs/{id}:
 *   delete:
 *     tags: [FAQs]
 *     summary: Delete an FAQ (Admin only)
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
 *         description: FAQ deleted successfully
 */
router.delete(
  "/:id",
  auth(UserRole.SUPER_ADMIN, UserRole.ADMIN),
  faqController.remove,
);

export const faqRoutes = router;
