/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request } from "express";
import httpStatus from "http-status";
import { Prisma } from "../../../../generated/prisma/client";
import { UserRole, UserStatus } from "../../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import { paginationHelper } from "../../helpers/paginationHelper";
import { IAuthUser } from "../../interfaces/common";
import { IPaginationOptions } from "../../interfaces/pagination";
import imageService from "../images/image.service";
import { userSearchAbleFields } from "./user.constant";

const normalizeProfilePhoto = <T extends { profilePhoto: string | null }>(
  user: T,
) => ({
  ...user,
  // If stored value is already a direct http URL return it as-is,
  // otherwise resolve via Cloudreve getCachedLink
  profilePhoto: user.profilePhoto
    ? user.profilePhoto.startsWith("http")
      ? user.profilePhoto
      : imageService.generateOptimizedUrl(user.profilePhoto)
    : null,
});

const getAllFromDB = async (params: any, options: IPaginationOptions) => {
  const { page, limit, skip } = paginationHelper.calculatePagination(options);
  const { ...filterData } = params;

  const andCondions: Prisma.UserWhereInput[] = [{ isDeleted: false }];

  if (params.searchTerm) {
    andCondions.push({
      OR: userSearchAbleFields.map((field) => ({
        [field]: {
          contains: params.searchTerm,
          mode: "insensitive",
        },
      })),
    });
  }

  if (Object.keys(filterData).length > 0) {
    andCondions.push({
      AND: Object.keys(filterData).map((key) => ({
        [key]: {
          equals: (filterData as any)[key],
        },
      })),
    });
  }

  const whereConditons: Prisma.UserWhereInput = { AND: andCondions };

  const result = await prisma.user.findMany({
    where: whereConditons,
    skip,
    take: limit,
    orderBy:
      options.sortBy && options.sortOrder
        ? {
            [options.sortBy]: options.sortOrder,
          }
        : {
            createdAt: "desc",
          },
    select: {
      id: true,
      email: true,
      fullName: true,
      phoneNumber: true,
      profilePhoto: true,
      address: true,
      profession: true,
      bio: true,
      role: true,
      gender: true,
      dateOfBirth: true,
      status: true,
      isEmailVerified: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const total = await prisma.user.count({
    where: whereConditons,
  });

  return {
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasPrevPage: page > 1,
      hasNextPage: page * limit < total,
    },
    data: result.map(normalizeProfilePhoto),
  };
};

const getAllInstructors = async (params: any, options: IPaginationOptions) => {
  const { page, limit, skip } = paginationHelper.calculatePagination(options);

  const result = await prisma.user.findMany({
    where: {
      role: UserRole.CUSTOMER,
      isDeleted: false,
    },
    skip,
    take: limit,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      fullName: true,
      phoneNumber: true,
      profilePhoto: true,
      address: true,
      profession: true,
      bio: true,
      role: true,
      gender: true,
      dateOfBirth: true,
      status: true,
      isEmailVerified: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const total = await prisma.user.count({
    where: { role: UserRole.CUSTOMER, isDeleted: false },
  });

  return {
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasPrevPage: page > 1,
      hasNextPage: page * limit < total,
    },
    data: result.map(normalizeProfilePhoto),
  };
};

const getAllUsers = async (params: any, options: IPaginationOptions) => {
  const { page, limit, skip } = paginationHelper.calculatePagination(options);

  const result = await prisma.user.findMany({
    where: {
      role: UserRole.CUSTOMER,
      isDeleted: false,
    },
    skip,
    take: limit,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      fullName: true,
      phoneNumber: true,
      profilePhoto: true,
      address: true,
      profession: true,
      bio: true,
      role: true,
      gender: true,
      dateOfBirth: true,
      status: true,
      isEmailVerified: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const total = await prisma.user.count({
    where: { role: UserRole.CUSTOMER, isDeleted: false },
  });

  return {
    meta: {
      page,
      limit,
      total,
      totalPages: Number(Math.ceil(total / limit)),
      hasPrevPage: page > 1,
      hasNextPage: page * limit < total,
    },
    data: result.map(normalizeProfilePhoto),
  };
};

const changeProfileStatus = async (
  id: number,
  payload: { status: UserStatus },
) => {
  const userData = await prisma.user.findFirst({
    where: {
      id,
      isDeleted: false,
    },
  });

  if (!userData) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found!");
  }

  const updateUserStatus = await prisma.user.update({
    where: {
      id,
    },
    data: {
      status: payload.status,
    },
  });

  return updateUserStatus;
};

const getMyProfile = async (user: IAuthUser) => {
  const userInfo = await prisma.user.findFirstOrThrow({
    where: {
      email: user?.email,
      status: UserStatus.ACTIVE,
      isDeleted: false,
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      phoneNumber: true,
      profilePhoto: true,
      address: true,
      profession: true,
      bio: true,
      role: true,
      gender: true,
      dateOfBirth: true,
      status: true,
      isEmailVerified: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return normalizeProfilePhoto(userInfo);
};

const updateMyProfile = async (user: IAuthUser, req: Request) => {
  const userInfo = await prisma.user.findFirstOrThrow({
    where: {
      email: user?.email,
      status: UserStatus.ACTIVE,
      isDeleted: false,
    },
  });

  const file = req.file;
  const updateData: any = { ...req.body };

  if (file) {
    // Delete old photo from Cloudreve if it exists
    if (userInfo.profilePhoto && userInfo.profilePhoto.startsWith("cloudreve://")) {
      await imageService.deleteImage(userInfo.profilePhoto).catch(() => undefined);
    }

    // Upload new photo directly via imageService — stores fileUri as public_id
    // secure_url = fileUri (self-hosted Cloudreve direct link)
    const ext = file.originalname.includes(".")
      ? file.originalname.split(".").pop()?.toLowerCase()
      : "jpg";

    const uploaded = await imageService.uploadFromBuffer(file.buffer, {
      folder: "avatars",
      public_id: `user_${userInfo.id}_avatar`,
      format: ext,
    });

    // Store secure_url (fileUri) so the client gets a usable direct link
    updateData.profilePhoto = uploaded.secure_url;
  }

  if (updateData.dateOfBirth) {
    updateData.dateOfBirth = new Date(updateData.dateOfBirth);
  }

  const updatedUser = await prisma.user.update({
    where: { id: userInfo.id },
    data: updateData,
    select: {
      id: true,
      email: true,
      fullName: true,
      phoneNumber: true,
      profilePhoto: true,
      address: true,
      profession: true,
      bio: true,
      role: true,
      gender: true,
      dateOfBirth: true,
      status: true,
      isEmailVerified: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  // normalizeProfilePhoto will resolve the stored URL via getCachedLink if needed
  return normalizeProfilePhoto(updatedUser);
};

const getUserById = async (id: number) => {
  const user = await prisma.user.findFirst({
    where: {
      id,
      isDeleted: false,
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      phoneNumber: true,
      profilePhoto: true,
      address: true,
      profession: true,
      bio: true,
      role: true,
      gender: true,
      dateOfBirth: true,
      status: true,
      isEmailVerified: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found!");
  }

  return normalizeProfilePhoto(user);
};

const getPublicProfile = async (id: number) => {
  const result = await prisma.user.findFirst({
    where: {
      id,
      isDeleted: false,
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      profilePhoto: true,
      address: true,
      profession: true,
      bio: true,
      role: true,
      createdAt: true,
    },
  });

  if (!result) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found!");
  }

  return normalizeProfilePhoto(result);
};

export const userService = {
  getAllFromDB,
  getAllInstructors,
  getAllUsers,
  changeProfileStatus,
  getMyProfile,
  getPublicProfile,
  updateMyProfile,
  getUserById,
};
