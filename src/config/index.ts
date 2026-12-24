import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

function cleanEnv(value: string | undefined, fallback = ""): string {
  if (!value) return fallback;
  return value.split("#")[0].trim() || fallback;
}

export default {
  node_env: cleanEnv(process.env.NODE_ENV, "development"),
  port: Number(cleanEnv(process.env.PORT, "5000")) || 5000,
  salt_round: Number(cleanEnv(process.env.SALT_ROUND, "12")) || 12,
  frontend_url: cleanEnv(
    process.env.FRONTEND_URL || process.env.CLIENT_URL,
    "http://localhost:3000",
  ),
  jwt: {
    jwt_access_secret: cleanEnv(process.env.JWT_ACCESS_SECRET),
    expires_in: cleanEnv(process.env.EXPIRES_IN, "15m"),
    jwt_refresh_secret: cleanEnv(process.env.JWT_REFRESH_SECRET),
    refresh_token_expires_in: cleanEnv(
      process.env.REFRESH_TOKEN_EXPIRES_IN,
      "7d",
    ),
    reset_pass_secret: cleanEnv(process.env.RESET_PASS_TOKEN),
    reset_pass_token_expires_in: cleanEnv(
      process.env.RESET_PASS_TOKEN_EXPIRES_IN,
      "10m",
    ),
  },
  reset_pass_link: cleanEnv(process.env.RESET_PASS_LINK),
  emailSender: {
    email: cleanEnv(process.env.EMAIL || process.env.SMTP_USER),
    app_pass: cleanEnv(process.env.APP_PASS || process.env.SMTP_PASS),
    from: cleanEnv(
      process.env.EMAIL_FROM || process.env.SMTP_USER || process.env.EMAIL,
      "no-reply@thikana.app",
    ),
  },
  smtp: {
    host: cleanEnv(process.env.SMTP_HOST),
    port: Number(cleanEnv(process.env.SMTP_PORT, "587")) || 587,
    secure: cleanEnv(process.env.SMTP_SECURE).toLowerCase() === "true",
    user: cleanEnv(process.env.SMTP_USER || process.env.EMAIL),
    pass: cleanEnv(process.env.SMTP_PASS || process.env.APP_PASS),
  },
  cloudinary: {
    cloud_name: cleanEnv(process.env.CLOUDINARY_CLOUD_NAME),
    api_key: cleanEnv(process.env.CLOUDINARY_API_KEY),
    api_secret: cleanEnv(process.env.CLOUDINARY_API_SECRET),
  },
  redis: {
    host: cleanEnv(process.env.REDIS_HOST, "127.0.0.1"),
    port: Number(cleanEnv(process.env.REDIS_PORT, "6379")) || 6379,
    username: cleanEnv(process.env.REDIS_USERNAME) || undefined,
    password: cleanEnv(process.env.REDIS_PASSWORD) || undefined,
    tls: cleanEnv(process.env.REDIS_TLS).toLowerCase() === "true",
    prefix:
      cleanEnv(process.env.REDIS_KEY_PREFIX, "thikana").replace(/^:+|:+$/g, "") ||
      "thikana",
  },
  stripe: {
    secret_key: cleanEnv(process.env.STRIPE_SECRET_KEY),
    publishable_key: cleanEnv(process.env.STRIPE_PUBLISHABLE_KEY),
    webhook_secret: cleanEnv(process.env.STRIPE_WEBHOOK_SECRET),
  },
};
