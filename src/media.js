import fs from 'node:fs/promises';
import path from 'node:path';
import { extension as mimeExtension, lookup as mimeLookup } from 'mime-types';
import { v4 as uuid } from 'uuid';
import { config } from './config.js';

const allowedPrefixes = ['video/', 'audio/', 'image/'];

export function validateMimeType(mimeType) {
  return allowedPrefixes.some((prefix) => mimeType?.startsWith(prefix));
}

export function isSafeRemoteUrl(url) {
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

export async function importMediaFromUrl(mediaUrl) {
  if (!isSafeRemoteUrl(mediaUrl)) {
    throw new Error('Invalid media URL');
  }

  const res = await fetch(mediaUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch remote media: ${res.status}`);
  }

  const contentType = res.headers.get('content-type') || mimeLookup(mediaUrl) || '';
  if (!validateMimeType(contentType)) {
    throw new Error('Remote URL is not a supported media type');
  }

  const ext = mimeExtension(contentType.split(';')[0].trim()) || path.extname(new URL(mediaUrl).pathname).replace('.', '') || 'bin';
  const filename = `${uuid()}.${ext}`;
  await fs.mkdir(config.uploadDir, { recursive: true });
  const diskPath = path.join(config.uploadDir, filename);
  const buffer = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(diskPath, buffer);

  return {
    id: uuid(),
    name: path.basename(new URL(mediaUrl).pathname) || filename,
    src: `/uploads/${filename}`,
    type: contentType,
    size: buffer.byteLength,
    importedAt: new Date().toISOString()
  };
}
