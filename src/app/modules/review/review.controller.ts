import { Request, Response } from "express";
import httpStatus from "http-status";
import { IAuthUser } from "../../interfaces/common";
import { catchAsync } from "../../shared/catchAsync";
import pick from "../../shared/pick";
import { sendResponse } from "../../shared/sendResponse";
import { reviewFilterableFields } from "./review.constant";
import { reviewService } from "./review.service";

const create = catchAsync(
  async (req: Request & { user?: IAuthUser }, res: Response) => {
    const result = await reviewService.create(Number(req.user?.id), req.body);
    sendResponse(res, {
      httpStatusCode: httpStatus.CREATED,
      success: true,
      message: "Review submitted successfully and is pending approval.",
      data: result,
    });
  },
);

const getAll = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, reviewFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await reviewService.getAll(filters, options);
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Reviews retrieved successfully.",
    meta: result.meta,
    data: result.data,
  });
});

const getByProductId = catchAsync(async (req: Request, res: Response) => {
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await reviewService.getByProductId(
    Number(req.params.productId),
    options,
  );
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Approved reviews for product retrieved successfully.",
    meta: result.meta,
    data: result.data,
  });
});

const getById = catchAsync(async (req: Request, res: Response) => {
  const result = await reviewService.getById(Number(req.params.id));
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Review retrieved successfully.",
    data: result,
  });
});

const update = catchAsync(
  async (req: Request & { user?: IAuthUser }, res: Response) => {
    const result = await reviewService.update(
      Number(req.user?.id),
      Number(req.params.id),
      req.body,
    );
    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Review updated successfully and is pending re-approval.",
      data: result,
    });
  },
);

const updateStatus = catchAsync(async (req: Request, res: Response) => {
  const result = await reviewService.updateStatus(
    Number(req.params.id),
    req.body.status,
  );
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Review status updated successfully.",
    data: result,
  });
});

const incrementHelpful = catchAsync(async (req: Request, res: Response) => {
  const result = await reviewService.incrementHelpful(Number(req.params.id));
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Review marked helpful.",
    data: result,
  });
});

const addReply = catchAsync(
  async (req: Request & { user?: IAuthUser }, res: Response) => {
    const result = await reviewService.addReply(
      Number(req.params.id),
      Number(req.user?.id),
      req.body.reply,
    );
    sendResponse(res, {
      httpStatusCode: httpStatus.CREATED,
      success: true,
      message: "Reply added successfully.",
      data: result,
    });
  },
);

const remove = catchAsync(
  async (req: Request & { user?: IAuthUser }, res: Response) => {
    const isAdmin =
      req.user?.role === "SUPER_ADMIN" || req.user?.role === "ADMIN";
    const userId = isAdmin ? undefined : Number(req.user?.id);
    await reviewService.remove(Number(req.params.id), userId);
    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Review deleted successfully.",
      data: null,
    });
  },
);

export const reviewController = {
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
