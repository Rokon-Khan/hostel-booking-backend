import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import { Secret } from "jsonwebtoken";
import { UserRole, UserStatus } from "../../../generated/prisma/enums";
import config from "../../config";
import { prisma } from "../../lib/prisma";
import ApiError from "../errorHelpers/ApiError";
import { jwtHelpers } from "../helpers/jwtHelper";
import { IAuthUser } from "../interfaces/common";

export type AuthenticatedRequest = Request;

const extractToken = (req: Request): string | undefined => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return req.cookies?.accessToken;
};

const auth = (...roles: UserRole[]) => {
  return async (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
  ) => {
    try {
      const token = extractToken(req);

      if (!token) {
        throw new ApiError(httpStatus.UNAUTHORIZED, "You are not authorized!");
      }

      const decoded = jwtHelpers.verifyToken(
        token,
        config.jwt.jwt_access_secret as Secret,
      );

      if (!decoded?.email && !decoded?.id) {
        throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid access token!");
      }

      // Re-read role and status from DB on every request so admin changes apply immediately.
      const dbUser = await prisma.user.findUnique({
        where: decoded.id ? { id: decoded.id } : { email: decoded.email },
        select: {
          id: true,
          email: true,
          fullName: true,
          phoneNumber: true,
          role: true,
          status: true,
        },
      });

      if (!dbUser || dbUser.status === UserStatus.DELETED) {
        throw new ApiError(httpStatus.UNAUTHORIZED, "Account not found!");
      }

      if (dbUser.status === UserStatus.BLOCKED) {
        throw new ApiError(
          httpStatus.FORBIDDEN,
          "Your account has been blocked. Please contact the administrator.",
        );
      }

      if (dbUser.status === UserStatus.INACTIVE) {
        throw new ApiError(
          httpStatus.FORBIDDEN,
          "Your account is inactive. Please contact the administrator.",
        );
      }

      req.user = {
        id: dbUser.id,
        email: dbUser.email,
        fullName: dbUser.fullName,
        phoneNumber: dbUser.phoneNumber,
        role: dbUser.role,
        status: dbUser.status,
      };

      // ADMIN can do all things unless explicitly forbidden by route logic
      if (
        roles.length &&
        dbUser.role !== UserRole.ADMIN &&
        !roles.includes(dbUser.role)
      ) {
        throw new ApiError(
          httpStatus.FORBIDDEN,
          "You do not have permission to perform this action.",
        );
      }

      next();
    } catch (err) {
      next(err);
    }
  };
};

export const optionalAuth = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const token = extractToken(req);
    if (!token) {
      next();
      return;
    }
    const decoded = jwtHelpers.verifyToken(
      token,
      config.jwt.jwt_access_secret as Secret,
    );
    if (decoded?.id || decoded?.email) {
      const dbUser = await prisma.user.findUnique({
        where: decoded.id ? { id: decoded.id } : { email: decoded.email },
        select: {
          id: true,
          email: true,
          fullName: true,
          phoneNumber: true,
          role: true,
          status: true,
        },
      });
      if (dbUser && dbUser.status === UserStatus.ACTIVE) {
        req.user = dbUser;
      }
    }
  } catch {
    // Optional auth ignores invalid/expired tokens for public endpoints
  }
  next();
};

export default auth;
