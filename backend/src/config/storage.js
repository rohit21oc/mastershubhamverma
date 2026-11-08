import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { env, r2Enabled } from './env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const uploadsDir = path.resolve(__dirname, '../../uploads');

let s3;
function client() {
  if (!s3) {
    s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${env.r2.accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId: env.r2.accessKeyId, secretAccessKey: env.r2.secretAccessKey },
    });
  }
  return s3;
}

export const FOLDERS = {
  branding: 'branding',
  'shattered-glass-art': 'products/shattered-glass-art',
  'handlooms-handicrafts': 'products/handlooms-handicrafts',
  interiors: 'projects/interiors',
  gallery: 'gallery',
  services: 'services',
};

const EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};
export const ALLOWED_MIME = Object.keys(EXT);

export async function saveFile({ buffer, mimeType, folder = 'gallery' }) {
  const prefix = FOLDERS[folder] || 'gallery';
  const key = `${prefix}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${EXT[mimeType]}`;
  if (r2Enabled) {
    await client().send(
      new PutObjectCommand({ Bucket: env.r2.bucket, Key: key, Body: buffer, ContentType: mimeType, CacheControl: 'public, max-age=31536000, immutable' })
    );
    return { key, url: `${env.r2.publicUrl.replace(/\/$/, '')}/${key}` };
  }
  const full = path.join(uploadsDir, key);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, buffer);
  return { key, url: `${env.publicApiUrl}/uploads/${key}` };
}

export async function deleteFile(key) {
  try {
    if (r2Enabled) await client().send(new DeleteObjectCommand({ Bucket: env.r2.bucket, Key: key }));
    else await fs.unlink(path.join(uploadsDir, key));
  } catch {
    /* already gone */
  }
}
