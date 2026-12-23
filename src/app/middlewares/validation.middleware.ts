import { NextFunction, Request, Response } from "express";
import { ZodTypeAny } from "zod";

export const validateParams = (schema: ZodTypeAny) => {
  return (req: Request, res: Response, next: NextFunction) => {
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
