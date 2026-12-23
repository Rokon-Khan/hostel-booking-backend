/* eslint-disable @typescript-eslint/no-explicit-any */
import httpStatus from "http-status";
import { Prisma } from "../../../../generated/prisma/client";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import { paginationHelper } from "../../helpers/paginationHelper";
import { IPaginationOptions } from "../../interfaces/pagination";
import { decimal } from "../../utils/moduleHelpers";

const paymentInclude = {
  transactions: true,
  order: {
    select: {
      id: true,
      orderNumber: true,
      email: true,
      phone: true,
      totalAmount: true,
      status: true,
    },
  },
};

const getAll = async (params: any, options: IPaginationOptions) => {
  const { page, limit, skip, sortBy, sortOrder } =
    paginationHelper.calculatePagination(options);
  const { status, method, orderId } = params;

  const andConditions: Prisma.PaymentWhereInput[] = [];
  if (status) andConditions.push({ status: status as any });
  if (method) andConditions.push({ method: method as any });
  if (orderId) andConditions.push({ orderId: Number(orderId) });

  const where: Prisma.PaymentWhereInput =
    andConditions.length ? { AND: andConditions } : {};

  const [data, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: paymentInclude,
    }),
    prisma.payment.count({ where }),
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
  const payment = await prisma.payment.findUnique({
    where: { id },
    include: paymentInclude,
  });
  if (!payment) throw new ApiError(httpStatus.NOT_FOUND, "Payment not found.");
  return payment;
};

const getByOrderId = async (orderId: number, userId?: number) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, deletedAt: null },
  });
  if (!order) throw new ApiError(httpStatus.NOT_FOUND, "Order not found.");

  if (userId && order.userId !== userId)
    throw new ApiError(httpStatus.FORBIDDEN, "Forbidden.");

  const payment = await prisma.payment.findFirst({
    where: { orderId },
    include: paymentInclude,
  });
  if (!payment)
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No payment found for this order.",
    );
  return payment;
};

const confirmCOD = async (id: number, payload: { note?: string }) => {
  const payment = await prisma.payment.findUnique({
    where: { id },
    include: { order: true },
  });
  if (!payment) throw new ApiError(httpStatus.NOT_FOUND, "Payment not found.");
  if (payment.method !== "COD")
    throw new ApiError(
      httpStatus.UNPROCESSABLE_ENTITY,
      "This endpoint is only for COD payments.",
    );
  if (payment.status === "PAID")
    throw new ApiError(
      httpStatus.UNPROCESSABLE_ENTITY,
      "Payment already confirmed.",
    );

  return prisma.$transaction(async (tx) => {
    const updated = await tx.payment.update({
      where: { id },
      data: {
        status: "PAID",
        paidAt: new Date(),
        transactions: {
          create: {
            type: "CHARGE",
            status: "PAID",
            amount: decimal(payment.amount),
            rawPayload: { note: payload.note ?? "COD confirmed by admin" },
          },
        },
      },
      include: paymentInclude,
    });

    // Update order payment status
    await tx.order.update({
      where: { id: payment.orderId },
      data: { paymentStatus: "PAID" },
    });

    return updated;
  });
};

export const paymentService = { getAll, getById, getByOrderId, confirmCOD };
