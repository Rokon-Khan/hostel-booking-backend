import { Request, Response } from "express";
import httpStatus from "http-status";
import { AuthenticatedRequest } from "../../middlewares/auth.middleware";
import { catchAsync } from "../../shared/catchAsync";
import pick from "../../shared/pick";
import { sendResponse } from "../../shared/sendResponse";
import { AuthServices } from "../auth/auth.service";
import { userFilterableFields } from "./user.constant";
import { userService } from "./user.service";

const getAllFromDB = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query as Record<string, string>, userFilterableFields);
  const options = pick(req.query as Record<string, string>, [
    "limit",
    "page",
    "sortBy",
    "sortOrder",
  ]);

  const result = await userService.getAllFromDB(filters, options);

  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Users data fetched!",
    meta: result.meta,
    data: result.data,
  });
});

const getAllUsers = catchAsync(async (req: Request, res: Response) => {
  const options = pick(req.query as Record<string, string>, [
    "limit",
    "page",
    "sortBy",
    "sortOrder",
  ]);

  const result = await userService.getAllUsers(options);

  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Users retrieved successfully!",
    meta: result.meta,
    data: result.data,
  });
});

const changeProfileStatus = catchAsync(async (req: Request, res: Response) => {
  const userId = String(req.params.id);
  const result = await userService.changeProfileStatus(userId, req.body);

  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "User profile status changed!",
    data: result,
  });
});

const getMyProfile = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await userService.getMyProfile(req.user!);

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "My profile data fetched!",
      data: result,
    });
  },
);

const updateMyProfile = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await userService.updateMyProfile(req.user!, req);

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Profile updated successfully!",
      data: result,
    });
  },
);

const updateMyPassword = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await AuthServices.changePassword(req.user!, req.body);

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: result.message,
      data: result,
    });
  },
);

const getUserById = catchAsync(async (req: Request, res: Response) => {
  const result = await userService.getUserById(String(req.params.id));

  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "User retrieved successfully!",
    data: result,
  });
});

const getPublicProfile = catchAsync(async (req: Request, res: Response) => {
  const result = await userService.getPublicProfile(String(req.params.id));

  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Public profile data fetched!",
    data: result,
  });
});

export const userController = {
  getAllFromDB,
  getAllUsers,
  changeProfileStatus,
  getMyProfile,
  getPublicProfile,
  updateMyProfile,
  updateMyPassword,
  getUserById,
};
