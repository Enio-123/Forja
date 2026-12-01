// Local mode: accounts and data stay in this browser only. Used when the cloud
// is not configured, and as the offline cache in cloud mode.
import { AppError, emptyPlan, emptyProfile, type AllData, type AuthUser, type Backend } from './backend';
import type { Plan } from './types';
import { cryptoId } from './generator';

const NS = 'forja:';
export interface KV { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void; }

const enc = new TextEncoder();
const toHex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

async function hashPassword(password: string, saltHex: string): Promise<string> {
  const salt = new Uint8Array(saltHex.match(/../g)!.map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 120000 }, key, 256);
  return toHex(bits);
}

interface LocalUser { id: string; email: string; name: string; salt: string; hash: string; }

export class LocalBackend implements Backend {
  mode = 'local' as const;
  private listeners = new Set<(u: AuthUser | null, e?: string) => void>();
  constructor(private kv: KV) {}

  private get<T>(k: string, fallback: T): T {
    try { const v = this.kv.getItem(NS + k); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
  }
  private set(k: string, v: unknown) {
    try { this.kv.setItem(NS + k, JSON.stringify(v)); }
    catch { throw new AppError('Sem espaço para salvar neste aparelho.'); }
  }
  private users() { return this.get<Record<string, LocalUser>>('users', {}); }
  private emit(u: AuthUser | null, e?: string) { this.listeners.forEach((l) => l(u, e)); }
  private uid() { const u = this.get<AuthUser | null>('session', null); if (!u) throw new AppError('Sessão expirada. Entre de novo.'); return u.id; }
  private data(id = this.uid()): AllData | null { return this.get<AllData | null>('data:' + id, null); }
  private patch(fn: (d: AllData) => void) { const id = this.uid(); const d = this.data(id); if (!d) throw new AppError('Dados não encontrados.'); fn(d); this.set('data:' + id, d); }

  async current() { return this.get<AuthUser | null>('session', null); }
  onAuth(cb: (u: AuthUser | null, e?: string) => void) { this.listeners.add(cb); return () => { this.listeners.delete(cb); }; }

  async signUp(name: string, email: string, password: string) {
    const users = this.users();
    const key = email.trim().toLowerCase();
    if (users[key]) throw new AppError('Já existe uma conta com esse e-mail neste aparelho.');
    const salt = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer);
    const u: LocalUser = { id: cryptoId(), email: key, name: name.trim(), salt, hash: await hashPassword(password, salt) };
    users[key] = u;
    this.set('users', users);
    this.set('data:' + u.id, { profile: emptyProfile(u.id, key, u.name), plan: emptyPlan(), routine: null, sessions: [], body: [] } satisfies AllData);
    const au = { id: u.id, email: key };
    this.set('session', au);
    this.emit(au, 'SIGNED_IN');
    return { needsConfirm: false };
  }

  async signIn(email: string, password: string) {
    const u = this.users()[email.trim().toLowerCase()];
    if (!u || (await hashPassword(password, u.salt)) !== u.hash) throw new AppError('E-mail ou senha incorretos.');
    const au = { id: u.id, email: u.email };
    this.set('session', au);
    this.emit(au, 'SIGNED_IN');
  }

  async signOut() { this.kv.removeItem(NS + 'session'); this.emit(null, 'SIGNED_OUT'); }

  async requestReset() {
    throw new AppError('No modo deste aparelho não há envio de e-mail. A recuperação de senha funciona na versão com conta na nuvem.');
  }

  async updatePassword(password: string) {
    const id = this.uid();
    const users = this.users();
    const u = Object.values(users).find((x) => x.id === id);
    if (!u) throw new AppError('Conta não encontrada.');
    u.salt = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer);
    u.hash = await hashPassword(password, u.salt);
    this.set('users', users);
  }

  async load(user: AuthUser) {
    const d = this.data(user.id);
    if (!d) throw new AppError('Dados não encontrados neste aparelho.');
    return d;
  }
  async saveProfile(p: AllData['profile']) { this.patch((d) => { d.profile = p; }); }
  async saveRoutine(r: NonNullable<AllData['routine']>) { this.patch((d) => { d.routine = r; }); }
  async addSession(s: AllData['sessions'][number]) { this.patch((d) => { d.sessions = [s, ...d.sessions.filter((x) => x.id !== s.id)]; }); }
  async deleteSession(id: string) { this.patch((d) => { d.sessions = d.sessions.filter((x) => x.id !== id); }); }
  async addBody(e: AllData['body'][number]) { this.patch((d) => { d.body = [...d.body.filter((x) => x.id !== e.id), e].sort((a, b) => a.date.localeCompare(b.date)); }); }
  async deleteBody(id: string) { this.patch((d) => { d.body = d.body.filter((x) => x.id !== id); }); }

  async startTrial(): Promise<Plan> {
    let plan: Plan = emptyPlan();
    this.patch((d) => {
      if (d.plan.trialUsed) throw new AppError('O teste gratuito já foi usado nesta conta.');
      d.plan = { ...d.plan, trialUsed: true, trialEndsAt: new Date(Date.now() + 7 * 86400000).toISOString() };
      plan = d.plan;
    });
    return plan;
  }

  async deleteAccount() {
    const id = this.uid();
    const users = this.users();
    for (const k of Object.keys(users)) if (users[k].id === id) delete users[k];
    this.set('users', users);
    this.kv.removeItem(NS + 'data:' + id);
    await this.signOut();
  }

  async flush() { return 0; }
  pending() { return 0; }
}
