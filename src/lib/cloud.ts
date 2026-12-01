// Cloud mode: Supabase Auth + Postgres with row level security. A local copy of
// the last loaded data is kept so the app opens without internet, and workouts
// finished offline wait in an outbox until the connection comes back.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppError, emptyPlan, emptyProfile, type AllData, type AuthUser, type Backend } from './backend';
import type { BodyEntry, Plan, Profile, Routine, Session } from './types';
import type { KV } from './local';

const NS = 'forja:cloud:';

function friendly(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'E-mail ou senha incorretos.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Já existe uma conta com esse e-mail.';
  if (m.includes('email not confirmed')) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Muitas tentativas. Espere alguns minutos e tente de novo.';
  if (m.includes('password') && m.includes('characters')) return 'A senha precisa ter pelo menos 8 caracteres.';
  if (m.includes('fetch') || m.includes('network')) return 'Sem conexão. Verifique a internet e tente de novo.';
  if (m.includes('same password') || m.includes('different from the old')) return 'A nova senha precisa ser diferente da anterior.';
  return 'Algo deu errado. Tente de novo em instantes.';
}

const toRow = (p: Profile) => ({
  id: p.id, name: p.name, avatar: p.avatar, birth_year: p.birthYear, height_cm: p.heightCm, weight_kg: p.weightKg,
  goal: p.goal, level: p.level, days: p.days, minutes: p.minutes, place: p.place, equipment: p.equipment, prefs: p.prefs,
  restrictions: p.restrictions, notes: p.notes, onboarded: p.onboarded
});

/* eslint-disable @typescript-eslint/no-explicit-any */
const fromRow = (r: any, email: string): Profile => ({
  id: r.id, email, name: r.name ?? '', avatar: r.avatar, birthYear: r.birth_year, heightCm: r.height_cm, weightKg: r.weight_kg,
  goal: r.goal, level: r.level, days: r.days ?? [], minutes: r.minutes ?? 40, place: r.place, equipment: r.equipment ?? [],
  prefs: r.prefs ?? [], restrictions: r.restrictions ?? [], notes: r.notes ?? '', onboarded: !!r.onboarded, createdAt: r.created_at
});

type Outbox = { kind: 'session'; data: Session }[];

export class CloudBackend implements Backend {
  mode = 'nuvem' as const;
  sb: SupabaseClient;
  private user: AuthUser | null = null;
  constructor(url: string, key: string, private kv: KV) {
    this.sb = createClient(url, key, { auth: { persistSession: true, storageKey: 'forja-auth', detectSessionInUrl: true, flowType: 'implicit' } });
  }

  private cacheKey(id: string) { return NS + 'cache:' + id; }
  private readCache(id: string): AllData | null { try { const v = this.kv.getItem(this.cacheKey(id)); return v ? JSON.parse(v) : null; } catch { return null; } }
  private writeCache(d: AllData) { try { this.kv.setItem(this.cacheKey(d.profile.id), JSON.stringify(d)); } catch { /* cache is optional */ } }
  private updateCache(fn: (d: AllData) => void) { if (!this.user) return; const d = this.readCache(this.user.id); if (d) { fn(d); this.writeCache(d); } }
  private outbox(): Outbox { try { return JSON.parse(this.kv.getItem(NS + 'outbox') ?? '[]'); } catch { return []; } }
  private setOutbox(o: Outbox) { this.kv.setItem(NS + 'outbox', JSON.stringify(o)); }
  private check<T extends { error: { message: string } | null }>(r: T): T { if (r.error) throw new AppError(friendly(r.error.message)); return r; }

  async current() {
    const { data } = await this.sb.auth.getSession();
    const u = data.session?.user;
    this.user = u ? { id: u.id, email: u.email ?? '' } : null;
    return this.user;
  }

  onAuth(cb: (u: AuthUser | null, e?: string) => void) {
    const { data } = this.sb.auth.onAuthStateChange((event, session) => {
      const u = session?.user;
      this.user = u ? { id: u.id, email: u.email ?? '' } : null;
      cb(this.user, event);
    });
    return () => data.subscription.unsubscribe();
  }

  private redirect() { return location.origin + location.pathname; }

