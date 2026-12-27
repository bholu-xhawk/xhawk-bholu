import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';

process.env.DATABASE_URL = 'file:./stats.test.db';
process.env.JWT_SECRET = 'test-secret';

const databasePath = resolve('prisma/stats.test.db');

let app;
let token;
let firstUserId;
let secondUserId;
let baseline;

async function routesSnapshot() {
  const res = await request(app).get('/stats').expect(200);
  expect(res.body).toEqual({ routes: expect.any(Object) });
  expect(res.body.routes).not.toHaveProperty('GET /stats');
  return res.body.routes;
}

function count(routes, key) {
  return routes[key] || 0;
}

function delta(routes, key) {
  return count(routes, key) - count(baseline, key);
}

describe('Request stats API', () => {
  beforeAll(async () => {
    rmSync(databasePath, { force: true });
    execSync('npm run prisma:generate && npm run prisma:push', { stdio: 'inherit', env: process.env });
    const mod = await import('../src/server.js');
    app = mod.default || mod;
    baseline = await routesSnapshot();
  }, 60000);

  afterAll(() => {
    rmSync(databasePath, { force: true });
  });

  it('starts from a stable snapshot and excludes repeated GET /stats reads', async () => {
    const first = await routesSnapshot();
    const second = await routesSnapshot();

    expect(second).toEqual(first);
    expect(second).not.toHaveProperty('GET /stats');
  });

  it('counts declared routes by canonical key regardless of response outcome', async () => {
    await request(app).get('/api/health').expect(200, { status: 'ok' });
    await request(app).get('/api/health').expect(200, { status: 'ok' });

    await request(app)
      .post('/api/auth/signup')
      .send({ email: 'stats-admin@example.com', password: 'password123', name: 'Stats Admin' })
      .expect(201);
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'stats-admin@example.com', password: 'password123' })
      .expect(200);
    token = login.body.token;

    await request(app)
      .post('/api/auth/login')
      .send({ email: 'stats-admin@example.com', password: 'wrong' })
      .expect(400);

    const routes = await routesSnapshot();
    expect(delta(routes, 'GET /api/health')).toBe(2);
    expect(delta(routes, 'POST /api/auth/signup')).toBe(1);
    expect(delta(routes, 'POST /api/auth/login')).toBe(2);
  });

  it('counts protected user routes before auth without weakening auth', async () => {
    await request(app).get('/api/users').expect(401);

    const first = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'stats-user-1@example.com', password: 'password123', name: 'Stats User 1' })
      .expect(201);
    firstUserId = first.body.id;

    const second = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'stats-user-2@example.com', password: 'password123', name: 'Stats User 2' })
      .expect(201);
    secondUserId = second.body.id;

    await request(app).get('/api/users').set('Authorization', `Bearer ${token}`).expect(200);

    const routes = await routesSnapshot();
    expect(delta(routes, 'GET /api/users')).toBe(2);
    expect(delta(routes, 'POST /api/users')).toBe(2);
  });

  it('aggregates parameterized user routes and keeps HTTP methods distinct', async () => {
    await request(app).get(`/api/users/${firstUserId}`).set('Authorization', `Bearer ${token}`).expect(200);
    await request(app).get(`/api/users/${secondUserId}`).set('Authorization', `Bearer ${token}`).expect(200);
    await request(app).get('/api/users/999999').set('Authorization', `Bearer ${token}`).expect(404);

    await request(app)
      .put(`/api/users/${firstUserId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Stats User Updated' })
      .expect(200);
    await request(app).delete(`/api/users/${secondUserId}`).set('Authorization', `Bearer ${token}`).expect(204);

    const routes = await routesSnapshot();
    expect(delta(routes, 'GET /api/users/:id')).toBe(3);
    expect(delta(routes, 'PUT /api/users/:id')).toBe(1);
    expect(delta(routes, 'DELETE /api/users/:id')).toBe(1);
    expect(routes).not.toHaveProperty(`GET /api/users/${firstUserId}`);
    expect(routes).not.toHaveProperty(`GET /api/users/${secondUserId}`);
  });

  it('bounds unknown traffic by method while preserving existing 404 responses', async () => {
    await request(app).get('/api/missing-one').expect(404, { error: 'Not found' });
    await request(app).get('/api/missing-two/deeper').expect(404, { error: 'Not found' });
    await request(app).post('/stats').expect(404);
    await request(app).get('/outside-the-api').expect(404);

    const routes = await routesSnapshot();
    expect(delta(routes, 'GET <unmatched>')).toBe(3);
    expect(delta(routes, 'POST <unmatched>')).toBe(1);
    expect(routes).not.toHaveProperty('GET /api/missing-one');
    expect(routes).not.toHaveProperty('GET /api/missing-two/deeper');
    expect(routes).not.toHaveProperty('POST /stats');
  });
});
