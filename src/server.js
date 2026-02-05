import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { Server as SocketServer } from 'socket.io';
import { v4 as uuid } from 'uuid';
import { config } from './config.js';
import { getProject, saveProject } from './storage.js';
import { importMediaFromUrl, validateMimeType } from './media.js';

await fs.mkdir(config.uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, config.uploadDir),
  filename: (_, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: config.maxUploadBytes },
  fileFilter: (_, file, cb) => {
    if (!validateMimeType(file.mimetype)) {
      cb(new Error('Unsupported file type'));
      return;
    }
    cb(null, true);
  }
});

export const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(process.cwd(), 'public')));
app.use('/uploads', express.static(config.uploadDir, {
  maxAge: '2h',
  etag: true,
  index: false
}));

app.get('/api/health', (_, res) => {
  res.json({ ok: true, uptime: process.uptime() });
});

app.post('/api/upload', upload.array('files', 20), (req, res) => {
  const items = (req.files || []).map((file) => ({
    id: uuid(),
    name: file.originalname,
    src: `/uploads/${file.filename}`,
    type: file.mimetype,
    size: file.size,
    importedAt: new Date().toISOString()
  }));

  res.status(201).json({ items });
});

app.post('/api/import/url', async (req, res) => {
  try {
    const media = await importMediaFromUrl(req.body?.url);
    res.status(201).json({ item: media });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/pixabay/search', async (req, res) => {
  if (!config.pixabayApiKey) {
    return res.status(400).json({ error: 'PIXBAY_API_KEY is missing' });
  }

  const q = req.query.q;
  const type = req.query.type === 'images' ? 'images' : 'videos';
  if (!q) {
    return res.status(400).json({ error: 'q is required' });
  }

  const endpoint =
    type === 'videos'
      ? `https://pixabay.com/api/videos/?key=${config.pixabayApiKey}&q=${encodeURIComponent(q)}`
      : `https://pixabay.com/api/?key=${config.pixabayApiKey}&q=${encodeURIComponent(q)}&image_type=photo`;

  const response = await fetch(endpoint);
  if (!response.ok) {
    return res.status(502).json({ error: `Pixabay request failed (${response.status})` });
  }

  const data = await response.json();
  res.json({ type, data });
});

app.get('/api/projects/:id', async (req, res) => {
  const project = await getProject(req.params.id);
  res.json({ project });
});

app.put('/api/projects/:id', async (req, res) => {
  const project = await saveProject(req.params.id, req.body || {});
  res.json({ project });
});

app.use((err, _, res, __) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }
  return res.status(400).json({ error: err.message || 'Unexpected error' });
});

const server = http.createServer(app);
const io = new SocketServer(server, {
  cors: { origin: '*' }
});

io.on('connection', (socket) => {
  socket.on('project:join', (projectId) => {
    socket.join(projectId);
  });

  socket.on('timeline:update', async ({ projectId, timeline }) => {
    if (!projectId || !timeline) {
      return;
    }

    const updated = await saveProject(projectId, { timeline });
    io.to(projectId).emit('timeline:updated', {
      projectId,
      timeline: updated.timeline,
      updatedAt: updated.updatedAt
    });
  });
});

if (process.env.NODE_ENV !== 'test') {
  server.listen(config.port, () => {
    console.log(`Server listening on ${config.baseUrl}`);
  });
}

export { server, io };
