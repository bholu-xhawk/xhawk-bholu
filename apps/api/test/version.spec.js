import { createRequire } from 'node:module';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const { version } = require('../package.json');

const mod = await import('../src/server.js');
const app = mod.default || mod;

describe('Version metadata', () => {
  it('GET /version returns the API package version without authentication', async () => {
    const res = await request(app)
      .get('/version')
      .expect(200)
      .expect('Content-Type', /application\/json/);

    expect(res.body).toEqual({ version });
    expect(Object.keys(res.body)).toEqual(['version']);
  });
});
