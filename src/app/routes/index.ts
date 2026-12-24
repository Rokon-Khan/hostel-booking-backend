import express, { Router } from "express";
import { adminController, } from "../modules/admin/admin.controller";
import {
  adminRoutes,
  managerRoutes,
  studentRoutes,
} from "../modules/admin/admin.routes";
import { AuthRoutes } from "../modules/auth/auth.routes";
import { bannerRoutes } from "../modules/banner/banner.routes";
import { bookingRoutes } from "../modules/booking/booking.routes";
import { faqRoutes } from "../modules/faq/faq.routes";
import {
  hostelRoutes,
  roomRoutes,
  seatRoutes,
} from "../modules/hostel/hostel.routes";
import imageRoutes from "../modules/images/image.routes";
import { invoiceRoutes } from "../modules/invoice/invoice.routes";
import { paymentRoutes } from "../modules/payment/payment.routes";
import { reviewRoutes } from "../modules/review/review.routes";
import settingsRoutes from "../modules/settings/settings.routes";
import { userRoutes } from "../modules/user/user.routes";

const router: Router = express.Router();

const moduleRoutes = [
  { path: "/auth", route: AuthRoutes },
  { path: "/user", route: userRoutes },
  { path: "/users", route: userRoutes },
  { path: "/images", route: imageRoutes },
  { path: "/hostels", route: hostelRoutes },
  { path: "/rooms", route: roomRoutes },
  { path: "/seats", route: seatRoutes },
  { path: "/bookings", route: bookingRoutes },
  { path: "/payments", route: paymentRoutes },
  { path: "/invoices", route: invoiceRoutes },
  { path: "/reviews", route: reviewRoutes },
  { path: "/admin", route: adminRoutes },
  { path: "/manager", route: managerRoutes },
  { path: "/student", route: studentRoutes },
  { path: "/banners", route: bannerRoutes },
  { path: "/faqs", route: faqRoutes },
  { path: "/settings", route: settingsRoutes },
];

router.get("/public/stats", adminController.getPublicStats);
moduleRoutes.forEach((route) => router.use(route.path, route.route));

export default router;
