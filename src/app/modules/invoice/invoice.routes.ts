import express, { Response } from "express";
import httpStatus from "http-status";
import { UserRole } from "../../../../generated/prisma/enums";
import auth, { AuthenticatedRequest } from "../../middlewares/auth.middleware";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { invoiceService } from "./invoice.service";

const router = express.Router();

router.get(
  "/me",
  auth(UserRole.STUDENT, UserRole.ADMIN),
  catchAsync(async (req: AuthenticatedRequest, res: Response) => {
    const data = await invoiceService.getMyInvoices(req.user!);
    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Invoices fetched successfully!",
      data,
    });
  }),
);

router.get(
  "/:id/pdf",
  auth(UserRole.STUDENT, UserRole.MANAGER, UserRole.ADMIN),
  catchAsync(async (req: AuthenticatedRequest, res: Response) => {
    const { filename, buffer } = await invoiceService.getInvoicePdfBuffer(
      String(req.params.id),
      req.user!,
    );
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", buffer.length);
    res.status(httpStatus.OK).send(buffer);
  }),
);

router.post(
  "/:id/resend",
  auth(UserRole.STUDENT, UserRole.ADMIN),
  catchAsync(async (req: AuthenticatedRequest, res: Response) => {
    const data = await invoiceService.resendInvoiceEmail(
      String(req.params.id),
      req.user!,
    );
    sendResponse(res, {
      httpStatusCode: httpStatus.OK,
      success: true,
      message: "Invoice email queued successfully!",
      data,
    });
  }),
);

export const invoiceRoutes = router;
