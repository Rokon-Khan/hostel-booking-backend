/* eslint-disable @typescript-eslint/no-explicit-any */
import httpStatus from "http-status";
import { Prisma } from "../../../../generated/prisma/client";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import { paginationHelper } from "../../helpers/paginationHelper";
import { IPaginationOptions } from "../../interfaces/pagination";
import { reviewSearchableFields } from "./review.constant";

const reviewInclude = {
  user: {
    select: {
      id: true,
      email: true,
      fullName: true,
      profilePhoto: true,
    },
  },
  replies: {
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      },
    },
    orderBy: { createdAt: "asc" as const },
  },
};

const updateProductRatingStats = async (productId: number) => {
  const reviews = await prisma.review.findMany({
    where: { productId, status: "APPROVED" },
    select: { rating: true },
  });

  const reviewCount = reviews.length;
  const avgRating =
    reviewCount > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
      : 0;

  await prisma.product.update({
    where: { id: productId },
    data: {
      avgRating,
      reviewCount,
    },
  });
};

const create = async (userId: number, payload: any) => {
  const { productId, orderItemId, rating, title, comment, images } = payload;

  // Verify product exists
  const product = await prisma.product.findFirst({
    where: { id: productId, deletedAt: null },
  });
  if (!product) throw new ApiError(httpStatus.NOT_FOUND, "Product not found.");

  // Check unique constraint manually
  const existingReview = await prisma.review.findFirst({
    where: {
      productId,
      userId,
      orderItemId: orderItemId ?? null,
    },
  });
  if (existingReview) {
    throw new ApiError(
      httpStatus.CONFLICT,
      "You have already reviewed this product for this order item.",
    );
  }

  let isVerifiedPurchase = false;
  if (orderItemId) {
    const orderItem = await prisma.orderItem.findFirst({
      where: {
        id: orderItemId,
        productId,
        order: {
          userId,
          status: "DELIVERED",
        },
      },
    });
    if (!orderItem) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Invalid order item or order is not delivered.",
      );
    }
    isVerifiedPurchase = true;
  } else {
    // Check if the user has any delivered order with this product to mark it as verified
    const purchasedItem = await prisma.orderItem.findFirst({
      where: {
        productId,
        order: {
          userId,
          status: "DELIVERED",
        },
      },
    });
    if (purchasedItem) {
      isVerifiedPurchase = true;
    }
  }

  // Reviews are PENDING by default
  const review = await prisma.review.create({
    data: {
      productId,
      userId,
      orderItemId: orderItemId ?? null,
      rating,
      title,
      comment,
      images,
      status: "PENDING",
      isVerifiedPurchase,
    },
    include: reviewInclude,
  });

  return review;
};

const getAll = async (params: any, options: IPaginationOptions) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelper.calculatePagination(options);
  const { searchTerm, status, productId, userId, isVerifiedPurchase } = params;

  const andConditions: Prisma.ReviewWhereInput[] = [];

  if (searchTerm) {
    andConditions.push({
      OR: reviewSearchableFields.map((field) => ({
        [field]: { contains: searchTerm, mode: "insensitive" },
      })),
    });
  }
  if (status) andConditions.push({ status: status as any });
  if (productId) andConditions.push({ productId: Number(productId) });
  if (userId) andConditions.push({ userId: Number(userId) });
  if (isVerifiedPurchase !== undefined)
    andConditions.push({
      isVerifiedPurchase: isVerifiedPurchase === "true",
    });

  const where: Prisma.ReviewWhereInput =
    andConditions.length ? { AND: andConditions } : {};

  const [data, total] = await Promise.all([
    prisma.review.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: reviewInclude,
    }),
    prisma.review.count({ where }),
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

const getByProductId = async (productId: number, options: IPaginationOptions) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelper.calculatePagination(options);

  const where: Prisma.ReviewWhereInput = {
    productId,
    status: "APPROVED",
  };

  const [data, total] = await Promise.all([
    prisma.review.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: reviewInclude,
    }),
    prisma.review.count({ where }),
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
  const review = await prisma.review.findUnique({
    where: { id },
    include: reviewInclude,
  });
  if (!review) throw new ApiError(httpStatus.NOT_FOUND, "Review not found.");
  return review;
};

const update = async (userId: number, id: number, payload: any) => {
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) throw new ApiError(httpStatus.NOT_FOUND, "Review not found.");
  if (review.userId !== userId)
    throw new ApiError(httpStatus.FORBIDDEN, "Forbidden.");

  const updated = await prisma.review.update({
    where: { id },
    data: {
      ...payload,
      status: "PENDING", // Re-evaluation required on update
    },
    include: reviewInclude,
  });

  // Since it went back to PENDING, recalculate stats
  await updateProductRatingStats(review.productId);

  return updated;
};

const updateStatus = async (id: number, status: any) => {
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) throw new ApiError(httpStatus.NOT_FOUND, "Review not found.");

  const updated = await prisma.review.update({
    where: { id },
    data: { status },
    include: reviewInclude,
  });

  await updateProductRatingStats(review.productId);

  return updated;
};

const incrementHelpful = async (id: number) => {
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) throw new ApiError(httpStatus.NOT_FOUND, "Review not found.");

  return prisma.review.update({
    where: { id },
    data: { helpfulCount: { increment: 1 } },
    include: reviewInclude,
  });
};

const addReply = async (reviewId: number, adminUserId: number, replyContent: string) => {
  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review) throw new ApiError(httpStatus.NOT_FOUND, "Review not found.");

  const reply = await prisma.reviewReply.create({
    data: {
      reviewId,
      userId: adminUserId,
      reply: replyContent,
    },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          role: true,
        },
      },
    },
  });

  return reply;
};

const remove = async (id: number, userId?: number) => {
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) throw new ApiError(httpStatus.NOT_FOUND, "Review not found.");

  if (userId && review.userId !== userId)
    throw new ApiError(httpStatus.FORBIDDEN, "Forbidden.");

  await prisma.review.delete({ where: { id } });

  await updateProductRatingStats(review.productId);

  return null;
};

export const reviewService = {
  create,
  getAll,
  getByProductId,
  getById,
  update,
  updateStatus,
  incrementHelpful,
  addReply,
  remove,
};
