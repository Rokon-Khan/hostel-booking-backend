import { Router } from "express";
import { UserRole } from "../../../../generated/prisma/enums";
import auth from "../../middlewares/auth.middleware";
import { uploadAvatar, uploadSingle } from "../../middlewares/uploadMiddleware";
import { validateParams } from "../../middlewares/validation.middleware";
import { imageController } from "./image.controller";
import { hostelIdParamSchema, userIdParamSchema } from "./image.validation";

const router = Router();

router.post(
  "/:userId/avatar",
  auth(UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  validateParams(userIdParamSchema),
  uploadAvatar,
  imageController.uploadUserAvatar,
);

router.delete(
  "/:userId/avatar",
  auth(UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  validateParams(userIdParamSchema),
  imageController.deleteUserAvatar,
);

router.post(
  "/hostels/:hostelId/image",
  auth(UserRole.ADMIN, UserRole.MANAGER),
  validateParams(hostelIdParamSchema),
  uploadSingle("image"),
  imageController.uploadHostelImage,
);

router.post(
  "/banners/image",
  auth(UserRole.ADMIN),
  uploadSingle("image"),
  imageController.uploadBannerImage,
);

router.post(
  "/blogs/:blogId/image",
  auth(UserRole.ADMIN, UserRole.MANAGER),
  uploadSingle("image"),
  imageController.uploadBlogCoverImage,
);

export default router;
