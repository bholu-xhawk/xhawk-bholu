const { execSync } = require('node:child_process');
const request = require('supertest');
const { version } = require('../package.json');

process.env.DATABASE_URL = 'file:./version.test.db';
process.env.JWT_SECRET = 'test-secret';

let app;

describe('version endpoint', () => {
  beforeAll(async () => {
    execSync('npm run prisma:generate', { stdio: 'inherit', env: process.env });
    app = require('./server');
  }, 60000);

  it('returns the API package version as public JSON', async () => {
    const response = await request(app).get('/version').expect(200);

    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({ version });
  });

  it('does not handle non-GET requests to /version', async () => {
    const response = await request(app).post('/version').expect(404);

    expect(response.body).toEqual({});
  });
});
