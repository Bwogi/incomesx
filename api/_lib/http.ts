import type { VercelRequest, VercelResponse } from '@vercel/node';

export function sendJson(res: VercelResponse, status: number, payload: unknown): void {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.status(status).json(payload);
}

export function parseJsonBody<T = Record<string, unknown>>(req: VercelRequest): T | null {
  const raw = req.body;
  if (raw === undefined || raw === null) return null;
  if (typeof raw === 'string') {
    if (raw.length > 512_000) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }
  if (typeof raw === 'object') {
    return raw as T;
  }
  return null;
}

export function isPlainAppData(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  if (!record.settings || typeof record.settings !== 'object' || Array.isArray(record.settings)) {
    return false;
  }
  if (!record.days || typeof record.days !== 'object' || Array.isArray(record.days)) {
    return false;
  }
  return true;
}

export function hasLoggedEntries(data: unknown): boolean {
  if (!isPlainAppData(data)) return false;
  const days = data.days as Record<string, { entries?: unknown[] }>;
  return Object.values(days).some(
    (day) => Array.isArray(day?.entries) && day.entries.length > 0
  );
}
