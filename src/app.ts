import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Application, Request, Response } from "express";
import pinoHttp from "pino-http";
import swaggerUi from "swagger-ui-express";
import { globalErrorHandler } from "./app/middlewares/globalErrorHandler";
import notFound from "./app/middlewares/notFound";
import router from "./app/routes";
import logger from "./app/utils/logger";
import config from "./config";
import { swaggerSpec } from "./config/swagger.config";

const app: Application = express();

const isDevelopment = process.env.NODE_ENV === "development";
// Pino HTTP logger
app.use(pinoHttp({ logger }));

app.use(
  cors({
    origin: isDevelopment
      ? true
      : (origin, callback) => {
          const allowedOrigins = [
            "http://localhost:5173",
            "http://localhost:3000",
            "http://localhost:3001",
          ];
          if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
          } else {
            callback(new Error("Not allowed by CORS"));
          }
        },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  }),
);

//parser
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

// Swagger docs
app.use(
  "/api/v1/docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: "RayVision E-Commerce API Docs",
    customCss: ".swagger-ui .topbar { background-color: #1a1a2e; }",
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      tryItOutEnabled: true,
    },
  }),
);

// Expose raw spec as JSON
app.get("/api/v1/docs.json", (_req: Request, res: Response) => {
  res.setHeader("Content-Type", "application/json");
  res.send(swaggerSpec);
});

//routes
app.use("/api/v1", router);

app.get("/", (req: Request, res: Response) => {
  logger.info("Health check endpoint accessed");
  res.send({
    success: true,
    message: "Ray Vision E-commerce Server is running...",
    environment: config.node_env,
    uptime: process.uptime().toFixed(2) + " sec",
    timeStamp: new Date().toISOString(),
  });
});

app.use(globalErrorHandler);

app.use(notFound);

export default app;
