/* eslint-disable @typescript-eslint/no-explicit-any */
import httpStatus from "http-status";
import { Prisma } from "../../../../generated/prisma/client";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import { paginationHelper } from "../../helpers/paginationHelper";
import { IPaginationOptions } from "../../interfaces/pagination";
import { decimal } from "../../utils/moduleHelpers";
import { couponSearchableFields } from "./coupon.constant";

const create = async (payload: any) => {
  const existing = await prisma.coupon.findUnique({
    where: { code: payload.code.toUpperCase() },
  });
  if (existing)
    throw new ApiError(httpStatus.CONFLICT, "Coupon code already exists.");

  return prisma.coupon.create({
    data: {
      ...payload,
      code: payload.code.toUpperCase(),
      value: decimal(payload.value),
      minOrderAmount: payload.minOrderAmount
        ? decimal(payload.minOrderAmount)
        : null,
      maxDiscountAmount: payload.maxDiscountAmount
        ? decimal(payload.maxDiscountAmount)
        : null,
      startsAt: payload.startsAt ? new Date(payload.startsAt) : null,
      expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
    },
  });
};

const getAll = async (params: any, options: IPaginationOptions) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelper.calculatePagination(options);
  const { searchTerm, type, isActive } = params;

  const andConditions: Prisma.CouponWhereInput[] = [];

  if (searchTerm) {
    andConditions.push({
      OR: couponSearchableFields.map((field) => ({
        [field]: { contains: searchTerm, mode: "insensitive" },
      })),
    });
  }
  if (type) andConditions.push({ type: type as any });
  if (isActive !== undefined)
    andConditions.push({ isActive: isActive === "true" });

  const where: Prisma.CouponWhereInput =
    andConditions.length ? { AND: andConditions } : {};

  const [data, total] = await Promise.all([
    prisma.coupon.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
    }),
    prisma.coupon.count({ where }),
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
  const coupon = await prisma.coupon.findUnique({ where: { id } });
  if (!coupon) throw new ApiError(httpStatus.NOT_FOUND, "Coupon not found.");
  return coupon;
};

/**
 * Validates a coupon and computes the discount amount.
 * Throws ApiError with specific messages on failure.
 */
export const validateCoupon = async (
  code: string,
  orderAmount: number,
  userId?: number,
): Promise<{ coupon: any; discountAmount: number }> => {
  const coupon = await prisma.coupon.findUnique({
    where: { code: code.toUpperCase() },
  });

  if (!coupon || !coupon.isActive)
    throw new ApiError(httpStatus.NOT_FOUND, "Coupon not found or inactive.");

  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now)
    throw new ApiError(
      httpStatus.UNPROCESSABLE_ENTITY,
      "Coupon is not yet active.",
    );
  if (coupon.expiresAt && coupon.expiresAt < now)
    throw new ApiError(
      httpStatus.UNPROCESSABLE_ENTITY,
      "Coupon has expired.",
    );

  if (coupon.minOrderAmount && orderAmount < Number(coupon.minOrderAmount))
    throw new ApiError(
      httpStatus.UNPROCESSABLE_ENTITY,
      `Minimum order amount is ${coupon.minOrderAmount} to use this coupon.`,
    );

  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit)
    throw new ApiError(
      httpStatus.UNPROCESSABLE_ENTITY,
      "Coupon usage limit reached.",
    );

  // Per-user limit check
  if (userId && coupon.usageLimitPerUser) {
    const userUsageCount = await prisma.couponUsage.count({
      where: { couponId: coupon.id, userId },
    });
    if (userUsageCount >= coupon.usageLimitPerUser)
      throw new ApiError(
        httpStatus.UNPROCESSABLE_ENTITY,
        "You have already used this coupon the maximum number of times.",
      );
  }

  let discountAmount = 0;
  const value = Number(coupon.value);

  if (coupon.type === "PERCENTAGE") {
    discountAmount = (orderAmount * value) / 100;
    if (coupon.maxDiscountAmount)
      discountAmount = Math.min(discountAmount, Number(coupon.maxDiscountAmount));
  } else if (coupon.type === "FIXED_AMOUNT") {
    discountAmount = Math.min(value, orderAmount);
  } else if (coupon.type === "FREE_SHIPPING") {
    discountAmount = 0; // Handled at order level — shipping cost set to 0
  }

  return { coupon, discountAmount };
};

const validate = async (
  code: string,
  orderAmount: number,
  userId?: number,
) => {
  const { coupon, discountAmount } = await validateCoupon(
    code,
    orderAmount,
    userId,
  );
  return {
    coupon: {
      id: coupon.id,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      minOrderAmount: coupon.minOrderAmount,
      maxDiscountAmount: coupon.maxDiscountAmount,
    },
    discountAmount,
    finalAmount: orderAmount - discountAmount,
  };
};

const update = async (id: number, payload: any) => {
  const coupon = await prisma.coupon.findUnique({ where: { id } });
  if (!coupon) throw new ApiError(httpStatus.NOT_FOUND, "Coupon not found.");

  if (payload.code && payload.code !== coupon.code) {
    const existing = await prisma.coupon.findFirst({
      where: { code: payload.code.toUpperCase(), NOT: { id } },
    });
    if (existing)
      throw new ApiError(httpStatus.CONFLICT, "Coupon code already exists.");
  }

  const updateData: any = { ...payload };
  if (payload.code) updateData.code = payload.code.toUpperCase();
  if (payload.value !== undefined) updateData.value = decimal(payload.value);
  if (payload.minOrderAmount !== undefined)
    updateData.minOrderAmount =
      payload.minOrderAmount !== null ? decimal(payload.minOrderAmount) : null;
  if (payload.maxDiscountAmount !== undefined)
    updateData.maxDiscountAmount =
      payload.maxDiscountAmount !== null
        ? decimal(payload.maxDiscountAmount)
        : null;
  if (payload.startsAt !== undefined)
    updateData.startsAt =
      payload.startsAt !== null ? new Date(payload.startsAt) : null;
  if (payload.expiresAt !== undefined)
    updateData.expiresAt =
      payload.expiresAt !== null ? new Date(payload.expiresAt) : null;

  return prisma.coupon.update({ where: { id }, data: updateData });
};

const remove = async (id: number) => {
  const coupon = await prisma.coupon.findUnique({ where: { id } });
  if (!coupon) throw new ApiError(httpStatus.NOT_FOUND, "Coupon not found.");
  return prisma.coupon.update({ where: { id }, data: { isActive: false } });
};

export const couponService = {
  create,
  getAll,
  getById,
  validate,
  update,
  remove,
};
