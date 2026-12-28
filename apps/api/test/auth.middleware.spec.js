import { createRequire } from 'node:module';
import { afterEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const auth = require('../src/middleware/auth');
const jwt = require('jsonwebtoken');

const hadOriginalJwtSecret = Object.prototype.hasOwnProperty.call(process.env, 'JWT_SECRET');
const originalJwtSecret = process.env.JWT_SECRET;

function makeReq(authorization) {
  const headers = {};
  if (authorization !== undefined) {
    headers.authorization = authorization;
  }
  return { headers };
}

function makeRes() {
  const res = {
    status: vi.fn(),
    json: vi.fn(),
  };
  res.status.mockReturnValue(res);
  return res;
}

function makeNext() {
  return vi.fn();
}

function restoreJwtSecret() {
  if (hadOriginalJwtSecret) {
    process.env.JWT_SECRET = originalJwtSecret;
  } else {
    delete process.env.JWT_SECRET;
  }
}

afterEach(() => {
  vi.restoreAllMocks();
  restoreJwtSecret();
});

describe('auth middleware', () => {
  it.each([
    ['missing authorization header', undefined],
    ['non-Bearer authorization header', 'Basic token-value'],
  ])('rejects a %s', (_name, authorization) => {
    const req = makeReq(authorization);
    const res = makeRes();
    const next = makeNext();
    const verify = vi.spyOn(jwt, 'verify');

    auth(req, res, next);

    expect(res.status).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledTimes(1);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Missing or invalid Authorization header. Expected: Authorization: Bearer <token>',
    });
    expect(verify).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
    expect(req).not.toHaveProperty('user');
  });

  it.each([
    ['invalid token', 'Bearer invalid-token', 'invalid-token'],
    ['empty bearer token', 'Bearer ', ''],
  ])('rejects an %s when JWT verification fails', (_name, authorization, expectedToken) => {
    process.env.JWT_SECRET = 'test-secret';
    const req = makeReq(authorization);
    const res = makeRes();
    const next = makeNext();
    const verify = vi.spyOn(jwt, 'verify').mockImplementation(() => {
      throw new Error('verification failed');
    });

    auth(req, res, next);

    expect(verify).toHaveBeenCalledTimes(1);
    expect(verify).toHaveBeenCalledWith(expectedToken, 'test-secret');
    expect(res.status).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledTimes(1);
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid or expired token' });
    expect(next).not.toHaveBeenCalled();
    expect(req).not.toHaveProperty('user');
  });

  it('extracts the bearer token, verifies with JWT_SECRET, assigns the payload, and continues', () => {
    process.env.JWT_SECRET = 'explicit-secret';
    const payload = { id: 123, email: 'user@example.com' };
    const req = makeReq('Bearer signed.jwt.value');
    const res = makeRes();
    const next = makeNext();
    const verify = vi.spyOn(jwt, 'verify').mockReturnValue(payload);

    auth(req, res, next);

    expect(verify).toHaveBeenCalledTimes(1);
    expect(verify).toHaveBeenCalledWith('signed.jwt.value', 'explicit-secret');
    expect(req.user).toBe(payload);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });

  it('uses the development secret fallback when JWT_SECRET is unset', () => {
    delete process.env.JWT_SECRET;
    const payload = { id: 456, email: 'dev@example.com' };
    const req = makeReq('Bearer dev-token');
    const res = makeRes();
    const next = makeNext();
    const verify = vi.spyOn(jwt, 'verify').mockReturnValue(payload);

    auth(req, res, next);

    expect(verify).toHaveBeenCalledTimes(1);
    expect(verify).toHaveBeenCalledWith('dev-token', 'dev-secret');
    expect(req.user).toBe(payload);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });
});
