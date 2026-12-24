import { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../shared/catchAsync";
import pick from "../../shared/pick";
import { sendResponse } from "../../shared/sendResponse";
import { faqFilterableFields } from "./faq.constant";
import { faqService } from "./faq.service";

const create = catchAsync(async (req: Request, res: Response) => {
  const result = await faqService.create(req.body);
  sendResponse(res, {
    httpStatusCode: httpStatus.CREATED,
    success: true,
    message: "FAQ created successfully.",
    data: result,
  });
});

const getAllPublic = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, faqFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await faqService.getAll(
    filters as Record<string, string | undefined>,
    options,
    true,
  );
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "Active FAQs retrieved successfully.",
    meta: result.meta,
    data: result.data,
  });
});

const getAllAdmin = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, faqFilterableFields);
  const options = pick(req.query, ["limit", "page", "sortBy", "sortOrder"]);
  const result = await faqService.getAll(
    filters as Record<string, string | undefined>,
    options,
    false,
  );
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "FAQs retrieved successfully.",
    meta: result.meta,
    data: result.data,
  });
});

const getById = catchAsync(async (req: Request, res: Response) => {
  const result = await faqService.getById(String(req.params.id));
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "FAQ retrieved successfully.",
    data: result,
  });
});

const update = catchAsync(async (req: Request, res: Response) => {
  const result = await faqService.update(String(req.params.id), req.body);
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "FAQ updated successfully.",
    data: result,
  });
});

const remove = catchAsync(async (req: Request, res: Response) => {
  await faqService.remove(String(req.params.id));
  sendResponse(res, {
    httpStatusCode: httpStatus.OK,
    success: true,
    message: "FAQ deleted successfully.",
    data: null,
  });
});

export const faqController = {
  create,
  getAllPublic,
  getAllAdmin,
  getById,
  update,
  remove,
};
