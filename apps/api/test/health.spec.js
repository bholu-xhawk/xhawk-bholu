import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';

let app;

describe('Health API', () => {
  beforeAll(async () => {
    const mod = await import('../src/server.js');
    app = mod.default || mod;
  });

  it('GET /healthz returns the API health response', async () => {
    const res = await request(app).get('/healthz').expect(200);

    expect(res.body).toEqual({ status: 'ok', version: '0.1.0' });
  });
});
