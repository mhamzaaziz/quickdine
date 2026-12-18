import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodTypeAny } from 'zod';
import { AppError } from '../utils/AppError.js';

function formatZodError(err: ZodError): Record<string, string[]> {
  const issues: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path.join('.') || 'body';
    if (!issues[key]) {
      issues[key] = [];
    }
    issues[key].push(issue.message);
  }
  return issues;
}

export function validateBody<T extends ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(
        new AppError(
          result.error.issues[0]?.message ?? 'Invalid request payload',
          400,
          'VALIDATION_ERROR',
          formatZodError(result.error)
        )
      );
      return;
    }
    req.body = result.data;
    next();
  };
}

export function validateQuery<T extends ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      next(
        new AppError(
          result.error.issues[0]?.message ?? 'Invalid query parameters',
          400,
          'VALIDATION_ERROR',
          formatZodError(result.error)
        )
      );
      return;
    }
    req.query = result.data as Request['query'];
    next();
  };
}
