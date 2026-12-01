import type { BodyEntry, Plan, Profile, Routine, Session } from './types';

export interface AuthUser { id: string; email: string; }
export interface AllData { profile: Profile; plan: Plan; routine: Routine | null; sessions: Session[]; body: BodyEntry[]; }

export interface Backend {
  mode: 'local' | 'nuvem';
  current(): Promise<AuthUser | null>;
  onAuth(cb: (u: AuthUser | null, event?: string) => void): () => void;
  signUp(name: string, email: string, password: string): Promise<{ needsConfirm: boolean }>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  requestReset(email: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
  load(user: AuthUser): Promise<AllData>;
  saveProfile(p: Profile): Promise<void>;
  saveRoutine(r: Routine): Promise<void>;
  addSession(s: Session): Promise<void>;
  deleteSession(id: string): Promise<void>;
  addBody(e: BodyEntry): Promise<void>;
  deleteBody(id: string): Promise<void>;
  startTrial(): Promise<Plan>;
  deleteAccount(): Promise<void>;
  /** Sends anything saved while offline. Returns how many items were sent. */
  flush(): Promise<number>;
  pending(): number;
}

export const emptyProfile = (id: string, email: string, name = ''): Profile => ({
  id, email, name, avatar: null, birthYear: null, heightCm: null, weightKg: null,
  goal: null, level: null, days: [], minutes: 40, place: null, equipment: [], prefs: [], restrictions: [], notes: '',
  onboarded: false, createdAt: new Date().toISOString()
});

export const emptyPlan = (): Plan => ({ tier: 'free', trialEndsAt: null, trialUsed: false });

export function isPremium(plan: Plan, now = new Date()): boolean {
  return plan.tier === 'premium' || (!!plan.trialEndsAt && new Date(plan.trialEndsAt) > now);
}

export class AppError extends Error {}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function validateCredentials(email: string, password: string, name?: string): string | null {
  if (name !== undefined && name.trim().length < 2) return 'Digite seu nome.';
  if (!EMAIL_RE.test(email.trim())) return 'Digite um e-mail válido.';
  if (password.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.';
  return null;
}
