import request from 'supertest';
import { describe, expect, it } from 'vitest';
import apiPackage from '../package.json';

describe('Health API', () => {
  it('GET /healthz returns versioned health status', async () => {
    const mod = await import('../src/server.js');
    const app = mod.default || mod;

    const res = await request(app)
      .get('/healthz')
      .expect(200)
      .expect('Content-Type', /json/);

    expect(res.body).toEqual({ status: 'ok', version: apiPackage.version });
  });
});
