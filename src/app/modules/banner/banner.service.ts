/* eslint-disable @typescript-eslint/no-explicit-any */
import httpStatus from "http-status";
import { Prisma } from "../../../../generated/prisma/client";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import { paginationHelper } from "../../helpers/paginationHelper";
import { IPaginationOptions } from "../../interfaces/pagination";
import { bannerSearchableFields } from "./banner.constant";

const create = async (payload: any) => {
  return prisma.banner.create({
    data: {
      ...payload,
      startsAt: payload.startsAt ? new Date(payload.startsAt) : null,
      endsAt: payload.endsAt ? new Date(payload.endsAt) : null,
    },
  });
};

const getAll = async (params: any, options: IPaginationOptions, isPublic: boolean = false) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelper.calculatePagination(options);
  const { searchTerm, isActive } = params;

  const andConditions: Prisma.BannerWhereInput[] = [];

  if (searchTerm) {
    andConditions.push({
      OR: bannerSearchableFields.map((field) => ({
        [field]: { contains: searchTerm, mode: "insensitive" },
      })),
    });
  }

  if (isPublic) {
    andConditions.push({ isActive: true });
    const now = new Date();
    andConditions.push({
      OR: [
        { startsAt: null, endsAt: null },
        { startsAt: { lte: now }, endsAt: null },
        { startsAt: null, endsAt: { gte: now } },
        { startsAt: { lte: now }, endsAt: { gte: now } },
      ],
    });
  } else {
    if (isActive !== undefined) {
      andConditions.push({ isActive: isActive === "true" });
    }
  }

  const where: Prisma.BannerWhereInput =
    andConditions.length ? { AND: andConditions } : {};

  const [data, total] = await Promise.all([
    prisma.banner.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
    }),
    prisma.banner.count({ where }),
  ]);

  return {
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasPrevPage: page > 1,
      hasNextPage: page * limit < total,
    },
    data,
  };
};

const getById = async (id: number) => {
  const banner = await prisma.banner.findUnique({ where: { id } });
  if (!banner) throw new ApiError(httpStatus.NOT_FOUND, "Banner not found.");
  return banner;
};

const update = async (id: number, payload: any) => {
  const banner = await prisma.banner.findUnique({ where: { id } });
  if (!banner) throw new ApiError(httpStatus.NOT_FOUND, "Banner not found.");

  const updateData = { ...payload };
  if (payload.startsAt !== undefined)
    updateData.startsAt = payload.startsAt ? new Date(payload.startsAt) : null;
  if (payload.endsAt !== undefined)
    updateData.endsAt = payload.endsAt ? new Date(payload.endsAt) : null;

  return prisma.banner.update({
    where: { id },
    data: updateData,
  });
};

const remove = async (id: number) => {
  const banner = await prisma.banner.findUnique({ where: { id } });
  if (!banner) throw new ApiError(httpStatus.NOT_FOUND, "Banner not found.");

  return prisma.banner.delete({ where: { id } });
};

export const bannerService = {
  create,
  getAll,
  getById,
  update,
  remove,
};
