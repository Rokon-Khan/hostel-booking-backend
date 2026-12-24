import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Application, Request, Response } from "express";
import helmet from "helmet";
import { httpLogger } from "./app/utils/logger";
import swaggerUi from "swagger-ui-express";
import { globalErrorHandler } from "./app/middlewares/globalErrorHandler";
import notFound from "./app/middlewares/notFound";
import { globalApiLimiter, mutationLimiter } from "./app/middlewares/rateLimiter";
import { paymentController } from "./app/modules/payment/payment.controller";
import router from "./app/routes";
import config from "./config";
import { swaggerSpec } from "./config/swagger.config";

const app: Application = express();

const isDevelopment = config.node_env === "development";

app.set("trust proxy", 1);
app.use(helmet());
app.use(httpLogger);

app.use(
  cors({
    origin: isDevelopment
      ? true
      : (origin, callback) => {
          const allowedOrigins = [
            config.frontend_url,
            "http://localhost:3000",
            "http://localhost:3001",
          ].filter(Boolean);
          if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
          } else {
            callback(new Error("Not allowed by CORS"));
          }
        },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  }),
);

// IMPORTANT: Stripe webhook MUST receive raw body BEFORE express.json()!
app.post(
  "/api/v1/webhooks/stripe",
  express.raw({ type: "application/json" }),
  paymentController.stripeWebhook,
);

// Parsers
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

// Swagger docs
app.use(
  "/api/v1/docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: "Thikana Hostel Booking API Docs",
    customCss: ".swagger-ui .topbar { background-color: #1A6352; }",
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      tryItOutEnabled: true,
    },
  }),
);

app.get("/api/v1/docs.json", (_req: Request, res: Response) => {
  res.setHeader("Content-Type", "application/json");
  res.send(swaggerSpec);
});

// API Routes (with global + mutation rate limiting; webhooks are mounted above)
app.use("/api/v1", globalApiLimiter, mutationLimiter, router);

app.get("/", (_req: Request, res: Response) => {
  res.send({
    success: true,
    message: "Thikana Hostel Booking API is running...",
    environment: config.node_env,
    uptime: `${process.uptime().toFixed(2)} sec`,
    timestamp: new Date().toISOString(),
  });
});

app.use(globalErrorHandler);
app.use(notFound);

export default app;
