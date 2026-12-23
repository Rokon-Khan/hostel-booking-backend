import express, { Router } from "express";
import { attributeRoutes } from "../modules/attribute/attribute.routes";
import { AuthRoutes } from "../modules/auth/auth.routes";
import { brandRoutes } from "../modules/brand/brand.routes";
import { categoryRoutes } from "../modules/category/category.routes";
import imageRoutes from "../modules/images/image.routes";
import { productRoutes } from "../modules/product/product.routes";
import { productVariantRoutes } from "../modules/productVariant/productVariant.routes";
import { tagRoutes } from "../modules/tag/tag.routes";
import { userRoutes } from "../modules/user/user.routes";
import { couponRoutes } from "../modules/coupon/coupon.routes";
import { orderRoutes } from "../modules/order/order.routes";
import { paymentRoutes } from "../modules/payment/payment.routes";
import { abandonedCheckoutRoutes } from "../modules/abandonedCheckout/abandonedCheckout.routes";
import { bannerRoutes } from "../modules/banner/banner.routes";
import { faqRoutes } from "../modules/faq/faq.routes";
import { wishlistRoutes } from "../modules/wishlist/wishlist.routes";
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
    path: "/categories",
    route: categoryRoutes,
  },
  {
    path: "/brands",
    route: brandRoutes,
  },
  {
    path: "/attributes",
    route: attributeRoutes,
  },
  {
    path: "/products",
    route: productRoutes,
  },
  {
    path: "/product-variants",
    route: productVariantRoutes,
  },
  {
    path: "/tags",
    route: tagRoutes,
  },
  {
    path: "/coupons",
    route: couponRoutes,
  },
  {
    path: "/orders",
    route: orderRoutes,
  },
  {
    path: "/payments",
    route: paymentRoutes,
  },
  {
    path: "/abandoned-checkouts",
    route: abandonedCheckoutRoutes,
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
    path: "/wishlists",
    route: wishlistRoutes,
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
