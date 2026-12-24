import httpStatus from "http-status";
import {
  BookingStatus,
  ReviewStatus,
  UserRole,
} from "../../../../generated/prisma/enums";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import {
  buildPaginationMeta,
  paginationHelper,
} from "../../helpers/paginationHelper";
import { IAuthUser } from "../../interfaces/common";
import { IPaginationOptions } from "../../interfaces/pagination";

const reviewInclude = {
  student: {
    select: {
      id: true,
      fullName: true,
      university: true,
      profilePhoto: true,
    },
  },
} as const;

const getByHostelId = async (hostelId: string, options: IPaginationOptions) => {
  const { page, limit, skip } = paginationHelper.calculatePagination(options);

  const hostel = await prisma.hostel.findFirst({
    where: { id: hostelId, deletedAt: null },
    select: { id: true },
  });
  if (!hostel) throw new ApiError(httpStatus.NOT_FOUND, "Hostel not found.");

  const where = { hostelId, status: ReviewStatus.APPROVED };

  const [reviews, total, allRatings] = await Promise.all([
    prisma.review.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: reviewInclude,
    }),
    prisma.review.count({ where }),
    prisma.review.findMany({
      where,
      select: { rating: true },
    }),
  ]);

  const count = allRatings.length;
  const average = count
    ? Number(
        (allRatings.reduce((s, r) => s + r.rating, 0) / count).toFixed(2),
      )
    : 0;
  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: allRatings.filter((r) => r.rating === star).length,
  }));

  return {
    meta: buildPaginationMeta(page, limit, total),
    data: {
      reviews,
      summary: { average, count, distribution },
    },
  };
};

const createForHostel = async (
  hostelId: string,
  student: IAuthUser,
  payload: { rating: number; comment: string },
) => {
  const hostel = await prisma.hostel.findFirst({
    where: { id: hostelId, deletedAt: null },
    select: { id: true },
  });
  if (!hostel) throw new ApiError(httpStatus.NOT_FOUND, "Hostel not found.");

  // Eligibility: student must have a PAID or COMPLETED booking at this hostel
  const eligible = await prisma.booking.findFirst({
    where: {
      studentId: student.id,
      status: { in: [BookingStatus.PAID, BookingStatus.COMPLETED] },
      seat: { room: { hostelId } },
    },
    select: { id: true },
  });

  if (!eligible) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Only students with a paid or completed stay at this hostel can leave a review.",
    );
  }

  const existing = await prisma.review.findUnique({
    where: {
      studentId_hostelId: {
        studentId: student.id,
        hostelId,
      },
    },
  });
  if (existing) {
    throw new ApiError(
      httpStatus.CONFLICT,
      "You have already reviewed this hostel. You can edit your existing review.",
    );
  }

  return prisma.review.create({
    data: {
      hostelId,
      studentId: student.id,
      rating: payload.rating,
      comment: payload.comment.trim(),
      status: ReviewStatus.APPROVED,
    },
    include: reviewInclude,
  });
};

const updateReview = async (
  id: string,
  actor: IAuthUser,
  payload: { rating?: number; comment?: string },
) => {
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) throw new ApiError(httpStatus.NOT_FOUND, "Review not found.");
  if (review.studentId !== actor.id && actor.role !== UserRole.ADMIN) {
    throw new ApiError(httpStatus.FORBIDDEN, "Access denied.");
  }

  return prisma.review.update({
    where: { id },
    data: {
      ...(payload.rating !== undefined ? { rating: payload.rating } : {}),
      ...(payload.comment !== undefined
        ? { comment: payload.comment.trim() }
        : {}),
    },
    include: reviewInclude,
  });
};

const deleteReview = async (id: string, actor: IAuthUser) => {
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review) throw new ApiError(httpStatus.NOT_FOUND, "Review not found.");
  if (review.studentId !== actor.id && actor.role !== UserRole.ADMIN) {
    throw new ApiError(httpStatus.FORBIDDEN, "Access denied.");
  }

  await prisma.review.delete({ where: { id } });
  return null;
};

export const reviewService = {
  getByHostelId,
  createForHostel,
  updateReview,
  deleteReview,
};
