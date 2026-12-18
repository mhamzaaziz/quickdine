import { v2 as cloudinary } from 'cloudinary';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { env, hasCloudinaryConfig } from './env.js';
import { AppError } from '../utils/AppError.js';

if (hasCloudinaryConfig()) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

export interface UploadedImageResult {
  url: string;
  publicId: string;
  storage: 'cloudinary' | 'local';
}

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

export async function uploadImageBuffer(
  buffer: Buffer,
  mimetype: string,
  folder = 'quickdine/restaurants'
): Promise<UploadedImageResult> {
  if (hasCloudinaryConfig()) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [{ width: 1600, height: 1000, crop: 'limit', quality: 'auto' }],
        },
        (error, result) => {
          if (error || !result) {
            return reject(
              new AppError(error?.message ?? 'Cloudinary upload failed', 502)
            );
          }
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            storage: 'cloudinary',
          });
        }
      );
      stream.end(buffer);
    });
  }

  if (process.env.VERCEL === '1') {
    throw new AppError(
      'Cloudinary credentials are not configured on this serverless deployment.',
      500
    );
  }

  const ext = MIME_TO_EXT[mimetype] ?? '.jpg';
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const uploadsDir = path.resolve(process.cwd(), 'uploads');
  await fs.mkdir(uploadsDir, { recursive: true });
  await fs.writeFile(path.join(uploadsDir, filename), buffer);

  return {
    url: `/uploads/${filename}`,
    publicId: `local/${filename}`,
    storage: 'local',
  };
}
