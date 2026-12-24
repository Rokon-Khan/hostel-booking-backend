import { Request, Response } from "express";
import httpStatus from "http-status";
import { UserStatus } from "../../../../generated/prisma/enums";
import { AuthenticatedRequest } from "../../middlewares/auth.middleware";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { paymentService } from "../payment/payment.service";
import { adminService } from "./admin.service";

const listUsers = catchAsync(async (_req: Request, res: Response) => {
  const result = await adminService.listUsers(res.locals.validatedQuery ?? {});
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Users fetched successfully!",
    meta: result.meta,
    data: result.data,
  });
});

const changeUserRole = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await adminService.changeUserRole(
      req.user!,
      String(req.params.id),
      req.body.role,
      req.ip,
    );
    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "User role updated successfully!",
      data: result,
    });
  },
);

const changeUserStatus = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await adminService.changeUserStatus(
      req.user!,
      String(req.params.id),
      req.body.status as UserStatus,
      req.body.reason,
      req.ip,
    );
    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "User status updated successfully!",
      data: result,
    });
  },
);

const listAllBookings = catchAsync(async (_req: Request, res: Response) => {
  const result = await adminService.listAllBookings(
    res.locals.validatedQuery ?? {},
  );
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "All bookings fetched!",
    meta: result.meta,
    data: result.data,
  });
});

const listAllPayments = catchAsync(async (_req: Request, res: Response) => {
  const result = await adminService.listAllPayments(
    res.locals.validatedQuery ?? {},
  );
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "All payments fetched!",
    meta: result.meta,
    data: result.data,
  });
});

const syncPayment = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await paymentService.syncPaymentWithStripe(
      String(req.params.id),
      req.user!,
      req.ip,
    );
    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message:
        result.stripePaymentStatus === "paid"
          ? "Payment synced from Stripe and marked PAID!"
          : `Payment status checked with Stripe (${result.stripeStatus}).`,
      data: result,
    });
  },
);

const refundPayment = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await paymentService.refundPayment(
      String(req.params.id),
      req.user!,
      req.body?.reason,
      req.ip,
    );
    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Refund issued and booking cancelled!",
      data: result,
    });
  },
);

const listAuditLogs = catchAsync(async (_req: Request, res: Response) => {
  const result = await adminService.listAuditLogs(
    res.locals.validatedQuery ?? {},
  );
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Audit logs fetched!",
    meta: result.meta,
    data: result.data,
  });
});

const getAdminStats = catchAsync(async (_req: Request, res: Response) => {
  const result = await adminService.getAdminStats();
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Admin stats fetched!",
    data: result,
  });
});

const getManagerStats = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await adminService.getManagerStats(req.user!);
    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Manager stats fetched!",
      data: result,
    });
  },
);

const getStudentStats = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await adminService.getStudentStats(req.user!);
    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Student stats fetched!",
      data: result,
    });
  },
);

const getPublicStats = catchAsync(async (_req: Request, res: Response) => {
  const result = await adminService.getPublicStats();
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Public stats fetched!",
    data: result,
  });
});

export const adminController = {
  listUsers,
  changeUserRole,
  changeUserStatus,
  listAllBookings,
  listAllPayments,
  syncPayment,
  refundPayment,
  listAuditLogs,
  getAdminStats,
  getManagerStats,
  getStudentStats,
  getPublicStats,
};
