import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { config } from './config.js';

const defaultProject = (id) => ({
  id,
  name: 'Untitled Project',
  updatedAt: new Date().toISOString(),
  timeline: {
    fps: 30,
    duration: 0,
    tracks: {
      video: [],
      audio: [],
      overlay: []
    }
  },
  media: []
});

async function ensureDb() {
  if (!existsSync(config.dbFile)) {
    await fs.mkdir(path.dirname(config.dbFile), { recursive: true });
    await fs.writeFile(config.dbFile, JSON.stringify({ projects: {} }, null, 2));
  }
}

export async function readDb() {
  await ensureDb();
  const raw = await fs.readFile(config.dbFile, 'utf-8');
  return JSON.parse(raw);
}

export async function writeDb(db) {
  await fs.writeFile(config.dbFile, JSON.stringify(db, null, 2));
}

export async function getProject(projectId) {
  const db = await readDb();
  if (!db.projects[projectId]) {
    db.projects[projectId] = defaultProject(projectId);
    await writeDb(db);
  }
  return db.projects[projectId];
}

export async function saveProject(projectId, patch) {
  const db = await readDb();
  const existing = db.projects[projectId] || defaultProject(projectId);
  const merged = {
    ...existing,
    ...patch,
    id: projectId,
    updatedAt: new Date().toISOString()
  };
  db.projects[projectId] = merged;
  await writeDb(db);
  return merged;
}

export function createProjectId() {
  return randomUUID();
}
