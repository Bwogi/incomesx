import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppData, AppSettings } from '../types';
import { createInitialAppData, roundMoney } from '../lib/calculator';
import { buildSampleData } from '../lib/sampleData';
import { generateId, loadAppData, saveAppData } from '../lib/storage';

export interface UndoToastState {
  id: number;
  message: string;
  canUndo: boolean;
}

export function useIncomeStore(todayKey: string) {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [toast, setToast] = useState<UndoToastState | null>(null);
  const undoSnapshotRef = useRef<AppData | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message: string, canUndo: boolean) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, canUndo });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      undoSnapshotRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  const undoLastAction = useCallback(() => {
    if (!undoSnapshotRef.current) return;
    const snapshot = undoSnapshotRef.current;
    undoSnapshotRef.current = null;
    setData(snapshot);
    dismissToast();
  }, [dismissToast]);

  const mutateWithUndo = useCallback(
    (updater: (prev: AppData) => AppData, toastMessage: string) => {
      setData((prev) => {
        undoSnapshotRef.current = prev;
        return updater(prev);
      });
      showToast(toastMessage, true);
    },
    [showToast]
  );

  const hasAnyData = Object.values(data.days).some((d) => d.entries.length > 0);

  const addEntry = useCallback(
    (dateKey: string, amount: number, note: string) => {
      const cleanAmount = roundMoney(amount);
      if (cleanAmount <= 0) return;

      mutateWithUndo(
        (prev) => {
          const existing = prev.days[dateKey]?.entries ?? [];
          return {
            ...prev,
            settings: { ...prev.settings, onboardingCompleted: true },
            days: {
              ...prev.days,
              [dateKey]: {
                date: dateKey,
                entries: [
                  ...existing,
                  {
                    id: generateId(),
                    amount: cleanAmount,
                    note,
                    createdAt: new Date().toISOString(),
                  },
                ],
              },
            },
          };
        },
        `Added ${data.settings.currencySymbol}${cleanAmount.toLocaleString('en-US')}`
      );
    },
    [mutateWithUndo, data.settings.currencySymbol]
  );

  const updateEntry = useCallback(
    (dateKey: string, entryId: string, amount: number, note: string) => {
      const cleanAmount = roundMoney(amount);
      if (cleanAmount <= 0) return;

      mutateWithUndo(
        (prev) => {
          const existing = prev.days[dateKey]?.entries ?? [];
          const nextEntries = existing.map((entry) =>
            entry.id === entryId ? { ...entry, amount: cleanAmount, note } : entry
          );
          return {
            ...prev,
            days: {
              ...prev.days,
              [dateKey]: {
                date: dateKey,
                entries: nextEntries,
              },
            },
          };
        },
        `Updated entry to ${data.settings.currencySymbol}${cleanAmount.toLocaleString('en-US')}`
      );
    },
    [mutateWithUndo, data.settings.currencySymbol]
  );

  const deleteEntry = useCallback(
    (dateKey: string, entryId: string) => {
      mutateWithUndo(
        (prev) => {
          const existing = prev.days[dateKey]?.entries ?? [];
          const filtered = existing.filter((e) => e.id !== entryId);
          const nextDays = { ...prev.days };
          if (filtered.length === 0) {
            delete nextDays[dateKey];
          } else {
            nextDays[dateKey] = { date: dateKey, entries: filtered };
          }
          const hasRemainingEntries = Object.keys(nextDays).length > 0;
          return {
            ...prev,
            days: nextDays,
            targetHistory: hasRemainingEntries ? prev.targetHistory : [],
          };
        },
        'Entry removed'
      );
    },
    [mutateWithUndo]
  );

  const setWeekRestDay = useCallback(
    (weekStartKey: string, restDayDate: string) => {
      mutateWithUndo(
        (prev) => ({
          ...prev,
          weekRestDayOverrides: {
            ...prev.weekRestDayOverrides,
            [weekStartKey]: restDayDate,
          },
        }),
        'Updated week’s day off'
      );
    },
    [mutateWithUndo]
  );

  const toggleExcusedDay = useCallback(
    (dateKey: string) => {
      const alreadyExcused = data.excusedDates?.includes(dateKey) ?? false;
      mutateWithUndo(
        (prev) => {
          const current = prev.excusedDates ?? [];
          const next = current.includes(dateKey)
            ? current.filter((d) => d !== dateKey)
            : [...current, dateKey];
          return {
            ...prev,
            excusedDates: next,
          };
        },
        alreadyExcused ? 'Removed excused day off' : 'Marked as excused day off'
      );
    },
    [mutateWithUndo, data.excusedDates]
  );

  const dismissCheckIn = useCallback((dateKey: string) => {
    setData((prev) => ({
      ...prev,
      dismissedCheckInDate: dateKey,
    }));
  }, []);

  const updateSettings = useCallback(
    (settings: AppSettings) => {
      setData((prev) => {
        const loggedDates = prev.isSampleData
          ? []
          : Object.keys(prev.days)
              .filter((k) => (prev.days[k]?.entries?.length ?? 0) > 0)
              .sort();
        const hasPastData = loggedDates.some((d) => d < todayKey);
        const minChanged = prev.settings.dailyMinimum !== settings.dailyMinimum;

        let nextHistory = hasPastData ? [...(prev.targetHistory ?? [])] : [];

        if (minChanged && hasPastData) {
          // Preserve old rate for historical days before todayKey
          if (nextHistory.length === 0) {
            nextHistory.push({
              effectiveFrom: loggedDates[0],
              dailyMinimum: prev.settings.dailyMinimum,
            });
          }
          const existingTodayIdx = nextHistory.findIndex((h) => h.effectiveFrom === todayKey);
          if (existingTodayIdx >= 0) {
            nextHistory[existingTodayIdx] = {
              effectiveFrom: todayKey,
              dailyMinimum: settings.dailyMinimum,
            };
          } else {
            nextHistory.push({
              effectiveFrom: todayKey,
              dailyMinimum: settings.dailyMinimum,
            });
          }
          nextHistory.sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
        }

        return {
          ...prev,
          settings: {
            ...settings,
            onboardingCompleted: settings.onboardingCompleted ?? true,
          },
          targetHistory: nextHistory,
        };
      });
    },
    [todayKey]
  );

  const completeOnboarding = useCallback(
    (partial: Partial<AppSettings>) => {
      setData((prev) => {
        const nextSettings = {
          ...prev.settings,
          ...partial,
          onboardingCompleted: true,
        };
        const hasAnyRealEntries =
          !prev.isSampleData &&
          Object.values(prev.days).some((d) => d.entries.length > 0);
        if (!hasAnyRealEntries) {
          return createInitialAppData(nextSettings);
        }
        return {
          ...prev,
          settings: nextSettings,
        };
      });
    },
    []
  );

  const loadSampleData = useCallback(
    (overrideDailyMinimum?: number) => {
      setData((prev) => {
        const sample = buildSampleData(todayKey, {
          ...prev.settings,
          dailyMinimum:
            typeof overrideDailyMinimum === 'number' && overrideDailyMinimum > 0
              ? overrideDailyMinimum
              : prev.settings.dailyMinimum,
          onboardingCompleted: true,
        });
        return sample;
      });
      showToast('Sample data loaded', false);
    },
    [todayKey, showToast]
  );

  const clearSampleData = useCallback(() => {
    mutateWithUndo(
      (prev) =>
        createInitialAppData({
          ...prev.settings,
          onboardingCompleted: true,
        }),
      'Sample data removed'
    );
  }, [mutateWithUndo]);

  const importData = useCallback(
    (imported: AppData) => {
      setData(imported);
      showToast('Backup restored', false);
    },
    [showToast]
  );

  const resetAllData = useCallback(() => {
    setData((prev) =>
      createInitialAppData({
        ...prev.settings,
        onboardingCompleted: false,
      })
    );
    showToast('All logged data cleared', false);
  }, [showToast]);

  return {
    data,
    hasAnyData,
    toast,
    showToast,
    dismissToast,
    undoLastAction,
    addEntry,
    updateEntry,
    deleteEntry,
    setWeekRestDay,
    toggleExcusedDay,
    dismissCheckIn,
    updateSettings,
    completeOnboarding,
    loadSampleData,
    clearSampleData,
    importData,
    resetAllData,
  };
}
