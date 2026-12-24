/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextFunction, Request, Response } from "express";
import status from "http-status";
import jwt from "jsonwebtoken";
import multer from "multer";
import z from "zod";
import { Prisma } from "../../../generated/prisma/client";
import AppError from "../errorHelpers/ApiError";
import handleZodError from "../errorHelpers/handleZodError";
import { TErrorResponse, TErrorSources } from "../interfaces/error.interface";
import logger from "../utils/logger";

export const globalErrorHandler = async (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (process.env.NODE_ENV === "development") {
    logger.error({ err }, "Global error handler caught error");
  }

  let errorSources: TErrorSources[] = [];
  let statusCode: number = status.INTERNAL_SERVER_ERROR;
  let message: string = "Internal Server Error";
  let stack: string | undefined = undefined;

  if (err instanceof z.ZodError) {
    const simplifiedError = handleZodError(err);
    statusCode = simplifiedError.statusCode as number;
    message = simplifiedError.message;
    errorSources = [...simplifiedError.errorSources];
    stack = err.stack;
  } else if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    stack = err.stack;
    errorSources = [{ path: "", message: err.message }];
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    stack = err.stack;
    switch (err.code) {
      case "P2002": {
        const target = (err.meta?.target as string[] | string | undefined) ?? "field";
        const fieldText = Array.isArray(target) ? target.join(", ") : String(target);
        statusCode = status.CONFLICT;
        message = `A record with this ${fieldText} already exists.`;
        errorSources = [{ path: fieldText, message }];
        break;
      }
      case "P2025":
        statusCode = status.NOT_FOUND;
        message = (err.meta?.cause as string) || "Requested record was not found.";
        errorSources = [{ path: "", message }];
        break;
      case "P2003":
        statusCode = status.BAD_REQUEST;
        message = "Invalid reference to a related record.";
        errorSources = [{ path: String(err.meta?.field_name ?? ""), message }];
        break;
      case "P2034":
        statusCode = status.CONFLICT;
        message = "Transaction conflict. Please try again.";
        errorSources = [{ path: "", message }];
        break;
      default:
        statusCode = status.BAD_REQUEST;
        message = "Database request error.";
        errorSources = [{ path: err.code, message: err.message }];
    }
  } else if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = status.BAD_REQUEST;
    message = "Invalid database query parameters.";
    errorSources = [{ path: "", message: "Invalid input shape." }];
  } else if (err instanceof multer.MulterError) {
    statusCode =
      err.code === "LIMIT_FILE_SIZE"
        ? status.REQUEST_ENTITY_TOO_LARGE
        : status.BAD_REQUEST;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File is too large. Maximum allowed size is 5 MB."
        : err.message;
    errorSources = [{ path: err.field ?? "", message }];
  } else if (err instanceof jwt.TokenExpiredError) {
    statusCode = status.UNAUTHORIZED;
    message = "Session expired. Please sign in again.";
    errorSources = [{ path: "token", message }];
  } else if (err instanceof jwt.JsonWebTokenError) {
    statusCode = status.UNAUTHORIZED;
    message = "Invalid authentication token.";
    errorSources = [{ path: "token", message }];
  } else if (err?.type && String(err.type).startsWith("Stripe")) {
    statusCode = err.statusCode || status.BAD_GATEWAY;
    message = err.message || "Payment gateway error.";
    errorSources = [{ path: "stripe", message }];
  } else if (err instanceof Error) {
    statusCode = status.INTERNAL_SERVER_ERROR;
    message = err.message || "Internal Server Error";
    stack = err.stack;
    errorSources = [{ path: "", message }];
  }

  const errorResponse: TErrorResponse = {
    success: false,
    message,
    errorSources,
    error: process.env.NODE_ENV === "development" ? err : undefined,
    stack: process.env.NODE_ENV === "development" ? stack : undefined,
  };

  res.status(statusCode).json(errorResponse);
};
