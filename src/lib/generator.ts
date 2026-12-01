import { EXERCISES, getExercise } from '../data/exercises';
import type { Category, Exercise, Level, Muscle, Pattern, Routine, RoutineDay, RoutineInputs, RoutineItem } from './types';

const LEVEL_RANK: Record<Level, number> = { iniciante: 0, intermediario: 1, avancado: 2 };
type Slot = Pattern | Category;

interface Template { title: string; focus: string; slots: Slot[]; }

const FULL_A: Template = { title: 'Corpo inteiro', focus: 'Força geral', slots: ['agachar', 'empurrar_h', 'puxar_h', 'dobradica', 'core', 'empurrar_v', 'cardio', 'braco', 'mobilidade'] };
const FULL_B: Template = { title: 'Corpo inteiro', focus: 'Força e estabilidade', slots: ['dobradica', 'puxar_v', 'avancar', 'empurrar_v', 'core', 'puxar_h', 'cardio', 'braco', 'mobilidade'] };
const FULL_C: Template = { title: 'Corpo inteiro', focus: 'Resistência', slots: ['avancar', 'empurrar_h', 'puxar_h', 'agachar', 'cardio', 'core', 'cardio', 'braco', 'mobilidade'] };
const UPPER: Template = { title: 'Parte superior', focus: 'Peito, costas e braços', slots: ['empurrar_h', 'puxar_h', 'empurrar_v', 'puxar_v', 'braco', 'braco', 'core', 'mobilidade'] };
const LOWER: Template = { title: 'Parte inferior', focus: 'Pernas e glúteos', slots: ['agachar', 'dobradica', 'avancar', 'dobradica', 'agachar', 'core', 'core', 'mobilidade'] };
const CONDI: Template = { title: 'Condicionamento', focus: 'Cardio e abdômen', slots: ['cardio', 'core', 'cardio', 'agachar', 'cardio', 'core', 'cardio', 'mobilidade'] };
const PUSH: Template = { title: 'Empurrar', focus: 'Peito, ombros e tríceps', slots: ['empurrar_h', 'empurrar_v', 'empurrar_h', 'braco', 'core', 'cardio', 'mobilidade'] };
const PULL: Template = { title: 'Puxar', focus: 'Costas e bíceps', slots: ['puxar_v', 'puxar_h', 'puxar_h', 'braco', 'core', 'cardio', 'mobilidade'] };
const LEGS: Template = { title: 'Pernas', focus: 'Quadríceps, posterior e glúteos', slots: ['agachar', 'dobradica', 'avancar', 'agachar', 'core', 'mobilidade'] };
const MOBI: Template = { title: 'Mobilidade', focus: 'Movimento e recuperação', slots: ['mobilidade', 'core', 'mobilidade', 'core', 'mobilidade', 'cardio'] };

function templatesFor(n: number, goal: RoutineInputs['goal']): Template[] {
  const cardioGoal = goal === 'emagrecer' || goal === 'condicionamento';
  switch (n) {
    case 1: return [FULL_A];
    case 2: return [FULL_A, FULL_B];
    case 3: return cardioGoal ? [FULL_A, CONDI, FULL_B] : [FULL_A, FULL_B, FULL_C];
    case 4: return cardioGoal ? [UPPER, LOWER, CONDI, FULL_C] : [UPPER, LOWER, UPPER, LOWER];
    case 5: return [UPPER, LOWER, CONDI, UPPER, LOWER];
    case 6: return goal === 'saude' ? [FULL_A, MOBI, FULL_B, CONDI, FULL_C, MOBI] : [PUSH, PULL, LEGS, PUSH, PULL, LEGS];
    default: return [FULL_A, FULL_B, FULL_C, UPPER, LOWER, CONDI, MOBI].slice(0, Math.max(1, Math.min(7, n)));
  }
}

export interface Prescription { sets: number; reps: number; seconds: number; restSec: number; }

