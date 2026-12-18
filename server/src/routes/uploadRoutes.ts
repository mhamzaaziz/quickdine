import { Router } from 'express';
import * as uploadController from '../controllers/uploadController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { uploadSingleImage } from '../middleware/upload.js';

const router = Router();

router.post(
  '/image',
  authenticate,
  authorize('owner', 'admin'),
  uploadSingleImage,
  uploadController.uploadImage
);

export default router;
