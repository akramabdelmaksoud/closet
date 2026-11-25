/**
 * Daily Look streak maths. Dates are the user's local calendar days (YYYY-MM-DD).
 */
import { todayISO } from "@/lib/utils";

function shift(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return todayISO(d);
}

export interface StreakStats {
  /** Consecutive days up to today — or up to yesterday while today is still open. */
  current: number;
  longest: number;
  total: number;
  doneToday: boolean;
  /** True when yesterday was posted but today isn't yet: the streak ends at midnight. */
  atRisk: boolean;
}

export function streakStats(dates: string[], today = todayISO()): StreakStats {
  const days = new Set(dates);
  const doneToday = days.has(today);
  let current = 0;
  let cursor = doneToday ? today : shift(today, -1);
  while (days.has(cursor)) {
    current++;
    cursor = shift(cursor, -1);
  }
  const sorted = [...days].sort();
  let longest = 0;
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    run = i > 0 && shift(sorted[i - 1], 1) === sorted[i] ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  return { current, longest, total: days.size, doneToday, atRisk: !doneToday && current > 0 };
}

/** The last `n` days, oldest first — for the streak calendar strip. */
export function lastDays(n: number, today = todayISO()): string[] {
  return Array.from({ length: n }, (_, i) => shift(today, i - (n - 1)));
}

export const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100, 365];

export function nextMilestone(current: number) {
  return STREAK_MILESTONES.find((m) => m > current) ?? current + 100;
}
