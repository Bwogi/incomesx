import type { AppData } from '../types';
import { addDays, getWeekday, getWeekStartKey } from './dates';
import { generateId } from './storage';

/**
 * Generates realistic sample income data for the current month up through today
 * so the user can test daily tracking, missed balances, surplus offsets, and reports.
 */
export function buildSampleData(todayKey: string, currentSettings: AppData['settings']): AppData {
  const target = currentSettings.dailyMinimum;
  const days: AppData['days'] = {};
  const weekRestDayOverrides: Record<string, string> = {};

  // Populate past 18 days up to today
  const samplePatterns: Array<{ ratio: number; notes: string[] }> = [
    { ratio: 1.15, notes: ['Day Job — Regular shift', 'Delivery — Evening rush'] },
    { ratio: 0.75, notes: ['Day Job — Shift', 'Uber / Lyft — Short session'] },
    { ratio: 1.05, notes: ['Day Job — Regular shift', 'Tips — Bonus'] },
    { ratio: 1.35, notes: ['Day Job — Full shift', 'Delivery — Dinner surge'] },
    { ratio: 0.6, notes: ['Day Job — Half day'] },
    { ratio: 1.0, notes: ['Day Job — Regular shift', 'Uber / Lyft — Evening rides'] },
    { ratio: 1.2, notes: ['Day Job — Shift', 'Side Gig — Evening job'] },
    { ratio: 0.85, notes: ['Day Job — Shift', 'Delivery — Lunch rush'] },
    { ratio: 1.1, notes: ['Client — Milestone payment'] },
    { ratio: 0.45, notes: ['Delivery — Short shift'] },
    { ratio: 1.4, notes: ['Day Job — Shift', 'Uber / Lyft — Catch-up sprint'] },
    { ratio: 1.02, notes: ['Day Job — Shift', 'Tips — Evening'] },
  ];

  // Move last week's rest day to Wednesday to showcase flexible rest days
  const lastWeekStart = getWeekStartKey(addDays(todayKey, -7), currentSettings.weekStartsOn);
  const lastWeekWed = addDays(lastWeekStart, currentSettings.weekStartsOn === 1 ? 2 : 3);
  weekRestDayOverrides[lastWeekStart] = lastWeekWed;

  let patternIdx = 0;
  for (let offset = -18; offset <= 0; offset++) {
    const dateKey = addDays(todayKey, offset);
    const wkStart = getWeekStartKey(dateKey, currentSettings.weekStartsOn);
    const overrideRest = weekRestDayOverrides[wkStart];
    const isRest = overrideRest
      ? dateKey === overrideRest
      : getWeekday(dateKey) === currentSettings.defaultRestDay;

    if (isRest) {
      // Leave most rest days at $0, add one rest day bonus
      if (offset === -4) {
        days[dateKey] = {
          date: dateKey,
          entries: [
            {
              id: generateId(),
              amount: Math.round(target * 0.25),
              note: 'Optional rest-day side job',
              createdAt: `${dateKey}T14:00:00`,
            },
          ],
        };
      }
      continue;
    }

    if (offset === 0) {
      // Today: partially completed so user sees live progress & quick-finish flow
      const partial = Math.round(target * 0.55);
      days[dateKey] = {
        date: dateKey,
        entries: [
          {
            id: generateId(),
            amount: partial,
            note: 'Morning earnings',
            createdAt: `${dateKey}T10:30:00`,
          },
        ],
      };
      continue;
    }

    const pattern = samplePatterns[patternIdx % samplePatterns.length];
    patternIdx++;
    const total = Math.round(target * pattern.ratio);

    if (pattern.notes.length === 2) {
      const first = Math.round(total * 0.6);
      const second = total - first;
      days[dateKey] = {
        date: dateKey,
        entries: [
          {
            id: generateId(),
            amount: first,
            note: pattern.notes[0],
            createdAt: `${dateKey}T11:00:00`,
          },
          {
            id: generateId(),
            amount: second,
            note: pattern.notes[1],
            createdAt: `${dateKey}T16:30:00`,
          },
        ],
      };
    } else {
      days[dateKey] = {
        date: dateKey,
        entries: [
          {
            id: generateId(),
            amount: total,
            note: pattern.notes[0],
            createdAt: `${dateKey}T15:00:00`,
          },
        ],
      };
    }
  }

  return {
    version: 1,
    settings: currentSettings,
    days,
    weekRestDayOverrides,
    targetHistory: [],
    excusedDates: [],
    isSampleData: true,
  };
}
