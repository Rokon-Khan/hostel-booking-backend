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

router.post(
  "/:userId/avatar",
   auth(UserRole.ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  validateParams(userIdParamSchema),
  uploadAvatar,
  imageController.uploadUserAvatar,
);

router.post(
  "/products/:productId/image",
   auth(UserRole.ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  validateParams(uploadProductImageSchema),
  uploadProductImage,
  imageController.uploadProductImage,
);

router.delete(
  "/:userId/avatar",
  auth(UserRole.ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  validateParams(userIdParamSchema),
  imageController.deleteUserAvatar,
);


router.get("/optimize", imageController.getOptimizedUrl);


router.post(
  "/banners/image",
  auth(UserRole.ADMIN),
  uploadSingle("image"),
  imageController.uploadBannerImage,
);


router.post(
  "/blogs/:blogId/image",
   auth( UserRole.ADMIN, UserRole.MANAGER,),
  uploadSingle("image"),
  imageController.uploadBlogCoverImage,
);


router.post(
  "/reviews/image",
   auth(UserRole.ADMIN, UserRole.MANAGER),
  uploadSingle("image"),
  imageController.uploadReviewImage,
);

export default router;
