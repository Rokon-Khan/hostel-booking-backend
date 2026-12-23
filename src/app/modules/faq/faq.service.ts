/* eslint-disable @typescript-eslint/no-explicit-any */
import httpStatus from "http-status";
import { Prisma } from "../../../../generated/prisma/client";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import { paginationHelper } from "../../helpers/paginationHelper";
import { IPaginationOptions } from "../../interfaces/pagination";
import { faqSearchableFields } from "./faq.constant";

const create = async (payload: any) => {
  return prisma.fAQ.create({
    data: payload,
  });
};

const getAll = async (params: any, options: IPaginationOptions, isPublic: boolean = false) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelper.calculatePagination(options);
  const { searchTerm, category, isActive } = params;

  const andConditions: Prisma.FAQWhereInput[] = [];

  if (searchTerm) {
    andConditions.push({
      OR: faqSearchableFields.map((field) => ({
        [field]: { contains: searchTerm, mode: "insensitive" },
      })),
    });
  }

  if (category) {
    andConditions.push({ category });
  }

  if (isPublic) {
    andConditions.push({ isActive: true });
  } else {
    if (isActive !== undefined) {
      andConditions.push({ isActive: isActive === "true" });
    }
  }

  const where: Prisma.FAQWhereInput =
    andConditions.length ? { AND: andConditions } : {};

  // Default to sort by position asc if sortBy is not specified
  const finalSortBy = options.sortBy ? sortBy : "position";
  const finalSortOrder = options.sortOrder ? sortOrder : "asc";

  const [data, total] = await Promise.all([
    prisma.fAQ.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [finalSortBy]: finalSortOrder },
    }),
    prisma.fAQ.count({ where }),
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
  const faq = await prisma.fAQ.findUnique({ where: { id } });
  if (!faq) throw new ApiError(httpStatus.NOT_FOUND, "FAQ not found.");
  return faq;
};

const update = async (id: number, payload: any) => {
  const faq = await prisma.fAQ.findUnique({ where: { id } });
  if (!faq) throw new ApiError(httpStatus.NOT_FOUND, "FAQ not found.");

  return prisma.fAQ.update({
    where: { id },
    data: payload,
  });
};

const remove = async (id: number) => {
  const faq = await prisma.fAQ.findUnique({ where: { id } });
  if (!faq) throw new ApiError(httpStatus.NOT_FOUND, "FAQ not found.");

  return prisma.fAQ.delete({ where: { id } });
};

export const faqService = {
  create,
  getAll,
  getById,
  update,
  remove,
};
