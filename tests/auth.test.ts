import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  hashPassword,
  isValidEmail,
  normalizeEmail,
  parseCookies,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from '../api/_lib/auth';

describe('API auth crypto & validation helpers', () => {
  const originalSecret = process.env.AUTH_SECRET;

  beforeEach(() => {
    process.env.AUTH_SECRET = '0123456789abcdef0123456789abcdef0123456789abcdef';
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.AUTH_SECRET;
    } else {
      process.env.AUTH_SECRET = originalSecret;
    }
  });

  it('normalizes and validates email addresses', () => {
    expect(normalizeEmail('  User@Example.COM ')).toBe('user@example.com');
    expect(isValidEmail('user@example.com')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });

  it('hashes and verifies passwords with unique random salts', () => {
    const hash1 = hashPassword('MySecurePass123!');
    const hash2 = hashPassword('MySecurePass123!');
    expect(hash1).not.toBe(hash2);
    expect(verifyPassword('MySecurePass123!', hash1)).toBe(true);
    expect(verifyPassword('WrongPassword!', hash1)).toBe(false);
    expect(verifyPassword('MySecurePass123!', 'malformed')).toBe(false);
  });

  it('signs and verifies HMAC session tokens and rejects tampering', () => {
    const token = signSessionToken('user-uuid-123', 'demo@more2day.app');
    const payload = verifySessionToken(token);
    expect(payload).not.toBeNull();
    expect(payload?.uid).toBe('user-uuid-123');
    expect(payload?.email).toBe('demo@more2day.app');

    // Tampered token must fail
    const [encoded, sig] = token.split('.');
    const tamperedSig = sig.slice(0, -1) + (sig.endsWith('a') ? 'b' : 'a');
    expect(verifySessionToken(`${encoded}.${tamperedSig}`)).toBeNull();
    expect(verifySessionToken('invalid')).toBeNull();
  });

  it('parses cookie headers safely', () => {
    const cookies = parseCookies('foo=bar; m2d_session=abc.123%3D; empty=');
    expect(cookies.foo).toBe('bar');
    expect(cookies.m2d_session).toBe('abc.123=');
    expect(cookies.empty).toBe('');
  });
});
