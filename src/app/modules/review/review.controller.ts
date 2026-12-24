import { Request, Response } from "express";
import httpStatus from "http-status";
import { AuthenticatedRequest } from "../../middlewares/auth.middleware";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { reviewService } from "./review.service";

const getByHostelId = catchAsync(async (req: Request, res: Response) => {
  const result = await reviewService.getByHostelId(String(req.params.id), {
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 20,
  });

  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Reviews fetched successfully!",
    meta: result.meta,
    data: result.data,
  });
});

const createForHostel = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await reviewService.createForHostel(
      String(req.params.id),
      req.user!,
      req.body,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.CREATED,
      success: true,
      message: "Review posted successfully!",
      data: result,
    });
  },
);

const updateReview = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await reviewService.updateReview(
      String(req.params.id),
      req.user!,
      req.body,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Review updated successfully!",
      data: result,
    });
  },
);

const deleteReview = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    await reviewService.deleteReview(String(req.params.id), req.user!);

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Review deleted successfully!",
      data: null,
    });
  },
);

export const reviewController = {
  getByHostelId,
  createForHostel,
  updateReview,
  deleteReview,
};
