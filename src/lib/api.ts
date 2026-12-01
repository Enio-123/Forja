import type { Backend } from './backend';
import { CloudBackend } from './cloud';
import { LocalBackend } from './local';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_KEY as string | undefined;

const store = (() => { try { localStorage.setItem('forja:t', '1'); localStorage.removeItem('forja:t'); return localStorage; } catch { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; } })();

export const api: Backend = url && key ? new CloudBackend(url, key, store) : new LocalBackend(store);
