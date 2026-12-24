import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppData, AppSettings, MilestoneScope, MilestoneSource } from '../types';
import { createInitialAppData, getRestDaysForWeek, normalizeRestDays, roundMoney } from '../lib/calculator';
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
    (dateKey: string, amount: number, note: string, expense = 0) => {
      const cleanAmount = roundMoney(amount);
      if (cleanAmount <= 0) return;
      const cleanExpense =
        Number.isFinite(expense) && expense > 0 ? roundMoney(expense) : undefined;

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
                    ...(cleanExpense ? { expense: cleanExpense } : {}),
                    note,
                    createdAt: new Date().toISOString(),
                  },
                ],
              },
            },
          };
        },
        cleanExpense
          ? `Added ${data.settings.currencySymbol}${cleanAmount.toLocaleString('en-US')} (-${data.settings.currencySymbol}${cleanExpense.toLocaleString('en-US')} exp)`
          : `Added ${data.settings.currencySymbol}${cleanAmount.toLocaleString('en-US')}`
      );
    },
    [mutateWithUndo, data.settings.currencySymbol]
  );

  const updateEntry = useCallback(
    (dateKey: string, entryId: string, amount: number, note: string, expense = 0) => {
      const cleanAmount = roundMoney(amount);
      if (cleanAmount <= 0) return;
      const cleanExpense =
        Number.isFinite(expense) && expense > 0 ? roundMoney(expense) : undefined;

      mutateWithUndo(
        (prev) => {
          const existing = prev.days[dateKey]?.entries ?? [];
          const nextEntries = existing.map((entry) => {
            if (entry.id !== entryId) return entry;
            const next = { ...entry, amount: cleanAmount, note };
            if (cleanExpense) {
              next.expense = cleanExpense;
            } else {
              delete next.expense;
            }
            return next;
          });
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
          const hasPastRemainingEntries = Object.keys(nextDays).some((k) => k < todayKey);
          return {
            ...prev,
            days: nextDays,
            targetHistory: hasPastRemainingEntries ? prev.targetHistory : [],
          };
        },
        'Entry removed'
      );
    },
    [mutateWithUndo, todayKey]
  );

  const toggleWeekRestDay = useCallback(
    (weekStartKey: string, dateKey: string) => {
      const currentRestDays = getRestDaysForWeek(weekStartKey, data);
      const isCurrentlyRest = currentRestDays.includes(dateKey);

      if (!isCurrentlyRest && currentRestDays.length >= 6) {
        showToast('Keep at least 1 workday in the week', false);
        return;
      }

      mutateWithUndo(
        (prev) => {
          const prevRestDays = getRestDaysForWeek(weekStartKey, prev);
          const nextRestDays = prevRestDays.includes(dateKey)
            ? prevRestDays.filter((d) => d !== dateKey)
            : [...prevRestDays, dateKey].sort();
          return {
            ...prev,
            weekRestDayOverrides: {
              ...prev.weekRestDayOverrides,
              [weekStartKey]: nextRestDays,
            },
          };
        },
        isCurrentlyRest ? 'Switched back to workday' : 'Marked as day off'
      );
    },
    [data, mutateWithUndo, showToast]
  );

  const setWeekRestDay = useCallback(
    (weekStartKey: string, restDayDate: string) => {
      toggleWeekRestDay(weekStartKey, restDayDate);
    },
    [toggleWeekRestDay]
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

  const dismissDailyNudge = useCallback((dateKey: string) => {
    setData((prev) => ({
      ...prev,
      dismissedNudgeDate: dateKey,
    }));
  }, []);

  const setDayTargetOverride = useCallback(
    (dateKey: string, dailyMinimum: number) => {
      const cleanMin = roundMoney(dailyMinimum);
      if (cleanMin <= 0) return;

      mutateWithUndo(
        (prev) => ({
          ...prev,
          dayTargetOverrides: {
            ...(prev.dayTargetOverrides ?? {}),
            [dateKey]: cleanMin,
          },
        }),
        `Updated goal to ${data.settings.currencySymbol}${cleanMin.toLocaleString('en-US')}`
      );
    },
    [mutateWithUndo, data.settings.currencySymbol]
  );

  const updateSettings = useCallback(
    (settings: AppSettings) => {
      setData((prev) => {
        const loggedDates = Object.keys(prev.days)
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

        const normalizedRestDays = normalizeRestDays(
          settings.defaultRestDays,
          settings.defaultRestDay,
          settings.workdaysPerWeek
        );

        const nextDayOverrides = { ...(prev.dayTargetOverrides ?? {}) };
        if (minChanged && nextDayOverrides[todayKey] !== undefined) {
          delete nextDayOverrides[todayKey];
        }

        return {
          ...prev,
          settings: {
            ...settings,
            defaultRestDays: normalizedRestDays,
            defaultRestDay: normalizedRestDays[0] ?? 0,
            workdaysPerWeek: 7 - normalizedRestDays.length,
            onboardingCompleted: settings.onboardingCompleted ?? true,
          },
          targetHistory: nextHistory,
          dayTargetOverrides: nextDayOverrides,
        };
      });
    },
    [todayKey]
  );

  const completeOnboarding = useCallback(
    (partial: Partial<AppSettings>) => {
      setData((prev) => {
        const merged = {
          ...prev.settings,
          ...partial,
          onboardingCompleted: true,
        };
        const normalizedRestDays = normalizeRestDays(
          merged.defaultRestDays,
          merged.defaultRestDay,
          merged.workdaysPerWeek
        );
        const nextSettings: AppSettings = {
          ...merged,
          defaultRestDays: normalizedRestDays,
          defaultRestDay: normalizedRestDays[0] ?? 0,
          workdaysPerWeek: 7 - normalizedRestDays.length,
        };
        const hasAnyRealEntries = Object.values(prev.days).some(
          (d) => d.entries.length > 0
        );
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

  const importData = useCallback(
    (imported: AppData) => {
      setData(imported);
      showToast('Backup restored', false);
    },
    [showToast]
  );

  const hydrateFromCloud = useCallback((cloudData: AppData) => {
    setData(cloudData);
  }, []);

  const clearLocalSession = useCallback(() => {
    setData(createInitialAppData());
  }, []);

  const resetAllData = useCallback(() => {
    setData((prev) =>
      createInitialAppData({
        ...prev.settings,
        onboardingCompleted: false,
      })
    );
    showToast('All logged data cleared', false);
  }, [showToast]);

  const addMilestone = useCallback(
    (title: string, targetAmount: number, scope: MilestoneScope, source: MilestoneSource) => {
      const cleanTitle = title.trim().slice(0, 60);
      const cleanTarget = roundMoney(targetAmount);
      if (!cleanTitle || cleanTarget <= 0) return;

      mutateWithUndo(
        (prev) => ({
          ...prev,
          milestones: [
            ...(prev.milestones ?? []),
            {
              id: generateId(),
              title: cleanTitle,
              targetAmount: cleanTarget,
              scope,
              source,
              createdAt: new Date().toISOString(),
            },
          ].slice(0, 12),
        }),
        `Added goal: ${cleanTitle}`
      );
    },
    [mutateWithUndo]
  );

  const updateMilestone = useCallback(
    (
      milestoneId: string,
      title: string,
      targetAmount: number,
      scope: MilestoneScope,
      source: MilestoneSource
    ) => {
      const cleanTitle = title.trim().slice(0, 60);
      const cleanTarget = roundMoney(targetAmount);
      if (!cleanTitle || cleanTarget <= 0) return;

      mutateWithUndo(
        (prev) => ({
          ...prev,
          milestones: (prev.milestones ?? []).map((m) =>
            m.id === milestoneId
              ? { ...m, title: cleanTitle, targetAmount: cleanTarget, scope, source }
              : m
          ),
        }),
        `Updated goal: ${cleanTitle}`
      );
    },
    [mutateWithUndo]
  );

  const deleteMilestone = useCallback(
    (milestoneId: string) => {
      mutateWithUndo(
        (prev) => ({
          ...prev,
          milestones: (prev.milestones ?? []).filter((m) => m.id !== milestoneId),
        }),
        'Goal removed'
      );
    },
    [mutateWithUndo]
  );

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
    addMilestone,
    updateMilestone,
    deleteMilestone,
    setWeekRestDay,
    toggleExcusedDay,
    dismissCheckIn,
    dismissDailyNudge,
    setDayTargetOverride,
    updateSettings,
    completeOnboarding,
    importData,
    hydrateFromCloud,
    clearLocalSession,
    resetAllData,
  };
}
