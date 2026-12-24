import express from "express";
import { UserRole } from "../../../../generated/prisma/enums";
import { fileUploader } from "../../helpers/fileUploader";
import auth from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validateRequest";
import { AuthValidation } from "../auth/auth.validation";
import { userController } from "./user.controller";
import { userValidation } from "./user.validation";

const router = express.Router();

router.get("/", auth(UserRole.ADMIN), userController.getAllFromDB);
router.get("/users", auth(UserRole.ADMIN), userController.getAllUsers);
router.get("/public-profile/:id", userController.getPublicProfile);

// /me routes (both GET and PATCH, plus password)
router.get(
  "/me",
  auth(UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  userController.getMyProfile,
);

router.patch(
  "/me",
  auth(UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  fileUploader.upload.single("profilePhoto"),
  validateRequest(userValidation.updateProfile),
  userController.updateMyProfile,
);

router.patch(
  "/me/password",
  auth(UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  validateRequest(AuthValidation.changePassword),
  userController.updateMyPassword,
);

// Existing /update-my-profile route kept for backwards compatibility
router.patch(
  "/update-my-profile",
  auth(UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  fileUploader.upload.single("profilePhoto"),
  validateRequest(userValidation.updateProfile),
  userController.updateMyProfile,
);

router.get("/:id", auth(UserRole.ADMIN), userController.getUserById);

router.patch(
  "/:id/status",
  auth(UserRole.ADMIN),
  validateRequest(userValidation.updateStatus),
  userController.changeProfileStatus,
);

export const userRoutes = router;
