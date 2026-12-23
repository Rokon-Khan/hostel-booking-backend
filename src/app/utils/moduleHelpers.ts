/* eslint-disable @typescript-eslint/no-explicit-any */
import httpStatus from "http-status";
import { Prisma } from "../../../generated/prisma/client";
import ApiError from "../errorHelpers/ApiError";
import { paginationHelper } from "../helpers/paginationHelper";

export const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]+/gu, "");

export const paginated = async (
  delegate: any,
  where: any,
  options: any,
  orderBy: string = "createdAt",
) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelper.calculatePagination(options);
  const [data, total] = await Promise.all([
    delegate
      .findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy || orderBy]: sortOrder },
        include: { items: true },
      })
      .catch(() =>
        delegate.findMany({
          where,
          skip,
          take: limit,
          orderBy: { [sortBy || orderBy]: sortOrder },
        }),
      ),
    delegate.count({ where }),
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

export const requireRecord = async (
  delegate: any,
  id: number,
  label: string,
  where: any = {},
) => {
  const record = await delegate.findFirst({ where: { id, ...where } });
  if (!record) throw new ApiError(httpStatus.NOT_FOUND, `${label} not found.`);
  return record;
};

export const decimal = (value: unknown) =>
  new Prisma.Decimal(Number(value || 0));

export const normalizeBdPhone = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (/^01[3-9]\d{8}$/.test(digits)) return `88${digits}`;
  if (/^8801[3-9]\d{8}$/.test(digits)) return digits;
  if (/^096\d{8}$/.test(digits)) return `88${digits}`;
  if (/^88096\d{8}$/.test(digits)) return digits;
  throw new ApiError(
    httpStatus.UNPROCESSABLE_ENTITY,
    "Enter a valid Bangladesh mobile or IP phone number.",
  );
};

export const bdPhone = (z: any) => z.string().transform(normalizeBdPhone);
