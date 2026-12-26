import type { AppData } from '../types';

export type PlanInterval = 'monthly' | 'annual';

export type SubscriptionStatus =
  | 'free'
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'incomplete';

export interface UserBilling {
  isPro: boolean;
  status: SubscriptionStatus;
  planInterval: PlanInterval | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  hasStripeCustomer: boolean;
  trialEligible: boolean;
  stripeConfigured: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  isAdmin?: boolean;
  billing?: UserBilling;
}

export interface AdminMetricsSummary {
  totalUsers: number;
  newUsersLast7d: number;
  activatedUsers: number;
  activationRate: number;
  retained3PlusDays: number;
  retained5PlusDays: number;
  retention5dRate: number;
  activeLast7d: number;
  totalEntries: number;
  totalTrackedAmount: number;
}

export interface AdminDailyPoint {
  date: string;
  signups: number;
  activeLoggers: number;
}

export interface AdminUserRow {
  email: string;
  displayName: string;
  createdAt: string;
  updatedAt: string | null;
  distinctDaysLogged: number;
  totalEntries: number;
  totalTrackedAmount: number;
  dailyMinimum: number;
  workdaysPerWeek: number;
}

export interface AdminSourceRow {
  source: string;
  visitors: number;
  launched: number;
  onboardingDone: number;
  firstLogs: number;
  signups: number;
  proCheckouts: number;
  inAppVisitors: number;
}

export interface AdminFunnelMetrics {
  windowDays: number;
  landingViews: number;
  appLaunches: number;
  onboardingDone: number;
  firstLogs: number;
  signups: number;
  proModalOpens: number;
  proCheckouts: number;
  inAppVisitors: number;
  inAppCopiedLink: number;
  sources: AdminSourceRow[];
}

export interface AdminMetricsResponse {
  generatedAt: string;
  summary: AdminMetricsSummary;
  funnel?: AdminFunnelMetrics;
  dailySeries: AdminDailyPoint[];
  recentUsers: AdminUserRow[];
}

export interface AuthSessionResponse {
  user: AuthUser | null;
  data: Partial<AppData> | null;
  updatedAt: string | null;
}

export interface SyncFetchResponse {
  data: Partial<AppData> | null;
  updatedAt: string | null;
}

export interface SyncPushResponse {
  ok: boolean;
  updatedAt: string;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: 'include',
    cache: 'no-store',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const text = await response.text();
  let parsed: Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      // Non-JSON response (e.g., local Vite dev without serverless proxy)
    }
  }

  if (!response.ok) {
    const message =
      typeof parsed.error === 'string' && parsed.error
        ? parsed.error
        : `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  return parsed as unknown as T;
}

export function fetchSession(): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>('/api/auth/me', { method: 'GET' });
}

export function registerAccount(payload: {
  email: string;
  password: string;
  displayName?: string;
  initialData?: AppData;
}): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginAccount(payload: {
  email: string;
  password: string;
  localData?: AppData;
}): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutAccount(): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/auth/logout', {
    method: 'POST',
  });
}

export function fetchCloudState(): Promise<SyncFetchResponse> {
  return requestJson<SyncFetchResponse>('/api/sync', { method: 'GET' });
}

export function pushCloudState(data: AppData): Promise<SyncPushResponse> {
  return requestJson<SyncPushResponse>('/api/sync', {
    method: 'PUT',
    body: JSON.stringify({ data }),
  });
}

export function changeAccountPassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/auth/password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function revokeAllSessions(): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/auth/revoke-all', {
    method: 'POST',
  });
}

export function deleteAccount(payload: { password: string }): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>('/api/auth/account', {
    method: 'DELETE',
    body: JSON.stringify(payload),
  });
}

export function fetchAdminMetrics(): Promise<AdminMetricsResponse> {
  return requestJson<AdminMetricsResponse>('/api/admin/metrics', { method: 'GET' });
}

export function createCheckoutSession(plan: PlanInterval): Promise<{ url: string; sessionId: string }> {
  return requestJson<{ url: string; sessionId: string }>('/api/billing/checkout', {
    method: 'POST',
    body: JSON.stringify({ plan }),
  });
}

export function createBillingPortalSession(): Promise<{ url: string }> {
  return requestJson<{ url: string }>('/api/billing/portal', {
    method: 'POST',
  });
}

export function verifyCheckoutSession(sessionId: string): Promise<{ ok: boolean; billing: UserBilling }> {
  return requestJson<{ ok: boolean; billing: UserBilling }>('/api/billing/verify-session', {
    method: 'POST',
    body: JSON.stringify({ sessionId }),
  });
}
