import { Response } from "express";
import httpStatus from "http-status";
import { UserRole } from "../../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import { AuthenticatedRequest } from "../../middlewares/auth.middleware";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import imageService from "./image.service";

const uploadUserAvatar = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.params.userId);
    if (req.user?.id !== userId && req.user?.role !== UserRole.ADMIN) {
      throw new ApiError(httpStatus.FORBIDDEN, "You can only update your own avatar.");
    }
    if (!req.file) {
      throw new ApiError(httpStatus.BAD_REQUEST, "Image file is required.");
    }

    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) throw new ApiError(httpStatus.NOT_FOUND, "User not found.");

    const uploaded = await imageService.uploadImage(
      req.file,
      "thikana/avatars",
      existing.profilePhoto,
      `user_${userId}_avatar_${Date.now()}`,
    );

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { profilePhoto: uploaded.secure_url },
      select: { id: true, profilePhoto: true },
    });

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Avatar uploaded successfully!",
      data: { ...uploaded, user: updated },
    });
  },
);

const deleteUserAvatar = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.params.userId);
    if (req.user?.id !== userId && req.user?.role !== UserRole.ADMIN) {
      throw new ApiError(httpStatus.FORBIDDEN, "You can only remove your own avatar.");
    }

    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) throw new ApiError(httpStatus.NOT_FOUND, "User not found.");

    if (existing.profilePhoto) {
      await imageService.deleteImageByUrl(existing.profilePhoto);
    }

    await prisma.user.update({
      where: { id: userId },
      data: { profilePhoto: null },
    });

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Avatar removed successfully!",
      data: null,
    });
  },
);

const uploadHostelImage = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const hostelId = String(req.params.hostelId);
    if (!req.file) {
      throw new ApiError(httpStatus.BAD_REQUEST, "Image file is required.");
    }

    const hostel = await prisma.hostel.findFirst({
      where: { id: hostelId, deletedAt: null },
    });
    if (!hostel) throw new ApiError(httpStatus.NOT_FOUND, "Hostel not found.");
    if (hostel.managerId !== req.user?.id && req.user?.role !== UserRole.ADMIN) {
      throw new ApiError(httpStatus.FORBIDDEN, "Not allowed to edit this hostel.");
    }

    const uploaded = await imageService.uploadImage(
      req.file,
      "thikana/hostels",
      hostel.imageUrl,
      `hostel_${hostelId}_${Date.now()}`,
    );

    const updated = await prisma.hostel.update({
      where: { id: hostelId },
      data: { imageUrl: uploaded.secure_url },
      select: { id: true, imageUrl: true },
    });

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Hostel image uploaded successfully!",
      data: { ...uploaded, hostel: updated },
    });
  },
);

const uploadBannerImage = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.file) {
      throw new ApiError(httpStatus.BAD_REQUEST, "Image file is required.");
    }
    const uploaded = await imageService.uploadImage(req.file, "thikana/banners");
    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Banner image uploaded successfully!",
      data: uploaded,
    });
  },
);

const uploadBlogCoverImage = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.file) {
      throw new ApiError(httpStatus.BAD_REQUEST, "Image file is required.");
    }
    const uploaded = await imageService.uploadImage(req.file, "thikana/blogs");
    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Blog cover image uploaded successfully!",
      data: uploaded,
    });
  },
);

export const imageController = {
  uploadUserAvatar,
  deleteUserAvatar,
  uploadHostelImage,
  uploadBannerImage,
  uploadBlogCoverImage,
};
