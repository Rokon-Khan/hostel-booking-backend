import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";

export const validateParams = (schema: ZodType) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsedResult = schema.safeParse(req.params);

    if (!parsedResult.success) {
      next(parsedResult.error);
      return;
    }

    (req as Request & { params: Record<string, string> }).params =
      parsedResult.data as Record<string, string>;
    next();
  };
};
