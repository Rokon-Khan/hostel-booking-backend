import express from "express";
import { UserRole } from "../../../../generated/prisma/enums";
import { fileUploader } from "../../helpers/fileUploader";
import auth, { optionalAuth } from "../../middlewares/auth.middleware";
import { validateQuery, validateRequest } from "../../middlewares/validateRequest";
import { reviewController } from "../review/review.controller";
import { reviewValidation } from "../review/review.validation";
import { hostelController } from "./hostel.controller";
import { hostelValidation } from "./hostel.validation";

// /api/v1/hostels
const hostelRouter = express.Router();

hostelRouter.get(
  "/",
  validateQuery(hostelValidation.listHostelsQuery),
  hostelController.listPublicHostels,
);
hostelRouter.get("/:id", optionalAuth, hostelController.getHostelById);
hostelRouter.get("/:id/rooms", optionalAuth, hostelController.getHostelRooms);

// Reviews mounted cleanly under /hostels/:id/reviews
hostelRouter.get("/:id/reviews", reviewController.getByHostelId);
hostelRouter.post(
  "/:id/reviews",
  auth(UserRole.STUDENT),
  validateRequest(reviewValidation.create),
  reviewController.createForHostel,
);

hostelRouter.post(
  "/",
  auth(UserRole.MANAGER, UserRole.ADMIN),
  fileUploader.upload.single("image"),
  validateRequest(hostelValidation.createHostel),
  hostelController.createHostel,
);

hostelRouter.patch(
  "/:id",
  auth(UserRole.MANAGER, UserRole.ADMIN),
  fileUploader.upload.single("image"),
  validateRequest(hostelValidation.updateHostel),
  hostelController.updateHostel,
);

hostelRouter.delete(
  "/:id",
  auth(UserRole.MANAGER, UserRole.ADMIN),
  hostelController.deleteHostel,
);

hostelRouter.post(
  "/:id/rooms",
  auth(UserRole.MANAGER, UserRole.ADMIN),
  validateRequest(hostelValidation.createRoom),
  hostelController.addRoom,
);

// /api/v1/rooms
const roomRouter = express.Router();

roomRouter.patch(
  "/:id",
  auth(UserRole.MANAGER, UserRole.ADMIN),
  validateRequest(hostelValidation.updateRoom),
  hostelController.updateRoom,
);
roomRouter.delete(
  "/:id",
  auth(UserRole.MANAGER, UserRole.ADMIN),
  hostelController.deleteRoom,
);
roomRouter.post(
  "/:id/seats",
  auth(UserRole.MANAGER, UserRole.ADMIN),
  validateRequest(hostelValidation.createSeat),
  hostelController.addSeat,
);

// /api/v1/seats
const seatRouter = express.Router();

seatRouter.patch(
  "/:id",
  auth(UserRole.MANAGER, UserRole.ADMIN),
  validateRequest(hostelValidation.updateSeat),
  hostelController.updateSeat,
);
seatRouter.delete(
  "/:id",
  auth(UserRole.MANAGER, UserRole.ADMIN),
  hostelController.deleteSeat,
);

export const hostelRoutes = hostelRouter;
export const roomRoutes = roomRouter;
export const seatRoutes = seatRouter;
