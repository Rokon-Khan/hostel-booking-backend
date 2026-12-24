import { Request, Response } from "express";
import httpStatus from "http-status";
import { AuthenticatedRequest } from "../../middlewares/auth.middleware";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { hostelService, ListHostelsParams } from "./hostel.service";

const listPublicHostels = catchAsync(async (_req: Request, res: Response) => {
  const params = (res.locals.validatedQuery ?? {}) as ListHostelsParams;
  const result = await hostelService.listPublicHostels(params);

  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Hostels fetched successfully!",
    meta: result.meta,
    data: result.data,
  });
});

const getHostelById = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await hostelService.getHostelById(
      String(req.params.id),
      req.user,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Hostel details fetched!",
      data: result,
    });
  },
);

const getHostelRooms = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await hostelService.getHostelRooms(
      String(req.params.id),
      req.user,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Rooms and seat availability fetched!",
      data: result,
    });
  },
);

const listManagerHostels = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const params = res.locals.validatedQuery ?? {};
    const result = await hostelService.listManagerHostels(req.user!, params);

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Hostels fetched successfully!",
      meta: result.meta,
      data: result.data,
    });
  },
);

const createHostel = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await hostelService.createHostel(req.user!, req);

    sendResponse(res, {
      httpStatusCode: httpStatus.CREATED,
      success: true,
      message: "Hostel created successfully!",
      data: result,
    });
  },
);

const updateHostel = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await hostelService.updateHostel(
      String(req.params.id),
      req.user!,
      req,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Hostel updated successfully!",
      data: result,
    });
  },
);

const deleteHostel = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await hostelService.deleteHostel(
      String(req.params.id),
      req.user!,
      req.ip,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Hostel deleted successfully!",
      data: result,
    });
  },
);

const addRoom = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await hostelService.addRoom(
      String(req.params.id),
      req.user!,
      req.body,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.CREATED,
      success: true,
      message: "Room added successfully!",
      data: result,
    });
  },
);

const updateRoom = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await hostelService.updateRoom(
      String(req.params.id),
      req.user!,
      req.body,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Room updated successfully!",
      data: result,
    });
  },
);

const deleteRoom = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await hostelService.deleteRoom(
      String(req.params.id),
      req.user!,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Room deleted successfully!",
      data: result,
    });
  },
);

const addSeat = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await hostelService.addSeat(
      String(req.params.id),
      req.user!,
      req.body,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.CREATED,
      success: true,
      message: "Seat added successfully!",
      data: result,
    });
  },
);

const updateSeat = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await hostelService.updateSeat(
      String(req.params.id),
      req.user!,
      req.body,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Seat updated successfully!",
      data: result,
    });
  },
);

const deleteSeat = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const result = await hostelService.deleteSeat(
      String(req.params.id),
      req.user!,
    );

    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Seat removed successfully!",
      data: result,
    });
  },
);

export const hostelController = {
  listPublicHostels,
  getHostelById,
  getHostelRooms,
  listManagerHostels,
  createHostel,
  updateHostel,
  deleteHostel,
  addRoom,
  updateRoom,
  deleteRoom,
  addSeat,
  updateSeat,
  deleteSeat,
};
