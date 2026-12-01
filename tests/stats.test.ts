import { describe, expect, it } from 'vitest';
import { comparePeriods, doneWeekdays, lastSetsFor, pctChange, personalBests, weeklyCounts, weekStreak } from '../src/lib/stats';
import type { Session } from '../src/lib/types';

const mk = (iso: string, kg = 0, reps = 10, sec = 1800): Session => ({
  id: iso, routineId: 'r', dayKey: 'A', dayTitle: 't', startedAt: iso, endedAt: iso, activeSec: sec,
  exercises: [{ exerciseId: 'supino-halteres', sets: [{ done: true, reps, seconds: null, kg }, { done: false, reps, seconds: null, kg }] }],
  completedSets: 1, totalSets: 2, volumeKg: kg * reps, effort: null
});

describe('estatísticas', () => {
  const now = new Date('2026-12-03T12:00:00'); // quinta
  const list = [mk('2026-12-01T10:00:00', 20), mk('2026-11-25T10:00:00', 22, 8), mk('2026-11-18T10:00:00', 18), mk('2026-11-02T10:00:00', 16)];
  it('conta treinos por semana', () => {
    const w = weeklyCounts(list, 4, now).map((x) => x.count);
    expect(w).toEqual([0, 1, 1, 1]);
  });
  it('dias feitos na semana atual', () => { expect([...doneWeekdays(list, now)]).toEqual([2]); });
  it('semanas seguidas', () => { expect(weekStreak(list, now)).toBe(3); });
  it('compara períodos', () => {
    const c = comparePeriods(list, 14, now);
    expect(c.current.sessions).toBe(2);
    expect(c.previous.sessions).toBe(1);
  });
  it('variação percentual', () => { expect(pctChange(15, 10)).toBe(50); expect(pctChange(3, 0)).toBeNull(); expect(pctChange(0, 0)).toBe(0); });
  it('recorde e última vez', () => {
    expect(personalBests(list).get('supino-halteres')).toMatchObject({ kg: 22, reps: 8 });
    expect(lastSetsFor(list, 'supino-halteres')!.sets[0].kg).toBe(20);
  });
});
