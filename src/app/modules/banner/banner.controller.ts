import { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../shared/catchAsync";
import pick from "../../shared/pick";
import { sendResponse } from "../../shared/sendResponse";
import { bannerFilterableFields } from "./banner.constant";
import { bannerService } from "./banner.service";

const create = catchAsync(async (req: Request, res: Response) => {
  const result = await bannerService.create(req.body);
  sendResponse(res, {
    httpStatusCode: httpStatus.CREATED,
    success: true,
    message: "Banner created successfully.",
    data: result,
  });
});

const getAllPublic = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, bannerFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await bannerService.getAll(
    filters as Record<string, string | undefined>,
    options,
    true,
  );
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Active banners retrieved successfully.",
    meta: result.meta,
    data: result.data,
  });
});

const getAllAdmin = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, bannerFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await bannerService.getAll(
    filters as Record<string, string | undefined>,
    options,
    false,
  );
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Banners retrieved successfully.",
    meta: result.meta,
    data: result.data,
  });
});

const getById = catchAsync(async (req: Request, res: Response) => {
  const result = await bannerService.getById(String(req.params.id));
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Banner retrieved successfully.",
    data: result,
  });
});

const update = catchAsync(async (req: Request, res: Response) => {
  const result = await bannerService.update(String(req.params.id), req.body);
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Banner updated successfully.",
    data: result,
  });
});

const remove = catchAsync(async (req: Request, res: Response) => {
  await bannerService.remove(String(req.params.id));
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Banner deleted successfully.",
    data: null,
  });
});

export const bannerController = {
  create,
  getAllPublic,
  getAllAdmin,
  getById,
  update,
  remove,
};