export function basePrescription(goal: RoutineInputs['goal'], level: Level, ex: Exercise): Prescription {
  const lv = LEVEL_RANK[level];
  let sets = 3, reps = 10, rest = 60;
  switch (goal) {
    case 'hipertrofia': sets = 3; reps = 10; rest = 75; break;
    case 'forca': sets = 4; reps = lv === 0 ? 8 : 6; rest = 120; break;
    case 'emagrecer': sets = 3; reps = 12; rest = 45; break;
    case 'condicionamento': sets = 3; reps = 12; rest = 40; break;
    case 'saude': default: sets = 2; reps = 10; rest = 60; break;
  }
  if (lv === 0) sets = Math.max(2, sets - 1);
  if (lv === 2 && goal !== 'saude') sets += 1;
  let seconds = 30;
  if (ex.category === 'core') seconds = [20, 30, 40][lv];
  if (ex.category === 'cardio') seconds = goal === 'emagrecer' || goal === 'condicionamento' ? [30, 40, 45][lv] : [25, 30, 40][lv];
  if (ex.category === 'mobilidade') { seconds = 40; sets = 2; rest = 15; }
  if (ex.category === 'cardio') rest = Math.min(rest, [45, 30, 20][lv] + 15);
  if (ex.category === 'core' && ex.mode === 'reps') reps = Math.max(8, reps);
  if (ex.pattern === 'braco') { reps = Math.max(reps, 10); rest = Math.min(rest, 60); }
  return { sets, reps, seconds, restSec: rest };
}

/** Seconds a single item takes, including rests and a short transition. */
export function itemSeconds(item: RoutineItem): number {
  const work = item.reps != null ? item.reps * 3.5 : item.seconds ?? 30;
  return item.sets * work + Math.max(0, item.sets - 1) * item.restSec + 45;
}

export const WARMUP_MIN = 5;
export const dayMinutes = (items: RoutineItem[]) => WARMUP_MIN + Math.ceil(items.reduce((s, i) => s + itemSeconds(i), 0) / 60);

export function eligible(inputs: RoutineInputs, premium: boolean): Exercise[] {
  const lv = LEVEL_RANK[inputs.level ?? 'iniciante'];
  const have = new Set(['nenhum', ...inputs.equipment]);
  const avoid = new Set(inputs.restrictions);
  const gentle = avoid.has('cardiaca') || avoid.has('gestacao');
  return EXERCISES.filter((e) => {
    if (e.premium && !premium) return false;
    if (inputs.place && !e.places.includes(inputs.place)) return false;
    if (!e.equipment.every((q) => have.has(q))) return false;
    if (LEVEL_RANK[e.level] > lv) return false;
    if (e.stress.some((s) => avoid.has(s))) return false;
    if (gentle && (e.stress.includes('impacto') || e.level === 'avancado')) return false;
    return true;
  });
}

function matches(e: Exercise, slot: Slot) {
  return e.pattern === slot || (slot === 'cardio' && e.category === 'cardio') || (slot === 'core' && e.category === 'core') || (slot === 'mobilidade' && e.category === 'mobilidade');
}

function score(e: Exercise, inputs: RoutineInputs, usedCount: Map<string, number>, usedToday: Set<string>): number {
  let s = 0;
  if (usedToday.has(e.id)) return -1000;
  s -= (usedCount.get(e.id) ?? 0) * 10;
  if (inputs.prefs.includes(e.category as never)) s += 4;
  if (inputs.advanced && inputs.focus.some((m) => e.muscles.includes(m))) s += 6;
  // Prefer equipment the person actually has over bodyweight when they chose equipment.
  if (e.equipment.some((q) => q !== 'nenhum') && inputs.equipment.length) s += 2;
  // Stable tie breaker so the same inputs give the same routine.
  s += (hash(e.id) % 100) / 1000;
  return s;
}

