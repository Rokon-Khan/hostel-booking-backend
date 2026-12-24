import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

export default {
  node_env: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  salt_round: Number(process.env.SALT_ROUND) || 12,
  frontend_url:
    process.env.FRONTEND_URL ||
    process.env.CLIENT_URL ||
    "http://localhost:3000",
  jwt: {
    jwt_access_secret: process.env.JWT_ACCESS_SECRET || "",
    expires_in: process.env.EXPIRES_IN || "15m",
    jwt_refresh_secret: process.env.JWT_REFRESH_SECRET || "",
    refresh_token_expires_in: process.env.REFRESH_TOKEN_EXPIRES_IN || "7d",
    reset_pass_secret: process.env.RESET_PASS_TOKEN || "",
    reset_pass_token_expires_in:
      process.env.RESET_PASS_TOKEN_EXPIRES_IN || "10m",
  },
  reset_pass_link: process.env.RESET_PASS_LINK || "",
  emailSender: {
    email: process.env.EMAIL || process.env.SMTP_USER || "",
    app_pass: process.env.APP_PASS || process.env.SMTP_PASS || "",
    from:
      process.env.EMAIL_FROM ||
      process.env.SMTP_USER ||
      process.env.EMAIL ||
      "no-reply@thikana.app",
  },
  smtp: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    user: process.env.SMTP_USER || process.env.EMAIL || "",
    pass: process.env.SMTP_PASS || process.env.APP_PASS || "",
  },
  cloudinary: {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || "",
    api_key: process.env.CLOUDINARY_API_KEY || "",
    api_secret: process.env.CLOUDINARY_API_SECRET || "",
  },
  redis: {
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT) || 6379,
    username: process.env.REDIS_USERNAME || undefined,
    password: process.env.REDIS_PASSWORD || undefined,
    tls: process.env.REDIS_TLS === "true",
    prefix:
      (process.env.REDIS_KEY_PREFIX || "thikana").replace(/^:+|:+$/g, "") ||
      "thikana",
  },
  stripe: {
    secret_key: process.env.STRIPE_SECRET_KEY || "",
    publishable_key: process.env.STRIPE_PUBLISHABLE_KEY || "",
    webhook_secret: process.env.STRIPE_WEBHOOK_SECRET || "",
  },
};
