import { Request, Response } from "express";
import httpStatus from "http-status";
import ApiError from "../../errorHelpers/ApiError";
import { AuthenticatedRequest } from "../../middlewares/auth.middleware";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { PaymentFilterParams, paymentService } from "./payment.service";

const createCheckoutSession = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await paymentService.createCheckoutSession(
      req.user!,
      req.body.bookingId,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: result.reused
        ? "Resuming existing checkout session."
        : "Stripe checkout session created!",
      data: result,
    });
  },
);

const getSessionStatus = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await paymentService.getSessionStatus(
      String(req.params.sessionId),
      req.user!,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Payment session status fetched!",
      data: result,
    });
  },
);

const getMyPayments = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const params = (res.locals.validatedQuery ?? {}) as PaymentFilterParams;
    const result = await paymentService.getMyPayments(req.user!, params);

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Payment history fetched!",
      meta: result.meta,
      data: result.data,
    });
  },
);

const listManagerPayments = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const params = (res.locals.validatedQuery ?? {}) as PaymentFilterParams;
    const result = await paymentService.listManagerPayments(req.user!, params);

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Hostel payments fetched!",
      meta: result.meta,
      data: result.data,
    });
  },
);

const stripeWebhook = catchAsync(async (req: Request, res: Response) => {
  const sig = req.headers["stripe-signature"];
  if (!sig || typeof sig !== "string") {
    throw new ApiError(httpStatus.BAD_REQUEST, "Missing stripe-signature header.");
  }
  const result = await paymentService.handleStripeWebhook(
    req.body as Buffer,
    sig,
  );
  res.status(httpStatus.OK).json(result);
});

export const paymentController = {
  createCheckoutSession,
  getSessionStatus,
  getMyPayments,
  listManagerPayments,
  stripeWebhook,
};
