import pino from "pino";
import pinoHttp from "pino-http";
import config from "../../config";

const isProd = config.node_env === "production";
const usePretty = !isProd || process.env.LOG_PRETTY === "true";

const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      'res.headers["set-cookie"]',
      "password",
      "*.password",
      "oldPassword",
      "newPassword",
      "token",
      "*.token",
      "accessToken",
      "refreshToken",
      "otp",
      "*.otp",
    ],
    censor: "[REDACTED]",
  },
  ...(usePretty
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:yyyy-mm-dd HH:MM:ss",
            ignore: "pid,hostname,req,res,responseTime",
            singleLine: false,
          },
        },
      }
    : {}),
});

export const httpLogger = pinoHttp({
  logger,
  autoLogging: {
    ignore: (req) => {
      const url = req.url || "";
      return url === "/favicon.ico" || url === "/health";
    },
  },
  customLogLevel: (_req, res, err) => {
    if (err || res.statusCode >= 500) return "error";
    if (res.statusCode >= 400) return "warn";
    return "info";
  },
  customSuccessMessage: (req, res, responseTime) => {
    const r = req as { originalUrl?: string; url?: string; method?: string };
    return `${r.method || req.method} ${r.originalUrl || r.url} ${res.statusCode} - ${responseTime}ms`;
  },
  customErrorMessage: (req, res, err) => {
    const r = req as { originalUrl?: string; url?: string; method?: string };
    return `${r.method || req.method} ${r.originalUrl || r.url} ${res.statusCode} - ${err.message}`;
  },
  serializers: {
    req: (req) => ({
      method: req.method,
      url: req.url,
      remoteAddress: req.remoteAddress,
    }),
    res: (res) => ({
      statusCode: res.statusCode,
    }),
  },
});

export default logger;
