import { describe, expect, it } from 'vitest';
import { comparePeriods, doneWeekdays, exerciseProgress, lastSetsFor, pctChange, personalBests, progressByExercise, weeklyCounts, weeklyStats, weeksFor, weekStreak } from '../src/lib/stats';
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

describe('gráficos de evolução', () => {
  const now = new Date('2026-12-03T12:00:00'); // quinta
  const list = [mk('2026-12-01T10:00:00', 20), mk('2026-11-25T10:00:00', 22, 8), mk('2026-11-18T10:00:00', 18), mk('2026-11-17T10:00:00', 0, 12), mk('2026-11-02T10:00:00', 16)];

  it('soma treinos, séries, minutos e volume por semana', () => {
    const w = weeklyStats(list, 3, now);
    expect(w.map((x) => x.label)).toEqual(['15/11', '22/11', '29/11']);
    expect(w.map((x) => x.sessions)).toEqual([2, 1, 1]);
    expect(w.map((x) => x.volumeKg)).toEqual([180, 176, 200]);
    expect(w[0].minutes).toBe(60);
  });

  it('cobre o período escolhido em semanas', () => {
    expect(weeksFor(30, list, now)).toBe(5);
    expect(weeksFor(90, list, now)).toBe(5); // o histórico começa em 01/11: sem semanas vazias antes dele
    expect(weeksFor(365, [], now)).toBe(4);
    const old = [...list, { ...list[0], id: 'antigo', startedAt: new Date(2026, 4, 4, 9).toISOString() }];
    expect(weeksFor(90, old, now)).toBe(13);
    expect(weeksFor(365, old, now)).toBe(31); // de 03/05 a 29/11
    expect(weeksFor(0, list, now)).toBe(5); // semanas de 01/11, 08/11, 15/11, 22/11 e 29/11
  });

  it('melhor série por treino usa a carga e não mistura com repetições', () => {
    const p = exerciseProgress(list, 'supino-halteres', false);
    expect(p.metric).toBe('kg');
    expect(p.points.map((x) => x.value)).toEqual([16, 18, 22, 20]); // o treino sem carga fica de fora
    expect(p.points[2].reps).toBe(8);
  });

  it('sem carga registrada, acompanha repetições; exercícios de tempo usam segundos', () => {
    const noKg = [mk('2026-11-10T10:00:00', 0, 9), mk('2026-11-12T10:00:00', 0, 11)];
    expect(exerciseProgress(noKg, 'supino-halteres', false)).toMatchObject({ metric: 'reps', points: [{ value: 9 }, { value: 11 }] });
    const plank: Session = { ...mk('2026-11-12T10:00:00'), exercises: [{ exerciseId: 'prancha', sets: [{ done: true, reps: null, seconds: 40, kg: null }, { done: true, reps: null, seconds: 45, kg: null }] }] };
    expect(exerciseProgress([plank], 'prancha', true)).toMatchObject({ metric: 's', points: [{ value: 45 }] });
  });

  it('lista exercícios com pelo menos dois treinos', () => {
    const r = progressByExercise(list, new Set(), 5);
    expect(r).toHaveLength(1);
    expect(r[0].id).toBe('supino-halteres');
    expect(progressByExercise(list.slice(0, 1), new Set(), 5)).toHaveLength(0);
  });
});
