import express from "express";
import { UserRole } from "../../../../generated/prisma/enums";
import auth from "../../middlewares/auth.middleware";
import { validateQuery, validateRequest } from "../../middlewares/validateRequest";
import { bookingController } from "./booking.controller";
import { bookingValidation } from "./booking.validation";

const router = express.Router();

router.post(
  "/",
  auth(UserRole.STUDENT),
  validateRequest(bookingValidation.createBooking),
  bookingController.createBooking,
);

router.get(
  "/me",
  auth(UserRole.STUDENT, UserRole.ADMIN),
  validateQuery(bookingValidation.listBookingsQuery),
  bookingController.getMyBookings,
);

router.get(
  "/:id",
  auth(UserRole.STUDENT, UserRole.MANAGER, UserRole.ADMIN),
  bookingController.getBookingById,
);

router.patch(
  "/:id",
  auth(UserRole.STUDENT, UserRole.ADMIN),
  validateRequest(bookingValidation.updateBooking),
  bookingController.updatePendingBooking,
);

router.patch(
  "/:id/cancel",
  auth(UserRole.STUDENT, UserRole.ADMIN),
  validateRequest(bookingValidation.cancelBooking),
  bookingController.cancelBooking,
);

router.delete(
  "/:id",
  auth(UserRole.STUDENT, UserRole.ADMIN),
  bookingController.deleteBooking,
);

router.patch(
  "/:id/approve",
  auth(UserRole.MANAGER, UserRole.ADMIN),
  bookingController.approveBooking,
);

router.patch(
  "/:id/reject",
  auth(UserRole.MANAGER, UserRole.ADMIN),
  validateRequest(bookingValidation.rejectBooking),
  bookingController.rejectBooking,
);

router.patch(
  "/:id/complete",
  auth(UserRole.MANAGER, UserRole.ADMIN),
  bookingController.completeBooking,
);

export const bookingRoutes = router;
