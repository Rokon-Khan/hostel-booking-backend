import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";

export const validateRequest = (zodSchema: ZodType) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (req.body && typeof req.body.data === "string") {
        req.body = JSON.parse(req.body.data);
      }
    } catch {
      next(new Error("Invalid JSON in 'data' field."));
      return;
    }

    const parsedResult = zodSchema.safeParse(req.body ?? {});

    if (!parsedResult.success) {
      next(parsedResult.error);
      return;
    }

    req.body = parsedResult.data;
    next();
  };
};

export const validateQuery = (zodSchema: ZodType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsedResult = zodSchema.safeParse(req.query ?? {});

    if (!parsedResult.success) {
      next(parsedResult.error);
      return;
    }

    // Express 5 exposes req.query as a getter; store validated query on res.locals
    res.locals.validatedQuery = parsedResult.data;
    next();
  };
};
