import express from "express";
import multer from "multer";
import { UserRole } from "../../../../generated/prisma/client";
import auth from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validateRequest";
import { userController } from "./user.controller";
import { userValidation } from "./user.validation";

const router = express.Router();

// Memory-storage multer — no Cloudinary helper, buffer goes straight to imageService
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


router.get("/", auth(UserRole.ADMIN), userController.getAllFromDB);


router.get("/users", auth(UserRole.ADMIN), userController.getAllUsers);


router.get("/public-profile/:id", userController.getPublicProfile);

router.get(
  "/me",
  auth(UserRole.ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  userController.getMyProfile,
);


router.get("/:id", auth(UserRole.ADMIN), userController.getUserById);


router.patch(
  "/:id/status",
  auth(UserRole.ADMIN),
  validateRequest(userValidation.updateStatus),
  userController.changeProfileStatus,
);


router.patch(
  "/update-my-profile",
  auth(UserRole.ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.STUDENT),
  upload.single("profilePhoto"),
  validateRequest(userValidation.updateProfile),
  userController.updateMyProfile,
);

export const userRoutes = router;
