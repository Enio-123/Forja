import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api } from './api';
import { AppError, isPremium, type AllData, type AuthUser } from './backend';
import type { BodyEntry, Profile, Routine, Session } from './types';

type Status = 'loading' | 'signedOut' | 'recovery' | 'ready' | 'error';

interface Store {
  status: Status;
  user: AuthUser | null;
  data: AllData | null;
  premium: boolean;
  error: string | null;
  toast: string | null;
  notify(msg: string): void;
  reload(): Promise<void>;
  saveProfile(p: Profile): Promise<void>;
  saveRoutine(r: Routine): Promise<void>;
  addSession(s: Session): Promise<void>;
  deleteSession(id: string): Promise<void>;
  addBody(e: BodyEntry): Promise<void>;
  deleteBody(id: string): Promise<void>;
  startTrial(): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
  finishRecovery(): void;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => { const s = useContext(Ctx); if (!s) throw new Error('Store'); return s; };
export const errMsg = (e: unknown) => (e instanceof AppError ? e.message : 'Algo deu errado. Tente de novo.');

export function StoreProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [data, setData] = useState<AllData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<number>();
  const recovering = useRef(false);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const loadFor = useCallback(async (u: AuthUser | null) => {
    setUser(u);
    if (!u) { setData(null); setStatus('signedOut'); return; }
    if (recovering.current) { setStatus('recovery'); return; }
    try {
      setError(null);
      const d = await api.load(u);
      setData(d);
      setStatus('ready');
      api.flush().then((n) => { if (n) notify(`${n} treino(s) salvos offline foram sincronizados.`); }).catch(() => {});
    } catch (e) { setError(errMsg(e)); setStatus('error'); }
  }, [notify]);

  useEffect(() => {
    const off = api.onAuth((u, event) => {
      if (event === 'PASSWORD_RECOVERY') { recovering.current = true; setUser(u); setStatus('recovery'); return; }
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') loadFor(u);
    });
    api.current().then((u) => { if (!recovering.current) loadFor(u); });
    const online = () => api.flush().then((n) => { if (n) notify(`${n} treino(s) sincronizados.`); }).catch(() => {});
    window.addEventListener('online', online);
    return () => { off(); window.removeEventListener('online', online); };
  }, [loadFor, notify]);

  const mutate = useCallback(async (fn: () => Promise<void>, local: (d: AllData) => AllData) => {
    await fn();
    setData((d) => (d ? local(d) : d));
  }, []);

  const value = useMemo<Store>(() => ({
    status, user, data, error, toast, notify,
    premium: data ? isPremium(data.plan) : false,
    reload: () => loadFor(user),
    saveProfile: (p) => mutate(() => api.saveProfile(p), (d) => ({ ...d, profile: p })),
    saveRoutine: (r) => mutate(() => api.saveRoutine(r), (d) => ({ ...d, routine: r })),
    addSession: (s) => mutate(() => api.addSession(s), (d) => ({ ...d, sessions: [s, ...d.sessions.filter((x) => x.id !== s.id)] })),
    deleteSession: (id) => mutate(() => api.deleteSession(id), (d) => ({ ...d, sessions: d.sessions.filter((x) => x.id !== id) })),
    addBody: (e) => mutate(() => api.addBody(e), (d) => ({ ...d, body: [...d.body.filter((x) => x.id !== e.id), e].sort((a, b) => a.date.localeCompare(b.date)) })),
    deleteBody: (id) => mutate(() => api.deleteBody(id), (d) => ({ ...d, body: d.body.filter((x) => x.id !== id) })),
    startTrial: async () => { const plan = await api.startTrial(); setData((d) => (d ? { ...d, plan } : d)); },
    signOut: () => api.signOut(),
    deleteAccount: () => api.deleteAccount(),
    finishRecovery: () => { recovering.current = false; history.replaceState(null, '', location.pathname + '#/inicio'); loadFor(user); }
  }), [status, user, data, error, toast, notify, loadFor, mutate]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
