import type { Routine, RoutineDay } from './types';

/** Workout scheduled for a given date, if any. */
export const dayFor = (r: Routine, d = new Date()) => r.days.find((x) => x.weekday === d.getDay()) ?? null;

/** Next scheduled workout from today (today included), with days until it. */
export function nextWorkout(r: Routine, now = new Date(), doneToday = false): { day: RoutineDay; inDays: number } | null {
  if (!r.days.length) return null;
  for (let i = doneToday ? 1 : 0; i < 8; i++) {
    const wd = (now.getDay() + i) % 7;
    const day = r.days.find((x) => x.weekday === wd);
    if (day) return { day, inDays: i };
  }
  return { day: r.days[0], inDays: 0 };
}
