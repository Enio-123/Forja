import { useEffect, useState } from 'react';

function parse(): string[] {
  const h = location.hash;
  // Supabase puts tokens in the hash after e-mail links; those are not routes.
  if (!h.startsWith('#/')) return ['inicio'];
  return h.slice(2).split('/').filter(Boolean).map(decodeURIComponent);
}

export function useRoute(): string[] {
  const [r, setR] = useState(parse);
  useEffect(() => {
    const on = () => setR(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return r.length ? r : ['inicio'];
}

export const go = (...parts: string[]) => { location.hash = '#/' + parts.map(encodeURIComponent).join('/'); };
export const back = (fallback = 'inicio') => { if (history.length > 1) history.back(); else go(fallback); };