function hash(s: string) { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

export function generateRoutine(inputs: RoutineInputs, opts: { premium: boolean; now?: Date; id?: string }): Routine {
  const level = inputs.level ?? 'iniciante';
  const days = [...new Set(inputs.days)].sort((a, b) => a - b);
  const warnings: string[] = [];
  const pool = eligible(inputs, opts.premium);
  const templates = templatesFor(days.length || 1, inputs.goal);
  const usedCount = new Map<string, number>();
  const budget = Math.max(15, inputs.minutes);

  // Preferences change the slot order: preferred categories move up.
  const prefSlots: Slot[] = inputs.prefs.flatMap((p) => (p === 'forca' ? [] : [p as Slot]));

  const result: RoutineDay[] = templates.map((t, idx) => {
    const slots: Slot[] = [...t.slots];
    if (inputs.goal === 'emagrecer' || inputs.goal === 'condicionamento') slots.splice(3, 0, 'cardio');
    for (const p of prefSlots) slots.splice(2, 0, p);
    if (inputs.advanced && inputs.focus.length) {
      for (const m of inputs.focus) {
        const ex = pool.find((e) => e.muscles[0] === m);
        if (ex) slots.splice(1, 0, ex.pattern);
      }
    }
    const items: RoutineItem[] = [];
    const today = new Set<string>();
    for (const slot of slots) {
      const cands = pool.filter((e) => matches(e, slot));
      if (!cands.length) continue;
      const best = cands.map((e) => ({ e, s: score(e, inputs, usedCount, today) })).sort((a, b) => b.s - a.s)[0];
      if (!best || best.s <= -1000) continue;
      const p = basePrescription(inputs.goal, level, best.e);
      const item: RoutineItem = {
        exerciseId: best.e.id, sets: p.sets,
        reps: best.e.mode === 'reps' ? p.reps : null,
        seconds: best.e.mode === 'tempo' ? p.seconds : null,
        restSec: p.restSec
      };
      if (dayMinutes([...items, item]) > budget) {
        // Try a shorter version before giving up on the slot.
        if (item.sets > 2 && best.e.category !== 'mobilidade') { item.sets -= 1; if (dayMinutes([...items, item]) > budget) continue; }
        else continue;
      }
      items.push(item);
      today.add(best.e.id);
      usedCount.set(best.e.id, (usedCount.get(best.e.id) ?? 0) + 1);
    }
    return {
      key: String.fromCharCode(65 + idx),
      title: t.title,
      focus: t.focus,
      weekday: days[idx] ?? idx,
      items,
      estMinutes: dayMinutes(items)
    };
  });

  if (pool.length < 8) warnings.push('Com o local, os equipamentos e as restrições escolhidos, sobraram poucos exercícios. A rotina ficou mais repetitiva.');
  if (result.some((d) => d.items.length < 3)) warnings.push('O tempo por treino ficou curto para alguns dias. Considere aumentar a duração.');
  if (inputs.restrictions.some((r) => r === 'cardiaca' || r === 'gestacao')) warnings.push('Você informou uma condição que exige liberação médica. Converse com um médico antes de começar e pare se sentir dor, tontura ou falta de ar.');
  else if (inputs.restrictions.length) warnings.push('Exercícios que costumam forçar as regiões informadas foram retirados. Se sentir dor, pare e procure um profissional de saúde.');

  return { id: opts.id ?? cryptoId(), createdAt: (opts.now ?? new Date()).toISOString(), inputs: { ...inputs, days }, days: result, warnings };
}

export function cryptoId(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** Week of the program, from 0. */
export function programWeek(routine: Routine, now = new Date()): number {
  const diff = now.getTime() - new Date(routine.createdAt).getTime();
  return Math.max(0, Math.floor(diff / (7 * 86400000)));
}

/**
 * Gradual progression in 4 week cycles: weeks 1-3 add one rep (or 5 s) per week,
 * week 4 is lighter (one set less). Each finished cycle adds one rep to the base,
 * capped so the jump never becomes abrupt.
 */
export function progressed(item: RoutineItem, week: number): RoutineItem {
  const cycle = Math.floor(week / 4);
  const inCycle = week % 4;
  const deload = inCycle === 3;
  const step = deload ? 0 : inCycle;
  const base = Math.min(cycle, 4);
  return {
    ...item,
    sets: deload ? Math.max(1, item.sets - 1) : item.sets,
    reps: item.reps != null ? item.reps + Math.min(base + step, 6) : null,
    seconds: item.seconds != null ? item.seconds + Math.min((base + step) * 5, 30) : null
  };
}

export const isDeloadWeek = (week: number) => week % 4 === 3;

export function swapOptions(item: RoutineItem, inputs: RoutineInputs, premium: boolean): Exercise[] {
  const cur = getExercise(item.exerciseId);
  if (!cur) return [];
  return eligible(inputs, premium).filter((e) => e.id !== cur.id && (e.pattern === cur.pattern || (e.category === cur.category && e.category !== 'forca')));
}

export const MUSCLE_LABEL: Record<Muscle, string> = {
  peito: 'Peito', costas: 'Costas', ombros: 'Ombros', biceps: 'Bíceps', triceps: 'Tríceps', core: 'Abdômen',
  gluteos: 'Glúteos', quadriceps: 'Quadríceps', posterior: 'Posterior', panturrilha: 'Panturrilha', corpo_todo: 'Corpo todo'
};
