import { Request, Response } from "express";
import httpStatus from "http-status";
import { IAuthUser } from "../../interfaces/common";
import { catchAsync } from "../../shared/catchAsync";
import pick from "../../shared/pick";
import { sendResponse } from "../../shared/sendResponse";
import { couponFilterableFields } from "./coupon.constant";
import { couponService } from "./coupon.service";

const create = catchAsync(async (req: Request, res: Response) => {
  const result = await couponService.create(req.body);
  sendResponse(res, {
    httpStatusCode: httpStatus.CREATED,
    success: true,
    message: "Coupon created successfully.",
    data: result,
  });
});

const getAll = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, couponFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await couponService.getAll(filters, options);
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Coupons retrieved successfully.",
    meta: result.meta,
    data: result.data,
  });
});

const getById = catchAsync(async (req: Request, res: Response) => {
  const result = await couponService.getById(Number(req.params.id));
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Coupon retrieved successfully.",
    data: result,
  });
});

const validate = catchAsync(
  async (req: Request & { user?: IAuthUser }, res: Response) => {
    const { code, orderAmount, userId } = req.body;
    const resolvedUserId = userId ?? req.user?.id;
    const result = await couponService.validate(
      code,
      Number(orderAmount),
      resolvedUserId ? Number(resolvedUserId) : undefined,
    );
    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Coupon is valid.",
      data: result,
    });
  },
);

const update = catchAsync(async (req: Request, res: Response) => {
  const result = await couponService.update(Number(req.params.id), req.body);
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Coupon updated successfully.",
    data: result,
  });
});

const remove = catchAsync(async (req: Request, res: Response) => {
  await couponService.remove(Number(req.params.id));
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Coupon deactivated successfully.",
    data: null,
  });
});

export const couponController = {
  create,
  getAll,
  getById,
  validate,
  update,
  remove,
};
