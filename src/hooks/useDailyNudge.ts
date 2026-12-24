import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AppData, DaySummary, WeekSummary } from '../types';
import {
  evaluateDailyNudge,
  formatTime12h,
  normalizeDailyNudge,
  type DailyNudgePayload,
} from '../lib/nudges';

export type BrowserNotificationPermission = NotificationPermission | 'unsupported';

const LAST_NOTIFIED_STORAGE_KEY = 'more2day:nudge-notified-date';

function readPermission(): BrowserNotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

async function dispatchBrowserNotification(title: string, body: string, tag: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const options: NotificationOptions = {
    body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag,
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return true;
      }
    }
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

interface UseDailyNudgeOptions {
  data: AppData;
  todaySummary: DaySummary;
  weekSummary: WeekSummary;
  workdayStreak: number;
}

export function useDailyNudge({
  data,
  todaySummary,
  weekSummary,
  workdayStreak,
}: UseDailyNudgeOptions) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [permission, setPermission] = useState<BrowserNotificationPermission>(() => readPermission());

  const nudgeConfig = useMemo(
    () => normalizeDailyNudge(data.settings.dailyNudge),
    [data.settings.dailyNudge]
  );

  // Tick every 30s and whenever the tab/PWA wakes up so evening nudges trigger promptly
  useEffect(() => {
    const tick = () => {
      setNow(new Date());
      setPermission(readPermission());
    };
    const interval = window.setInterval(tick, 30_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const activeNudge: DailyNudgePayload | null = useMemo(
    () =>
      evaluateDailyNudge({
        now,
        nudgeSettings: nudgeConfig,
        todaySummary,
        weekSummary,
        workdayStreak,
        currency: data.settings.currencySymbol || '$',
        dismissedNudgeDate: data.dismissedNudgeDate,
      }),
    [
      now,
      nudgeConfig,
      todaySummary,
      weekSummary,
      workdayStreak,
      data.settings.currencySymbol,
      data.dismissedNudgeDate,
    ]
  );

  // Fire a real OS/browser notification once per day when the nudge becomes active
  useEffect(() => {
    if (!activeNudge || permission !== 'granted') return;
    try {
      const lastDate = localStorage.getItem(LAST_NOTIFIED_STORAGE_KEY);
      if (lastDate === activeNudge.dateKey) return;
      localStorage.setItem(LAST_NOTIFIED_STORAGE_KEY, activeNudge.dateKey);
    } catch {
      // Proceed even if storage is unavailable
    }
    void dispatchBrowserNotification(
      activeNudge.title,
      activeNudge.body,
      `daily-nudge-${activeNudge.dateKey}`
    );
  }, [activeNudge, permission]);

  const requestNotificationPermission = useCallback(async (): Promise<BrowserNotificationPermission> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return 'unsupported';
    }
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        await dispatchBrowserNotification(
          'Daily Catch-Up Nudges enabled',
          `We’ll nudge you at ${formatTime12h(nudgeConfig.time)} whenever you still have a balance left for the day.`,
          'daily-nudge-confirm'
        );
      }
      return result;
    } catch {
      const current = readPermission();
      setPermission(current);
      return current;
    }
  }, [nudgeConfig.time]);

  const sendTestNudge = useCallback(async (): Promise<boolean> => {
    const preview = evaluateDailyNudge({
      now: new Date(),
      nudgeSettings: { ...nudgeConfig, enabled: true },
      todaySummary,
      weekSummary,
      workdayStreak,
      currency: data.settings.currencySymbol || '$',
      ignoreClock: true,
    });
    if (!preview) return false;
    return dispatchBrowserNotification(preview.title, preview.body, 'daily-nudge-test');
  }, [nudgeConfig, todaySummary, weekSummary, workdayStreak, data.settings.currencySymbol]);

  return {
    activeNudge,
    nudgeConfig,
    notificationPermission: permission,
    requestNotificationPermission,
    sendTestNudge,
  };
}
