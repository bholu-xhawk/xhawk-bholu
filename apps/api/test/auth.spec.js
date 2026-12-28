import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';

process.env.DATABASE_URL = 'file:./auth.test.db';
process.env.JWT_SECRET = 'test-secret';
process.env.PRISMA_QUERY_LOG = 'true';

let app;
let prisma;
let queryEvents = [];


function countUserInserts() {
  return queryEvents.filter((event) => /INSERT INTO .*User/i.test(event.query)).length;
}

function countUserEmailSelects() {
  return queryEvents.filter((event) => /SELECT .*User/i.test(event.query) && /email/i.test(event.query)).length;
}

function cleanDatabase() {
  for (const file of ['./prisma/auth.test.db', './prisma/auth.test.db-shm', './prisma/auth.test.db-wal']) {
    rmSync(file, { force: true });
  }
}

describe('Auth API', () => {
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
  }, 60000);

  beforeEach(() => {
    queryEvents = [];
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    cleanDatabase();
  });

  it('signup succeeds with valid email/password using a single write and no uniqueness read', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ email: 'a@example.com', password: 'password123', name: 'A' })
      .expect(201);

    expect(res.body).toHaveProperty('id');
    expect(res.body).not.toHaveProperty('passwordHash');
    expect(countUserEmailSelects()).toBe(0);
    expect(countUserInserts()).toBe(1);
  });

  it('signup with duplicate email returns the existing 422 contract', async () => {
    await request(app)
      .post('/api/auth/signup')
      .send({ email: 'dup@example.com', password: 'password123' })
      .expect(201);

    queryEvents = [];

    const res = await request(app)
      .post('/api/auth/signup')
      .send({ email: 'dup@example.com', password: 'password123' })
      .expect(422);

    expect(res.body).toEqual({ error: 'Email already in use' });
    expect(countUserEmailSelects()).toBe(0);
    expect(countUserInserts()).toBe(1);
  });

  it('login with wrong credentials returns 400', async () => {
    await request(app)
      .post('/api/auth/signup')
      .send({ email: 'b@example.com', password: 'password123' })
      .expect(201);
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'b@example.com', password: 'wrong' })
      .expect(400);
  });

  it('login with correct credentials returns 200 and a token', async () => {
    await request(app)
      .post('/api/auth/signup')
      .send({ email: 'c@example.com', password: 'password123' })
      .expect(201);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'c@example.com', password: 'password123' })
      .expect(200);
    expect(res.body).toHaveProperty('token');
  });
});
