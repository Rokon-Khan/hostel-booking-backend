import { Request } from "express";
import httpStatus from "http-status";
import { Prisma } from "../../../../generated/prisma/client";
import { UserRole, UserStatus } from "../../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import { fileUploader } from "../../helpers/fileUploader";
import {
  buildPaginationMeta,
  paginationHelper,
} from "../../helpers/paginationHelper";
import { IAuthUser } from "../../interfaces/common";
import { IPaginationOptions } from "../../interfaces/pagination";
import { userSearchAbleFields } from "./user.constant";
import { buildDateRangeFilter } from "../../utils/dateFilter";

const userSelect = {
  id: true,
  email: true,
  fullName: true,
  phoneNumber: true,
  profilePhoto: true,
  address: true,
  profession: true,
  bio: true,
  university: true,
  role: true,
  gender: true,
  dateOfBirth: true,
  status: true,
  isEmailVerified: true,
  createdAt: true,
  updatedAt: true,
} as const;

const getAllFromDB = async (
  params: Record<string, string | undefined>,
  options: IPaginationOptions,
) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelper.calculatePagination(options);
  const { searchTerm, role, status, dateFrom, dateTo } = params;

  const andConditions: Prisma.UserWhereInput[] = [
    { status: { not: UserStatus.DELETED } },
  ];

  const dateFilter = buildDateRangeFilter(dateFrom, dateTo);
  if (dateFilter) {
    andConditions.push({ createdAt: dateFilter });
  }

  if (searchTerm) {
    andConditions.push({
      OR: [
        ...userSearchAbleFields.map((field) => ({
          [field]: { contains: searchTerm, mode: "insensitive" as const },
        })),
        { university: { contains: searchTerm, mode: "insensitive" as const } },
        { phoneNumber: { contains: searchTerm, mode: "insensitive" as const } },
      ],
    });
  }

  if (role && Object.values(UserRole).includes(role as UserRole)) {
    andConditions.push({ role: role as UserRole });
  }

  if (status && Object.values(UserStatus).includes(status as UserStatus)) {
    andConditions.push({ status: status as UserStatus });
  }

  const where: Prisma.UserWhereInput = { AND: andConditions };
  const allowedSort = new Set(["createdAt", "fullName", "email", "role", "status"]);
  const safeSortBy = allowedSort.has(sortBy) ? sortBy : "createdAt";

  const [data, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [safeSortBy]: sortOrder },
      select: {
        ...userSelect,
        _count: {
          select: {
            managedHostels: { where: { deletedAt: null } },
          },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    meta: buildPaginationMeta(page, limit, total),
    data,
  };
};

const getAllUsers = async (options: IPaginationOptions) => {
  return getAllFromDB({ role: UserRole.STUDENT }, options);
};

const changeProfileStatus = async (
  id: string,
  payload: { status: UserStatus },
) => {
  const userData = await prisma.user.findUnique({ where: { id } });

  if (!userData || userData.status === UserStatus.DELETED) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found!");
  }

  return prisma.user.update({
    where: { id },
    data: { status: payload.status },
    select: userSelect,
  });
};

const getMyProfile = async (user: IAuthUser) => {
  const userInfo = await prisma.user.findUnique({
    where: { id: user.id },
    select: userSelect,
  });

  if (!userInfo || userInfo.status === UserStatus.DELETED) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found!");
  }

  return userInfo;
};

const updateMyProfile = async (user: IAuthUser, req: Request) => {
  const userInfo = await prisma.user.findUnique({
    where: { id: user.id },
  });

  if (!userInfo || userInfo.status === UserStatus.DELETED) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found!");
  }

  const body = req.body ?? {};
  const updateData: Prisma.UserUpdateInput = {};

  if (body.fullName !== undefined) updateData.fullName = body.fullName;
  if (body.phoneNumber !== undefined)
    updateData.phoneNumber = body.phoneNumber || null;
  if (body.address !== undefined) updateData.address = body.address || null;
  if (body.profession !== undefined)
    updateData.profession = body.profession || null;
  if (body.bio !== undefined) updateData.bio = body.bio || null;
  if (body.university !== undefined)
    updateData.university = body.university || null;
  if (body.gender !== undefined) updateData.gender = body.gender || null;
  if (body.dateOfBirth !== undefined) {
    updateData.dateOfBirth = body.dateOfBirth
      ? new Date(body.dateOfBirth)
      : null;
  }

  if (req.file) {
    const uploaded = await fileUploader.uploadToCloudinary(req.file, {
      folder: "thikana/avatars",
      publicId: `user_${userInfo.id}_avatar_${Date.now()}`,
      oldImageUrl: userInfo.profilePhoto,
    });
    updateData.profilePhoto = uploaded.secure_url;
  }

  return prisma.user.update({
    where: { id: userInfo.id },
    data: updateData,
    select: userSelect,
  });
};

const getUserById = async (id: string) => {
  const user = await prisma.user.findUnique({
    where: { id },
    select: userSelect,
  });

  if (!user || user.status === UserStatus.DELETED) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found!");
  }

  return user;
};

const getPublicProfile = async (id: string) => {
  const result = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      fullName: true,
      profilePhoto: true,
      profession: true,
      bio: true,
      university: true,
      role: true,
      status: true,
      createdAt: true,
    },
  });

  if (!result || result.status === UserStatus.DELETED) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found!");
  }

  return result;
};

export const userService = {
  getAllFromDB,
  getAllUsers,
  changeProfileStatus,
  getMyProfile,
  getPublicProfile,
  updateMyProfile,
  getUserById,
};
