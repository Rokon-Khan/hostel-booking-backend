import { Request, Response } from "express";
import httpStatus from "http-status";
import { clearAuthCookies, setAuthCookies } from "../../helpers/cookieHelper";
import { AuthenticatedRequest } from "../../middlewares/auth.middleware";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { AuthServices } from "./auth.service";

const registration = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthServices.registration(req.body);

  sendResponse(res, {
    httpStatusCode: httpStatus.CREATED,
    success: true,
    message: result.message,
    data: result.user,
  });
});

const verifyEmail = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthServices.verifyEmail(req.body);

  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: result.message,
    data: result,
  });
});

const loginUser = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthServices.loginUser(req.body);
  const { refreshToken, accessToken, role, user } = result;

  setAuthCookies(res, accessToken, refreshToken);

  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Logged in successfully!",
    data: { accessToken, refreshToken, role, user },
  });
});

const refreshToken = catchAsync(async (req: Request, res: Response) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  const result = await AuthServices.refreshToken(token);

  setAuthCookies(res, result.accessToken);

  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Access token generated successfully!",
    data: { accessToken: result.accessToken, role: result.role },
  });
});

const changePassword = catchAsync(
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

const forgotPassword = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthServices.forgotPassword(req.body);

  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: result.message,
    data: result,
  });
});

const resetPassword = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthServices.resetPassword(req.body);

  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: result.message,
    data: result,
  });
});

const getMe = catchAsync(async (req: AuthenticatedRequest, res: Response) => {
  const result = await AuthServices.getMe(req.user!);

  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "User retrieved successfully!",
    data: result,
  });
});

const resendOTP = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthServices.resendOTP(req.body);

  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: result.message,
    data: result,
  });
});

const logout = catchAsync(async (_req: Request, res: Response) => {
  clearAuthCookies(res);

  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Logged out successfully!",
    data: null,
  });
});

export const AuthController = {
  registration,
  verifyEmail,
  loginUser,
  refreshToken,
  changePassword,
  forgotPassword,
  resetPassword,
  getMe,
  resendOTP,
  logout,
};
