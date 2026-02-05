import path from 'node:path';

const rootDir = process.cwd();

export const config = {
  port: Number(process.env.PORT || 5173),
  baseUrl: process.env.BASE_URL || 'http://localhost:5173',
  pixabayApiKey: process.env.PIXABAY_API_KEY || '',
  maxUploadBytes: Number(process.env.MAX_UPLOAD_MB || 500) * 1024 * 1024,
  uploadDir: path.join(rootDir, 'public', 'uploads'),
  dbFile: path.join(rootDir, 'data', 'projects.json')
};
