import { Request, Response } from "express";
import httpStatus from "http-status";
import { IAuthUser } from "../../interfaces/common";
import { catchAsync } from "../../shared/catchAsync";
import pick from "../../shared/pick";
import { sendResponse } from "../../shared/sendResponse";
import { paymentFilterableFields } from "./payment.constant";
import { paymentService } from "./payment.service";

const getAll = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, paymentFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await paymentService.getAll(filters, options);
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Payments retrieved successfully.",
    meta: result.meta,
    data: result.data,
  });
});

const getById = catchAsync(async (req: Request, res: Response) => {
  const result = await paymentService.getById(Number(req.params.id));
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Payment retrieved successfully.",
    data: result,
  });
});

const getByOrderId = catchAsync(
  async (req: Request & { user?: IAuthUser }, res: Response) => {
    const isAdmin =
      req.user?.role === "SUPER_ADMIN" || req.user?.role === "ADMIN";
    const userId = isAdmin ? undefined : req.user?.id ? Number(req.user.id) : undefined;
    const result = await paymentService.getByOrderId(
      Number(req.params.orderId),
      userId,
    );
    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Payment retrieved successfully.",
      data: result,
    });
  },
);

const confirmCOD = catchAsync(async (req: Request, res: Response) => {
  const result = await paymentService.confirmCOD(
    Number(req.params.id),
    req.body,
  );
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "COD Payment confirmed successfully.",
    data: result,
  });
});

export const paymentController = {
  getAll,
  getById,
  getByOrderId,
  confirmCOD,
};
