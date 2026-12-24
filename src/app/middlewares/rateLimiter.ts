import { Request, Response } from "express";
import { rateLimit } from "express-rate-limit";
import httpStatus from "http-status";
import config from "../../config";
import logger from "../utils/logger";

function createLimitHandler(message: string) {
  return (req: Request, res: Response) => {
    logger.warn(
      {
        ip: req.ip,
        method: req.method,
        url: req.originalUrl,
      },
      "API rate limit exceeded",
    );
    res.status(httpStatus.TOO_MANY_REQUESTS).json({
      success: false,
      message,
      errorSources: [],
    });
  };
}

const FIFTEEN_MINUTES = 15 * 60 * 1000;

export const globalApiLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit:
    Number(process.env.RATE_LIMIT_MAX) ||
    (config.node_env === "production" ? 300 : 1000),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: (req) => {
    const path = req.originalUrl || req.url || "";
    return (
      path.startsWith("/api/v1/webhooks/stripe") ||
      path.startsWith("/api/v1/docs")
    );
  },
  handler: createLimitHandler(
    "Too many requests from this IP. Please try again in a few minutes.",
  ),
});

export const mutationLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit:
    Number(process.env.RATE_LIMIT_MUTATION_MAX) ||
    (config.node_env === "production" ? 100 : 300),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: (req) => {
    const method = req.method.toUpperCase();
    if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
      return true;
    }
    const path = req.originalUrl || req.url || "";
    return (
      path.startsWith("/api/v1/webhooks/stripe") ||
      path.startsWith("/api/v1/auth/")
    );
  },
  handler: createLimitHandler(
    "Too many write requests. Please slow down and try again shortly.",
  ),
});

export const authLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: config.node_env === "production" ? 25 : 60,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: createLimitHandler(
    "Too many authentication attempts. Please wait 15 minutes before trying again.",
  ),
});

export const otpLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: config.node_env === "production" ? 10 : 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: createLimitHandler(
    "Too many OTP requests. Please wait 15 minutes before requesting another code.",
  ),
});
