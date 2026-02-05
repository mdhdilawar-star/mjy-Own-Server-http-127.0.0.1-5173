import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/server.js';

test('GET /api/health returns ok', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
});

test('GET /api/projects/:id creates default project', async () => {
  const res = await request(app).get('/api/projects/test-project');
  assert.equal(res.status, 200);
  assert.equal(res.body.project.id, 'test-project');
});
