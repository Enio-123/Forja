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

export interface WeekStat { start: number; label: string; sessions: number; sets: number; minutes: number; volumeKg: number; }

/** Totals per week (domingo a sábado) for the last `weeks` weeks, oldest first. */
export function weeklyStats(list: Session[], weeks: number, now = new Date()): WeekStat[] {
  const first = startOfWeek(now);
  const out: WeekStat[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const from = new Date(first.getFullYear(), first.getMonth(), first.getDate() - 7 * i);
    const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 7);
    const t = totals(sessionsBetween(list, from, to));
    out.push({
      start: from.getTime(), label: `${String(from.getDate()).padStart(2, '0')}/${String(from.getMonth() + 1).padStart(2, '0')}`,
      sessions: t.sessions, sets: t.sets, minutes: Math.round(t.activeSec / 60), volumeKg: t.volumeKg
    });
  }
  return out;
}

/**
 * Weeks a chart shows for a period in days (0 = everything, up to two years). It never
 * goes back past the week of the first session, so a short history fills the chart
 * instead of trailing empty weeks, and it shows at least 4 weeks.
 */
export function weeksFor(days: number, list: Session[], now = new Date()): number {
  const firstAt = list.reduce((m, s) => Math.min(m, new Date(s.startedAt).getTime()), now.getTime());
  const sinceFirst = Math.round((startOfWeek(now).getTime() - startOfWeek(new Date(firstAt)).getTime()) / (7 * DAY)) + 1;
  return Math.max(4, Math.min(days ? Math.ceil(days / 7) : 104, sinceFirst));
}

export type ProgressMetric = 'kg' | 'reps' | 's';
export interface ProgressPoint { t: number; value: number; reps: number | null; }

/**
 * Best set of an exercise in each session, oldest first. Timed exercises use the
 * longest hold; the others use the heaviest load when loads were logged, otherwise
 * the most repetitions. Metrics are never mixed in one series.
 */
export function exerciseProgress(list: Session[], exerciseId: string, timed: boolean): { metric: ProgressMetric; points: ProgressPoint[] } {
  const rows = list
    .map((s) => ({ t: new Date(s.startedAt).getTime(), sets: s.exercises.find((e) => e.exerciseId === exerciseId)?.sets.filter((x) => x.done) ?? [] }))
    .filter((r) => r.sets.length)
    .sort((a, b) => a.t - b.t);
  if (timed) {
    return { metric: 's', points: rows.map((r) => ({ t: r.t, value: Math.max(...r.sets.map((x) => x.seconds ?? 0)), reps: null })).filter((p) => p.value > 0) };
  }
  if (rows.some((r) => r.sets.some((x) => (x.kg ?? 0) > 0))) {
    const points: ProgressPoint[] = [];
    for (const r of rows) {
      let best: SetLike | null = null;
      for (const x of r.sets) if ((x.kg ?? 0) > 0 && (!best || x.kg! > best.kg! || (x.kg === best.kg && (x.reps ?? 0) > (best.reps ?? 0)))) best = x;
      if (best) points.push({ t: r.t, value: best.kg!, reps: best.reps });
    }
    return { metric: 'kg', points };
  }
  return { metric: 'reps', points: rows.map((r) => ({ t: r.t, value: Math.max(...r.sets.map((x) => x.reps ?? 0)), reps: null })).filter((p) => p.value > 0) };
}
type SetLike = { kg: number | null; reps: number | null };

/** Exercises with at least two sessions of progress in the list, most practised first. */
export function progressByExercise(list: Session[], timedIds: Set<string>, limit = 5) {
  const ids = new Map<string, number>();
  for (const s of list) for (const e of s.exercises) if (e.sets.some((x) => x.done)) ids.set(e.exerciseId, (ids.get(e.exerciseId) ?? 0) + 1);
  return [...ids.entries()]
    .filter(([, n]) => n >= 2)
    .map(([id]) => ({ id, ...exerciseProgress(list, id, timedIds.has(id)) }))
    .filter((p) => p.points.length >= 2)
    .sort((a, b) => b.points.length - a.points.length || b.points[b.points.length - 1].t - a.points[a.points.length - 1].t)
    .slice(0, limit);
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
