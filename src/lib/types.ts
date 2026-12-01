export type Goal = 'emagrecer' | 'hipertrofia' | 'forca' | 'condicionamento' | 'saude';
export type Level = 'iniciante' | 'intermediario' | 'avancado';
export type Place = 'casa' | 'academia' | 'ar_livre';
export type Equip = 'nenhum' | 'halteres' | 'elastico' | 'kettlebell' | 'barra_fixa' | 'banco' | 'barra' | 'maquinas' | 'corda';
export type Pref = 'forca' | 'cardio' | 'core' | 'mobilidade';
export type Restriction = 'joelho' | 'lombar' | 'ombro' | 'punho' | 'impacto' | 'cardiaca' | 'gestacao';
export type Category = 'forca' | 'cardio' | 'core' | 'mobilidade';
export type Muscle =
  | 'peito' | 'costas' | 'ombros' | 'biceps' | 'triceps' | 'core'
  | 'gluteos' | 'quadriceps' | 'posterior' | 'panturrilha' | 'corpo_todo';
export type Pattern = 'agachar' | 'avancar' | 'dobradica' | 'empurrar_h' | 'empurrar_v'
  | 'puxar_h' | 'puxar_v' | 'core' | 'cardio' | 'mobilidade' | 'braco';

export interface Exercise {
  id: string;
  name: string;
  category: Category;
  pattern: Pattern;
  muscles: Muscle[];
  equipment: Equip[];        // all required
  places: Place[];
  level: Level;              // minimum level
  mode: 'reps' | 'tempo';
  stress: Restriction[];     // restrictions that make this exercise unsuitable
  premium: boolean;
  description: string;
  steps: string[];
  tip: string;
  anim: string;              // legacy key; the illustration comes from EXERCISE_FIGURE
}

export interface Profile {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  birthYear: number | null;
  heightCm: number | null;
  weightKg: number | null;
  goal: Goal | null;
  level: Level | null;
  days: number[];            // 0 = domingo
  minutes: number;
  place: Place | null;
  equipment: Equip[];
  prefs: Pref[];
  restrictions: Restriction[];
  notes: string;
  onboarded: boolean;
  createdAt: string;
}

export interface Plan {
  tier: 'free' | 'premium';
  trialEndsAt: string | null;
  trialUsed: boolean;
}

export interface RoutineItem {
  exerciseId: string;
  sets: number;
  reps: number | null;       // when mode reps
  seconds: number | null;    // when mode tempo
  restSec: number;
}

export interface RoutineDay {
  key: string;               // A, B, C...
  title: string;
  focus: string;
  weekday: number;
  items: RoutineItem[];
  estMinutes: number;
}

export interface Routine {
  id: string;
  createdAt: string;
  inputs: RoutineInputs;
  days: RoutineDay[];
  warnings: string[];
}

export type RoutineInputs = Pick<Profile, 'goal' | 'level' | 'days' | 'minutes' | 'place' | 'equipment' | 'prefs' | 'restrictions'> & {
  advanced: boolean;
  focus: Muscle[];
};

export interface SetLog { done: boolean; reps: number | null; seconds: number | null; kg: number | null; }
export interface ExerciseLog { exerciseId: string; sets: SetLog[]; }

export interface Session {
  id: string;
  routineId: string | null;
  dayKey: string;
  dayTitle: string;
  startedAt: string;
  endedAt: string;
  activeSec: number;
  exercises: ExerciseLog[];
  completedSets: number;
  totalSets: number;
  volumeKg: number;
  effort: number | null;     // 1..5 how hard it felt
}

export interface BodyEntry { id: string; date: string; weightKg: number; }
