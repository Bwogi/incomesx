import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppData } from '../types';
import {
  ApiError,
  changeAccountPassword,
  deleteAccount,
  fetchCloudState,
  fetchSession,
  loginAccount,
  logoutAccount,
  pushCloudState,
  registerAccount,
  revokeAllSessions,
  type AuthUser,
} from '../lib/api';
import { normalizeAppData } from '../lib/storage';

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'offline' | 'error';

interface UseAuthSyncOptions {
  data: AppData;
  onHydrateCloudData: (cloudData: AppData) => void;
  onAutoRestoreSession?: () => void;
  onSignedOutClearLocal: () => void;
  onNotify: (message: string) => void;
}

export function useAuthSync({
  data,
  onHydrateCloudData,
  onAutoRestoreSession,
  onSignedOutClearLocal,
  onNotify,
}: UseAuthSyncOptions) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const dataRef = useRef<AppData>(data);
  dataRef.current = data;

  const userRef = useRef<AuthUser | null>(user);
  userRef.current = user;

  // Prevents pushing immediately after hydrating from cloud
  const skipNextPushRef = useRef(false);
  const hasPendingPushRef = useRef(false);
  const pushTimerRef = useRef<number | null>(null);
  const lastPullTsRef = useRef<number>(0);
  const hydratedOnceRef = useRef(false);

  const performPush = useCallback(async (payload: AppData) => {
    if (!userRef.current) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      hasPendingPushRef.current = true;
      setSyncStatus('offline');
      return;
    }

    setSyncStatus('syncing');
    try {
      const res = await pushCloudState(payload);
      hasPendingPushRef.current = false;
      setLastSyncedAt(res.updatedAt);
      setSyncStatus('synced');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
        setSyncStatus('local');
        onNotify('Session expired. Sign in again to resume cloud sync.');
        return;
      }
      hasPendingPushRef.current = true;
      setSyncStatus(
        typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error'
      );
    }
  }, [onNotify]);

  // Silent session check on initial load (Guest mode works immediately without blocking)
  useEffect(() => {
    let cancelled = false;

    async function checkSession() {
      try {
        const res = await fetchSession();
        if (cancelled) return;

        if (res.user) {
          setUser(res.user);
          if (res.data) {
            skipNextPushRef.current = true;
            const normalized = normalizeAppData(res.data);
            if (!normalized.settings.userName && res.user.displayName) {
              normalized.settings = {
                ...normalized.settings,
                userName: res.user.displayName,
              };
            }
            onHydrateCloudData(normalized);
            setLastSyncedAt(res.updatedAt);
            setSyncStatus('synced');
            hydratedOnceRef.current = true;
          } else {
            hydratedOnceRef.current = true;
            // Account exists with no saved state yet: upload current local data
            void performPush(dataRef.current);
          }
          onAutoRestoreSession?.();
        } else {
          setUser(null);
          setSyncStatus('local');
        }
      } catch {
        if (!cancelled) {
          setSyncStatus('local');
        }
      } finally {
        if (!cancelled) {
          setAuthChecked(true);
        }
      }
    }

    void checkSession();
    return () => {
      cancelled = true;
    };
  }, [onHydrateCloudData, onAutoRestoreSession, performPush]);

  // Debounced auto-push whenever local data changes while signed in
  useEffect(() => {
    if (!user) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }
    if (!hydratedOnceRef.current) return;

    hasPendingPushRef.current = true;
    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);

    pushTimerRef.current = window.setTimeout(() => {
      void performPush(dataRef.current);
    }, 650);

    return () => {
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    };
  }, [data, user, performPush]);

  // Flush pending sync on reconnect & pull fresh cloud data on tab refocus
  useEffect(() => {
    function handleOnline() {
      if (userRef.current && hasPendingPushRef.current) {
        void performPush(dataRef.current);
      }
    }

    function handleOffline() {
      if (userRef.current) {
        setSyncStatus('offline');
      }
    }

    async function handleVisibilityOrFocus() {
      if (!userRef.current) return;
      if (document.visibilityState === 'hidden') return;
      if (hasPendingPushRef.current) {
        void performPush(dataRef.current);
        return;
      }
      const now = Date.now();
      if (now - lastPullTsRef.current < 15_000) return;
      lastPullTsRef.current = now;

      try {
        const res = await fetchCloudState();
        if (res.data && res.updatedAt && res.updatedAt !== lastSyncedAt) {
          skipNextPushRef.current = true;
          onHydrateCloudData(normalizeAppData(res.data));
          setLastSyncedAt(res.updatedAt);
          setSyncStatus('synced');
        }
      } catch {
        // Ignore transient background refresh failures
      }
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [lastSyncedAt, onHydrateCloudData, performPush]);

  const register = useCallback(
    async (
      email: string,
      password: string,
      displayName?: string,
      preferredDailyMinimum?: number
    ): Promise<AuthUser> => {
      const cleanName = displayName?.trim() ?? '';
      const hasLocalEntries = Object.values(dataRef.current.days).some(
        (d) => d.entries.length > 0
      );
      const nextDaily =
        !hasLocalEntries &&
        typeof preferredDailyMinimum === 'number' &&
        preferredDailyMinimum > 0
          ? preferredDailyMinimum
          : dataRef.current.settings.dailyMinimum;

      const initialData: AppData = {
        ...dataRef.current,
        settings: {
          ...dataRef.current.settings,
          dailyMinimum: nextDaily,
          userName: cleanName || dataRef.current.settings.userName || '',
        },
      };

      const res = await registerAccount({
        email,
        password,
        displayName: cleanName || initialData.settings.userName || '',
        initialData,
      });

      if (!res.user) {
        throw new Error('Could not complete sign up.');
      }

      hydratedOnceRef.current = true;
      setUser(res.user);
      skipNextPushRef.current = true;
      onHydrateCloudData(res.data ? normalizeAppData(res.data) : initialData);
      setLastSyncedAt(res.updatedAt ?? new Date().toISOString());
      setSyncStatus('synced');
      onNotify('Account created · Cloud sync enabled');
      return res.user;
    },
    [onHydrateCloudData, onNotify]
  );

  const login = useCallback(
    async (email: string, password: string): Promise<{ user: AuthUser; hasCloudData: boolean }> => {
      const res = await loginAccount({
        email,
        password,
        localData: dataRef.current,
      });

      if (!res.user) {
        throw new Error('Could not complete sign in.');
      }

      hydratedOnceRef.current = true;
      setUser(res.user);

      let hasCloudData = false;
      if (res.data) {
        skipNextPushRef.current = true;
        const normalized = normalizeAppData(res.data);
        if (!normalized.settings.userName && res.user.displayName) {
          normalized.settings = {
            ...normalized.settings,
            userName: res.user.displayName,
          };
        }
        onHydrateCloudData(normalized);
        hasCloudData =
          Boolean(normalized.settings.onboardingCompleted) ||
          Object.values(normalized.days).some((d) => d.entries.length > 0);
      }

      setLastSyncedAt(res.updatedAt ?? new Date().toISOString());
      setSyncStatus('synced');
      onNotify('Signed in · Synced with cloud');
      return { user: res.user, hasCloudData };
    },
    [onHydrateCloudData, onNotify]
  );

  const logout = useCallback(async () => {
    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    // Flush any pending unsaved changes to Postgres before signing out
    if (userRef.current && hasPendingPushRef.current) {
      try {
        await pushCloudState(dataRef.current);
      } catch {
        // Proceed with sign-out even if offline
      }
    }
    hasPendingPushRef.current = false;
    try {
      await logoutAccount();
    } catch {
      // Clear local auth state even if offline
    }
    hydratedOnceRef.current = false;
    setUser(null);
    setSyncStatus('local');
    setLastSyncedAt(null);
    onSignedOutClearLocal();
    onNotify('Signed out · Your data is safely saved in the cloud');
  }, [onNotify, onSignedOutClearLocal]);

  const syncNow = useCallback(async () => {
    if (!userRef.current) return;
    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    await performPush(dataRef.current);
    onNotify('Synced with cloud');
  }, [performPush, onNotify]);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      await changeAccountPassword({ currentPassword, newPassword });
      onNotify('Password updated · Other devices signed out');
    },
    [onNotify]
  );

  const signOutAllDevices = useCallback(async () => {
    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    if (userRef.current && hasPendingPushRef.current) {
      try {
        await pushCloudState(dataRef.current);
      } catch {
        // Proceed with global sign-out even if push fails
      }
    }
    hasPendingPushRef.current = false;
    await revokeAllSessions();
    hydratedOnceRef.current = false;
    setUser(null);
    setSyncStatus('local');
    setLastSyncedAt(null);
    onSignedOutClearLocal();
    onNotify('Signed out on all devices');
  }, [onNotify, onSignedOutClearLocal]);

  const deleteMyAccount = useCallback(
    async (password: string) => {
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
      hasPendingPushRef.current = false;
      await deleteAccount({ password });
      hydratedOnceRef.current = false;
      setUser(null);
      setSyncStatus('local');
      setLastSyncedAt(null);
      onSignedOutClearLocal();
      onNotify('Account permanently deleted');
    },
    [onNotify, onSignedOutClearLocal]
  );

  return {
    user,
    authChecked,
    syncStatus,
    lastSyncedAt,
    register,
    login,
    logout,
    syncNow,
    changePassword,
    signOutAllDevices,
    deleteMyAccount,
  };
}
