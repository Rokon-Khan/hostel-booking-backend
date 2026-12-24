import httpStatus from "http-status";
import { Prisma } from "../../../../generated/prisma/client";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import {
  buildPaginationMeta,
  paginationHelper,
} from "../../helpers/paginationHelper";
import { IPaginationOptions } from "../../interfaces/pagination";
import { bannerSearchableFields } from "./banner.constant";

const create = async (payload: Prisma.BannerCreateInput) => {
  return prisma.banner.create({
    data: {
      ...payload,
      startsAt: payload.startsAt ? new Date(payload.startsAt) : null,
      endsAt: payload.endsAt ? new Date(payload.endsAt) : null,
    },
  });
};

const getAll = async (
  params: Record<string, string | undefined>,
  options: IPaginationOptions,
  isPublic = false,
) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelper.calculatePagination(options);
  const { searchTerm, isActive } = params;

  const andConditions: Prisma.BannerWhereInput[] = [];
  if (searchTerm) {
    andConditions.push({
      OR: bannerSearchableFields.map((field) => ({
        [field]: { contains: searchTerm, mode: "insensitive" as const },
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
  } else if (isActive !== undefined) {
    andConditions.push({ isActive: isActive === "true" });
  }

  const where: Prisma.BannerWhereInput = andConditions.length
    ? { AND: andConditions }
    : {};

  const [data, total] = await Promise.all([
    prisma.banner.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy === "sortOrder" ? "sortOrder" : "createdAt"]: sortOrder },
    }),
    prisma.banner.count({ where }),
  ]);

  return { meta: buildPaginationMeta(page, limit, total), data };
};

const getById = async (id: string) => {
  const banner = await prisma.banner.findUnique({ where: { id } });
  if (!banner) throw new ApiError(httpStatus.NOT_FOUND, "Banner not found.");
  return banner;
};

const update = async (id: string, payload: Prisma.BannerUpdateInput) => {
  const banner = await prisma.banner.findUnique({ where: { id } });
  if (!banner) throw new ApiError(httpStatus.NOT_FOUND, "Banner not found.");

  return prisma.banner.update({
    where: { id },
    data: {
      ...payload,
      startsAt:
        payload.startsAt !== undefined
          ? payload.startsAt
            ? new Date(payload.startsAt as string)
            : null
          : undefined,
      endsAt:
        payload.endsAt !== undefined
          ? payload.endsAt
            ? new Date(payload.endsAt as string)
            : null
          : undefined,
    },
  });
};

const remove = async (id: string) => {
  const banner = await prisma.banner.findUnique({ where: { id } });
  if (!banner) throw new ApiError(httpStatus.NOT_FOUND, "Banner not found.");
  return prisma.banner.delete({ where: { id } });
};

export const bannerService = { create, getAll, getById, update, remove };
