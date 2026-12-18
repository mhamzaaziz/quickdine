import type { Request, Response } from 'express';
import { uploadImageBuffer } from '../config/cloudinary.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';

export const uploadImage = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new AppError('Please attach an image file under the "image" field.', 400, 'NO_FILE');
  }

  const uploaded = await uploadImageBuffer(req.file.buffer, req.file.mimetype);
  res.status(201).json({
    success: true,
    data: uploaded,
  });
});
