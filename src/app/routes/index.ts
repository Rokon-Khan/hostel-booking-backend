import express, { Router } from "express";

import { AuthRoutes } from "../modules/auth/auth.routes";

import imageRoutes from "../modules/images/image.routes";

import { userRoutes } from "../modules/user/user.routes";
import { couponRoutes } from "../modules/coupon/coupon.routes";

import { paymentRoutes } from "../modules/payment/payment.routes";

import { bannerRoutes } from "../modules/banner/banner.routes";
import { faqRoutes } from "../modules/faq/faq.routes";

import { reviewRoutes } from "../modules/review/review.routes";
import settingsRoutes from "../modules/settings/settings.routes";

const router: Router = express.Router();

const moduleRoutes = [
  {
    path: "/auth",
    route: AuthRoutes,
  },
  {
    path: "/user",
    route: userRoutes,
  },
  {
    path: "/images",
    route: imageRoutes,
  },

  {
    path: "/coupons",
    route: couponRoutes,
  },

  {
    path: "/payments",
    route: paymentRoutes,
  },

  {
    path: "/banners",
    route: bannerRoutes,
  },
  {
    path: "/faqs",
    route: faqRoutes,
  },

  {
    path: "/reviews",
    route: reviewRoutes,
  },
  {
    path: "/settings",
    route: settingsRoutes,
  },
];

moduleRoutes.forEach((route) => router.use(route.path, route.route));

export default router;
