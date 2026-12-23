import { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { settingsService } from "./settings.service";

const getSettings = catchAsync(async (_req: Request, res: Response) => {
  const result = await settingsService.getSettings();
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Settings retrieved successfully",
    data: result,
  });
});

const createSettings = catchAsync(async (req: Request, res: Response) => {
  const result = await settingsService.createSettings(req);
  sendResponse(res, {
    httpStatusCode: httpStatus.CREATED,
    success: true,
    message: "Settings created successfully",
    data: result,
  });
});

const updateSettings = catchAsync(async (req: Request, res: Response) => {
  const result = await settingsService.updateSettings(req);
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Settings updated successfully",
    data: result,
  });
});

const getDeliveryCharges = catchAsync(async (_req: Request, res: Response) => {
  const result = await settingsService.getDeliveryCharges();
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Delivery charges retrieved successfully",
    data: result,
  });
});

const getLogoUrl = catchAsync(async (_req: Request, res: Response) => {
  const result = await settingsService.getLogoUrl();
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Logo and favicon URLs retrieved successfully",
    data: result,
  });
});

const getSocialLinks = catchAsync(async (_req: Request, res: Response) => {
  const result = await settingsService.getSocialLinks();
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Social links retrieved successfully",
    data: result,
  });
});

const getContactInfo = catchAsync(async (_req: Request, res: Response) => {
  const result = await settingsService.getContactInfo();
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Contact info retrieved successfully",
    data: result,
  });
});

export const SettingsController = {
  getSettings,
  createSettings,
  updateSettings,
  getDeliveryCharges,
  getLogoUrl,
  getSocialLinks,
  getContactInfo,
};
