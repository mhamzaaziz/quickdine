import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Image size exceeds the 5 MB limit.'
        : `File upload error: ${err.message}`;
    res.status(400).json({
      success: false,
      message,
      code: err.code,
    });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const firstMessage = Object.values(err.errors)[0]?.message ?? 'Validation failed';
    res.status(400).json({
      success: false,
      message: firstMessage,
      code: 'MONGOOSE_VALIDATION_ERROR',
    });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({
      success: false,
      message: `Invalid ${err.path}: ${String(err.value)}`,
      code: 'INVALID_ID',
    });
    return;
  }

  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    res.status(409).json({
      success: false,
      message: 'A record with that unique value already exists.',
      code: 'DUPLICATE_KEY',
    });
    return;
  }

  const error = err instanceof Error ? err : new Error('Internal server error');
  if (!env.isProduction) {
    console.error('[errorHandler]', error);
  }

  res.status(500).json({
    success: false,
    message: env.isProduction ? 'Internal server error' : error.message,
    code: 'INTERNAL_ERROR',
  });
}
