import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import http from 'node:http';

process.env.DATABASE_URL = 'file:./users.test.db';
process.env.JWT_SECRET = 'test-secret';
process.env.PRISMA_QUERY_LOG = 'true';

let app;
let prisma;
let queryEvents = [];
let token;


function countUserInserts() {
  return queryEvents.filter((event) => /INSERT INTO .*User/i.test(event.query)).length;
}

function countUserEmailSelects() {
  return queryEvents.filter((event) => /SELECT .*User/i.test(event.query) && /email/i.test(event.query)).length;
}

function cleanDatabase() {
  for (const file of ['./prisma/users.test.db', './prisma/users.test.db-shm', './prisma/users.test.db-wal']) {
    rmSync(file, { force: true });
  }
}

function requestRaw(server, path, headers = {}) {
  const { port } = server.address();

  return new Promise((resolve, reject) => {
    const req = http.request({ port, path, method: 'GET', headers }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve({ headers: res.headers, statusCode: res.statusCode, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
  });
}

describe('Users API', () => {
  beforeAll(async () => {
    cleanDatabase();
    execSync('npm run prisma:generate && npm run prisma:push', { stdio: 'inherit', env: process.env });
    vi.resetModules();
    const mod = await import('../src/server.js');
    app = mod.default || mod;
    const prismaMod = await import('../src/prisma.js');
    prisma = prismaMod.default || prismaMod;
    prisma.$on('query', (event) => {
      queryEvents.push(event);
    });

    // Create a user and token for auth
    await request(app).post('/api/auth/signup').send({ email: 'admin@example.com', password: 'password123' });
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: 'password123' });
    token = res.body.token;
  }, 60000);

  beforeEach(() => {
    queryEvents = [];
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    cleanDatabase();
  });

  it('GET /api/users requires auth', async () => {
    await request(app).get('/api/users').expect(401);
  });

  it('POST /api/users creates a user using a single write and no uniqueness read', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'user1@example.com', password: 'password123', name: 'User 1' })
      .expect(201);

    expect(res.body).toHaveProperty('id');
    expect(res.body).not.toHaveProperty('passwordHash');
    expect(countUserEmailSelects()).toBe(0);
    expect(countUserInserts()).toBe(1);
  });

  it('POST /api/users maps duplicate email conflicts to the existing 422 contract', async () => {
    await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'duplicate-user@example.com', password: 'password123' })
      .expect(201);

    queryEvents = [];

    const res = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'duplicate-user@example.com', password: 'password123' })
      .expect(422);

    expect(res.body).toEqual({ error: 'Email already in use' });
    expect(countUserEmailSelects()).toBe(0);
    expect(countUserInserts()).toBe(1);
  });

  it('GET /api/users leaves small responses uncompressed below the threshold', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${token}`)
      .set('Accept-Encoding', 'gzip')
      .expect(200);

    expect(res.headers['content-encoding']).toBeUndefined();
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('GET /api/users compresses large JSON responses without changing decoded fields or ordering', async () => {
    await prisma.user.createMany({
      data: Array.from({ length: 80 }, (_, index) => ({
        email: `bulk-${index.toString().padStart(2, '0')}@example.com`,
        name: `Bulk User ${index.toString().padStart(2, '0')}`,
        passwordHash: 'not-used-in-this-test',
      })),
    });

    const server = app.listen(0);
    try {
      const res = await requestRaw(server, '/api/users', {
        Authorization: `Bearer ${token}`,
        'Accept-Encoding': 'gzip',
      });
      expect(res.statusCode).toBe(200);
      expect(res.headers['content-encoding']).toBe('gzip');

      const users = JSON.parse(gunzipSync(res.body).toString('utf8'));
      expect(users.length).toBeGreaterThanOrEqual(80);
      expect(users.map((user) => user.id)).toEqual([...users].map((user) => user.id).sort((a, b) => a - b));
      expect(users[0]).toEqual(
        expect.objectContaining({
          id: expect.any(Number),
          email: expect.any(String),
          name: null,
          createdAt: expect.any(String),
          updatedAt: expect.any(String),
        })
      );
      expect(users[0]).not.toHaveProperty('passwordHash');
    } finally {
      await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    }
  });

  it('GET /api/users/:id for nonexistent id returns 404', async () => {
    await request(app)
      .get('/api/users/9999')
      .set('Authorization', `Bearer ${token}`)
      .expect(404);
  });

  it('PUT /api/users/:id validates payload and returns 422 on invalid email', async () => {
    const created = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'user2@example.com', password: 'password123' })
      .expect(201);
    const id = created.body.id;
    await request(app)
      .put(`/api/users/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'not-an-email' })
      .expect(422);
  });

  it('DELETE /api/users/:id returns 204 and subsequent GET returns 404', async () => {
    const created = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'user3@example.com', password: 'password123' })
      .expect(201);
    const id = created.body.id;
    await request(app)
      .delete(`/api/users/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);
    await request(app)
      .get(`/api/users/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(404);
  });
});
