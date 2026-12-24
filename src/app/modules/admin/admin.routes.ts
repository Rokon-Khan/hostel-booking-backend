import express from "express";
import { UserRole } from "../../../../generated/prisma/enums";
import auth from "../../middlewares/auth.middleware";
import { validateQuery, validateRequest } from "../../middlewares/validateRequest";
import { bookingController } from "../booking/booking.controller";
import { bookingValidation } from "../booking/booking.validation";
import { hostelController } from "../hostel/hostel.controller";
import { hostelValidation } from "../hostel/hostel.validation";
import { paymentController } from "../payment/payment.controller";
import { paymentValidation } from "../payment/payment.validation";
import { adminController } from "./admin.controller";
import { adminValidation } from "./admin.validation";

// /api/v1/admin
const adminRouter = express.Router();
adminRouter.use(auth(UserRole.ADMIN));

adminRouter.get(
  "/users",
  validateQuery(adminValidation.listUsersQuery),
  adminController.listUsers,
);
adminRouter.patch(
  "/users/:id/role",
  validateRequest(adminValidation.updateUserRole),
  adminController.changeUserRole,
);
adminRouter.patch(
  "/users/:id/status",
  validateRequest(adminValidation.updateUserStatus),
  adminController.changeUserStatus,
);
adminRouter.get(
  "/hostels",
  validateQuery(hostelValidation.listManagerHostelsQuery),
  hostelController.listManagerHostels,
);
adminRouter.get(
  "/bookings",
  validateQuery(bookingValidation.listBookingsQuery),
  adminController.listAllBookings,
);
adminRouter.get(
  "/payments",
  validateQuery(paymentValidation.listPaymentsQuery),
  adminController.listAllPayments,
);
adminRouter.post(
  "/payments/:id/sync",
  adminController.syncPayment,
);
adminRouter.post(
  "/payments/:id/refund",
  validateRequest(paymentValidation.refundPayment),
  adminController.refundPayment,
);
adminRouter.get(
  "/audit-logs",
  validateQuery(adminValidation.listAuditLogsQuery),
  adminController.listAuditLogs,
);
adminRouter.get("/stats", adminController.getAdminStats);

// /api/v1/manager
const managerRouter = express.Router();
managerRouter.use(auth(UserRole.MANAGER, UserRole.ADMIN));

managerRouter.get(
  "/hostels",
  validateQuery(hostelValidation.listManagerHostelsQuery),
  hostelController.listManagerHostels,
);
managerRouter.get(
  "/bookings",
  validateQuery(bookingValidation.listBookingsQuery),
  bookingController.listManagerBookings,
);
managerRouter.get(
  "/payments",
  validateQuery(paymentValidation.listPaymentsQuery),
  paymentController.listManagerPayments,
);
managerRouter.get("/stats", adminController.getManagerStats);

// /api/v1/student
const studentRouter = express.Router();
studentRouter.get(
  "/stats",
  auth(UserRole.STUDENT, UserRole.ADMIN),
  adminController.getStudentStats,
);

export const adminRoutes = adminRouter;
export const managerRoutes = managerRouter;
export const studentRoutes = studentRouter;
