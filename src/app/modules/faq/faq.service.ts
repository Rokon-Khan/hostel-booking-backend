import httpStatus from "http-status";
import { Prisma } from "../../../../generated/prisma/client";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import {
  buildPaginationMeta,
  paginationHelper,
} from "../../helpers/paginationHelper";
import { IPaginationOptions } from "../../interfaces/pagination";
import { faqSearchableFields } from "./faq.constant";

const create = async (payload: Prisma.FAQCreateInput) => {
  return prisma.fAQ.create({ data: payload });
};

const getAll = async (
  params: Record<string, string | undefined>,
  options: IPaginationOptions,
  isPublic = false,
) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelper.calculatePagination(options, "position", "asc");
  const { searchTerm, category, isActive } = params;

  const andConditions: Prisma.FAQWhereInput[] = [];
  if (searchTerm) {
    andConditions.push({
      OR: faqSearchableFields.map((field) => ({
        [field]: { contains: searchTerm, mode: "insensitive" as const },
      })),
    });
  }
  if (category) andConditions.push({ category });
  if (isPublic) {
    andConditions.push({ isActive: true });
  } else if (isActive !== undefined) {
    andConditions.push({ isActive: isActive === "true" });
  }

  const where: Prisma.FAQWhereInput = andConditions.length
    ? { AND: andConditions }
    : {};

  const safeSort = sortBy === "createdAt" ? "createdAt" : "position";
  const [data, total] = await Promise.all([
    prisma.fAQ.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [safeSort]: sortOrder },
    }),
    prisma.fAQ.count({ where }),
  ]);

  return { meta: buildPaginationMeta(page, limit, total), data };
};

const getById = async (id: string) => {
  const faq = await prisma.fAQ.findUnique({ where: { id } });
  if (!faq) throw new ApiError(httpStatus.NOT_FOUND, "FAQ not found.");
  return faq;
};

const update = async (id: string, payload: Prisma.FAQUpdateInput) => {
  const faq = await prisma.fAQ.findUnique({ where: { id } });
  if (!faq) throw new ApiError(httpStatus.NOT_FOUND, "FAQ not found.");
  return prisma.fAQ.update({ where: { id }, data: payload });
};

const remove = async (id: string) => {
  const faq = await prisma.fAQ.findUnique({ where: { id } });
  if (!faq) throw new ApiError(httpStatus.NOT_FOUND, "FAQ not found.");
  return prisma.fAQ.delete({ where: { id } });
};

export const faqService = { create, getAll, getById, update, remove };
