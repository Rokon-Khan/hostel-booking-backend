import { Response } from "express";
import httpStatus from "http-status";
import { AuthenticatedRequest } from "../../middlewares/auth.middleware";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { bookingService } from "./booking.service";

const createBooking = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await bookingService.createBooking(req.user!, req.body);

    sendResponse(res, {
      httpStatusCode: httpStatus.CREATED,
      success: true,
      message: "Booking application submitted successfully!",
      data: result,
    });
  },
);

const getMyBookings = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const params = res.locals.validatedQuery ?? {};
    const result = await bookingService.getMyBookings(req.user!, params);

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Bookings fetched successfully!",
      meta: result.meta,
      data: result.data,
    });
  },
);

const getBookingById = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await bookingService.getBookingById(
      String(req.params.id),
      req.user!,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Booking details fetched!",
      data: result,
    });
  },
);

const updatePendingBooking = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await bookingService.updatePendingBooking(
      String(req.params.id),
      req.user!,
      req.body,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Booking application updated!",
      data: result,
    });
  },
);

const cancelBooking = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await bookingService.cancelBooking(
      String(req.params.id),
      req.user!,
      req.body?.reason,
      req.ip,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Booking cancelled successfully!",
      data: result,
    });
  },
);

const deleteBooking = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    await bookingService.deleteBooking(String(req.params.id), req.user!);

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Booking removed from history!",
      data: null,
    });
  },
);

const listManagerBookings = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const params = res.locals.validatedQuery ?? {};
    const result = await bookingService.listManagerBookings(req.user!, params);

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Applications fetched successfully!",
      meta: result.meta,
      data: result.data,
    });
  },
);

const approveBooking = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await bookingService.approveBooking(
      String(req.params.id),
      req.user!,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Booking approved! Student has 48 hours to complete payment.",
      data: result,
    });
  },
);

const rejectBooking = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await bookingService.rejectBooking(
      String(req.params.id),
      req.user!,
      req.body.reason,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Booking application rejected.",
      data: result,
    });
  },
);

const completeBooking = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await bookingService.completeBooking(
      String(req.params.id),
      req.user!,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Stay marked as completed!",
      data: result,
    });
  },
);

export const bookingController = {
  createBooking,
  getMyBookings,
  getBookingById,
  updatePendingBooking,
  cancelBooking,
  deleteBooking,
  listManagerBookings,
  approveBooking,
  rejectBooking,
  completeBooking,
};
