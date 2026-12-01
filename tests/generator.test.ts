import { describe, expect, it } from 'vitest';
import { EXERCISES, getExercise } from '../src/data/exercises';
import { EXERCISE_FIGURE, FIGURES, makeOffsets, place, solve, viewBoxFor } from '../src/data/figures';
import { dayMinutes, eligible, generateRoutine, progressed } from '../src/lib/generator';
import type { RoutineInputs } from '../src/lib/types';

const base: RoutineInputs = { goal: 'hipertrofia', level: 'intermediario', days: [1, 3, 5], minutes: 45, place: 'academia', equipment: ['halteres', 'banco', 'barra', 'maquinas', 'barra_fixa', 'kettlebell', 'elastico', 'corda'], prefs: [], restrictions: [], advanced: false, focus: [] };

describe('biblioteca', () => {
  it('tem ids únicos, ilustração existente e conteúdo completo', () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
    for (const e of EXERCISES) {
      expect(FIGURES[EXERCISE_FIGURE[e.id]], e.id).toBeDefined();
      expect(e.steps.length).toBeGreaterThan(1);
      expect(e.muscles.length).toBeGreaterThan(0);
      expect(e.description.length).toBeGreaterThan(20);
    }
  });
  it('cada ilustração tem quadros válidos dentro da área visível', () => {
    for (const [k, anim] of Object.entries(FIGURES)) {
      expect(anim.frames.length, k).toBeGreaterThan(0);
      const offs = makeOffsets(anim);
      const vb = viewBoxFor(anim, offs);
      expect(Number.isFinite(vb.size) && vb.size > 0, k).toBe(true);
      for (const f of anim.frames) {
        const sj = solve(f);
        const j = place(sj, offs(f, sj));
        for (const q of [j.head, j.neck, j.hip, j.w1, j.w2, j.f1, j.f2]) {
          expect(Number.isFinite(q[0]) && Number.isFinite(q[1]), k).toBe(true);
          expect(q[0] >= vb.x - 1 && q[0] <= vb.x + vb.size + 1, k).toBe(true);
          expect(q[1] >= vb.y - 1 && q[1] <= vb.y + vb.size + 1, k).toBe(true);
        }
      }
    }
  });
});

describe('gerador de rotina', () => {
  it('cria um dia por dia escolhido, no dia certo', () => {
    for (const days of [[1], [1, 4], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6]]) {
      const r = generateRoutine({ ...base, days }, { premium: false });
      expect(r.days.map((d) => d.weekday)).toEqual(days);
      for (const d of r.days) expect(d.items.length).toBeGreaterThanOrEqual(3);
    }
  });
  it('respeita o tempo disponível', () => {
    for (const minutes of [20, 30, 45, 60, 75]) {
      const r = generateRoutine({ ...base, minutes }, { premium: false });
      for (const d of r.days) { expect(d.estMinutes).toBeLessThanOrEqual(minutes); expect(d.estMinutes).toBe(dayMinutes(d.items)); }
    }
  });
  it('não repete exercício no mesmo dia', () => {
    const r = generateRoutine(base, { premium: true });
    for (const d of r.days) expect(new Set(d.items.map((i) => i.exerciseId)).size).toBe(d.items.length);
  });
  it('em casa sem equipamento usa só peso do corpo e exercícios de casa', () => {
    const r = generateRoutine({ ...base, place: 'casa', equipment: [], level: 'iniciante' }, { premium: false });
    for (const d of r.days) for (const it of d.items) {
      const e = getExercise(it.exerciseId)!;
      expect(e.equipment).toEqual(['nenhum']);
      expect(e.places).toContain('casa');
      expect(e.level).toBe('iniciante');
    }
  });
  it('tira exercícios que forçam as regiões informadas', () => {
    const restrictions = ['joelho', 'lombar', 'impacto'] as const;
    const r = generateRoutine({ ...base, restrictions: [...restrictions] }, { premium: true });
    for (const d of r.days) for (const it of d.items) {
      const e = getExercise(it.exerciseId)!;
      for (const s of restrictions) expect(e.stress, e.id).not.toContain(s);
    }
    expect(r.warnings.join(' ')).toMatch(/profissional/);
  });
  it('condição cardíaca ou gestação gera aviso de liberação médica e sem impacto', () => {
    const r = generateRoutine({ ...base, restrictions: ['gestacao'] }, { premium: true });
    expect(r.warnings.join(' ')).toMatch(/médic/);
    for (const d of r.days) for (const it of d.items) expect(getExercise(it.exerciseId)!.stress).not.toContain('impacto');
  });
  it('plano gratuito não recebe exercícios premium', () => {
    expect(eligible(base, false).some((e) => e.premium)).toBe(false);
    const r = generateRoutine({ ...base, level: 'avancado' }, { premium: false });
    for (const d of r.days) for (const it of d.items) expect(getExercise(it.exerciseId)!.premium).toBe(false);
  });
  it('mesma entrada, mesma rotina', () => {
    const a = generateRoutine(base, { premium: false, id: 'x', now: new Date(0) });
    const b = generateRoutine(base, { premium: false, id: 'x', now: new Date(0) });
    expect(a).toEqual(b);
  });
  it('foco muscular (premium) prioriza o músculo escolhido', () => {
    const r = generateRoutine({ ...base, advanced: true, focus: ['biceps'] }, { premium: true });
    const hits = r.days.flatMap((d) => d.items).filter((i) => getExercise(i.exerciseId)!.muscles.includes('biceps')).length;
    const r0 = generateRoutine(base, { premium: true });
    const hits0 = r0.days.flatMap((d) => d.items).filter((i) => getExercise(i.exerciseId)!.muscles.includes('biceps')).length;
    expect(hits).toBeGreaterThanOrEqual(hits0);
  });
});

describe('progressão', () => {
  const item = { exerciseId: 'flexao', sets: 3, reps: 10, seconds: null, restSec: 60 };
  it('sobe aos poucos e alivia na semana 4', () => {
    const reps = [0, 1, 2, 3, 4, 5, 6, 7].map((w) => progressed(item, w));
    expect(reps.map((r) => r.reps)).toEqual([10, 11, 12, 10, 11, 12, 13, 11]);
    expect(reps[3].sets).toBe(2);
    for (let w = 1; w < 60; w++) {
      const a = progressed(item, w - 1).reps!, b = progressed(item, w).reps!;
      expect(b - a).toBeLessThanOrEqual(1);
    }
    expect(progressed(item, 200).reps).toBeLessThanOrEqual(16);
  });
});