  async signUp(name: string, email: string, password: string) {
    const r = this.check(await this.sb.auth.signUp({ email: email.trim(), password, options: { data: { name: name.trim() }, emailRedirectTo: this.redirect() } }));
    return { needsConfirm: !r.data.session };
  }
  async signIn(email: string, password: string) { this.check(await this.sb.auth.signInWithPassword({ email: email.trim(), password })); }
  async signOut() { await this.sb.auth.signOut(); }
  async requestReset(email: string) { this.check(await this.sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: this.redirect() })); }
  async updatePassword(password: string) { this.check(await this.sb.auth.updateUser({ password })); }

  async load(user: AuthUser): Promise<AllData> {
    this.user = user;
    try {
      const [p, sub, rt, ss, bd] = await Promise.all([
        this.sb.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        this.sb.from('subscriptions').select('*').eq('user_id', user.id).maybeSingle(),
        this.sb.from('routines').select('data').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        this.sb.from('sessions').select('data').eq('user_id', user.id).order('started_at', { ascending: false }).limit(1000),
        this.sb.from('body_entries').select('*').eq('user_id', user.id).order('date', { ascending: true })
      ]);
      for (const r of [p, sub, rt, ss, bd]) this.check(r);
      const plan: Plan = sub.data ? { tier: sub.data.tier, trialEndsAt: sub.data.trial_ends_at, trialUsed: sub.data.trial_used } : emptyPlan();
      const pending = this.outbox().map((o) => o.data);
      const sessions = [...pending, ...(ss.data ?? []).map((r: any) => r.data as Session).filter((s) => !pending.some((x) => x.id === s.id))];
      const d: AllData = {
        profile: p.data ? fromRow(p.data, user.email) : emptyProfile(user.id, user.email),
        plan, routine: (rt.data?.data as Routine) ?? null, sessions,
        body: (bd.data ?? []).map((r: any) => ({ id: r.id, date: r.date, weightKg: Number(r.weight_kg) }))
      };
      this.writeCache(d);
      return d;
    } catch (e) {
      const cached = this.readCache(user.id);
      if (cached) return cached;
      throw e instanceof AppError ? e : new AppError(friendly(String((e as Error)?.message ?? e)));
    }
  }

  async saveProfile(p: Profile) {
    this.check(await this.sb.from('profiles').upsert(toRow(p)));
    this.updateCache((d) => { d.profile = p; });
  }
  async saveRoutine(r: Routine) {
    this.check(await this.sb.from('routines').upsert({ id: r.id, user_id: this.user!.id, created_at: r.createdAt, data: r }));
    this.updateCache((d) => { d.routine = r; });
  }
  private async sendSession(s: Session) {
    this.check(await this.sb.from('sessions').upsert({ id: s.id, user_id: this.user!.id, started_at: s.startedAt, data: s }));
  }
  async addSession(s: Session) {
    this.updateCache((d) => { d.sessions = [s, ...d.sessions.filter((x) => x.id !== s.id)]; });
    try { await this.sendSession(s); }
    catch { this.setOutbox([...this.outbox().filter((o) => o.data.id !== s.id), { kind: 'session', data: s }]); }
  }
  async deleteSession(id: string) {
    this.setOutbox(this.outbox().filter((o) => o.data.id !== id));
    this.check(await this.sb.from('sessions').delete().eq('id', id));
    this.updateCache((d) => { d.sessions = d.sessions.filter((x) => x.id !== id); });
  }
  async addBody(e: BodyEntry) {
    this.check(await this.sb.from('body_entries').upsert({ id: e.id, user_id: this.user!.id, date: e.date, weight_kg: e.weightKg }));
    this.updateCache((d) => { d.body = [...d.body.filter((x) => x.id !== e.id), e].sort((a, b) => a.date.localeCompare(b.date)); });
  }
  async deleteBody(id: string) {
    this.check(await this.sb.from('body_entries').delete().eq('id', id));
    this.updateCache((d) => { d.body = d.body.filter((x) => x.id !== id); });
  }
  async startTrial(): Promise<Plan> {
    const r = await this.sb.rpc('start_trial');
    if (r.error) throw new AppError(r.error.message.includes('already') ? 'O teste gratuito já foi usado nesta conta.' : friendly(r.error.message));
    const row = r.data as any;
    const plan: Plan = { tier: row.tier, trialEndsAt: row.trial_ends_at, trialUsed: row.trial_used };
    this.updateCache((d) => { d.plan = plan; });
    return plan;
  }
  async deleteAccount() {
    this.check(await this.sb.rpc('delete_my_account'));
    if (this.user) this.kv.removeItem(this.cacheKey(this.user.id));
    this.setOutbox([]);
    await this.sb.auth.signOut();
  }
  async flush() {
    const box = this.outbox();
    let sent = 0;
    for (const o of box) {
      try { await this.sendSession(o.data); sent++; this.setOutbox(this.outbox().filter((x) => x.data.id !== o.data.id)); }
      catch { break; }
    }
    return sent;
  }
  pending() { return this.outbox().length; }
}
