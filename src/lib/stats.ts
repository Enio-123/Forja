import { getExercise } from '../data/exercises';
import type { Muscle, Session } from './types';

const DAY = 86400000;

export function startOfWeek(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - x.getDay()); // domingo
  return x;
}

export function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function sessionsBetween(list: Session[], from: Date, to: Date) {
  return list.filter((s) => { const t = new Date(s.startedAt).getTime(); return t >= from.getTime() && t < to.getTime(); });
}

export interface Totals { sessions: number; activeSec: number; sets: number; volumeKg: number; }
export function totals(list: Session[]): Totals {
  return list.reduce((t, s) => ({ sessions: t.sessions + 1, activeSec: t.activeSec + s.activeSec, sets: t.sets + s.completedSets, volumeKg: t.volumeKg + s.volumeKg }), { sessions: 0, activeSec: 0, sets: 0, volumeKg: 0 });
}

/** Sessions per week for the last `weeks` weeks, oldest first. */
export function weeklyCounts(list: Session[], weeks: number, now = new Date()) {
  const start = startOfWeek(now);
  const out: { label: string; count: number; minutes: number }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const from = new Date(start.getTime() - i * 7 * DAY);
    const to = new Date(from.getTime() + 7 * DAY);
    const s = sessionsBetween(list, from, to);
    out.push({ label: `${String(from.getDate()).padStart(2, '0')}/${String(from.getMonth() + 1).padStart(2, '0')}`, count: s.length, minutes: Math.round(totals(s).activeSec / 60) });
  }
  return out;
}

/** Days of the current week that had a session (0 = domingo). */
export function doneWeekdays(list: Session[], now = new Date()): Set<number> {
  const from = startOfWeek(now);
  const to = new Date(from.getTime() + 7 * DAY);
  return new Set(sessionsBetween(list, from, to).map((s) => new Date(s.startedAt).getDay()));
}

/** Consecutive weeks (ending this week or last) with at least one session. */
export function weekStreak(list: Session[], now = new Date()): number {
  const counts = weeklyCounts(list, 104, now).map((w) => w.count);
  let i = counts.length - 1;
  if (counts[i] === 0) i--;
  let n = 0;
  while (i >= 0 && counts[i] > 0) { n++; i--; }
  return n;
}

export interface Comparison { current: Totals; previous: Totals; days: number; }
export function comparePeriods(list: Session[], days: number, now = new Date()): Comparison {
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const mid = new Date(end.getTime() - days * DAY);
  const start = new Date(mid.getTime() - days * DAY);
  return { current: totals(sessionsBetween(list, mid, end)), previous: totals(sessionsBetween(list, start, mid)), days };
}

export function pctChange(cur: number, prev: number): number | null {
  if (prev === 0) return cur === 0 ? 0 : null;
  return Math.round(((cur - prev) / prev) * 100);
}

export function setsByMuscle(list: Session[]): { muscle: Muscle; sets: number }[] {
  const m = new Map<Muscle, number>();
  for (const s of list) for (const e of s.exercises) {
    const ex = getExercise(e.exerciseId);
    if (!ex) continue;
    const done = e.sets.filter((x) => x.done).length;
    const primary = ex.muscles[0];
    m.set(primary, (m.get(primary) ?? 0) + done);
  }
  return [...m.entries()].map(([muscle, sets]) => ({ muscle, sets })).sort((a, b) => b.sets - a.sets);
}

/** Best load and best reps recorded per exercise. */
export function personalBests(list: Session[]) {
  const best = new Map<string, { kg: number; reps: number; date: string }>();
  for (const s of list) for (const e of s.exercises) for (const set of e.sets) {
    if (!set.done) continue;
    const cur = best.get(e.exerciseId) ?? { kg: 0, reps: 0, date: s.startedAt };
    const kg = set.kg ?? 0, reps = set.reps ?? 0;
    if (kg > cur.kg || (kg === cur.kg && reps > cur.reps)) best.set(e.exerciseId, { kg, reps, date: s.startedAt });
  }
  return best;
}

/** Last logged sets of an exercise, to prefill the next workout. */
export function lastSetsFor(list: Session[], exerciseId: string) {
  const sorted = [...list].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  for (const s of sorted) {
    const e = s.exercises.find((x) => x.exerciseId === exerciseId && x.sets.some((y) => y.done));
    if (e) return { date: s.startedAt, sets: e.sets.filter((y) => y.done) };
  }
  return null;
}

export function fmtDuration(sec: number): string {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  if (h) return `${h}h ${String(m).padStart(2, '0')}min`;
  if (m) return `${m}min${s && m < 10 ? ` ${String(s).padStart(2, '0')}s` : ''}`;
  return `${s}s`;
}

export const fmtClock = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
