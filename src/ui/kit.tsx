import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import { animFor } from '../data/ascii';

export const fade = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] }
};

export const listItem = (i: number) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.38, delay: 0.04 * i, ease: [0.22, 1, 0.36, 1] }
});

/** Logo mark: an F built from three ASCII-like progress bars. */
export function Mark({ size = 36, animate = false }: { size?: number; animate?: boolean }) {
  const bars = [
    { y: 6, w: 28 },
    { y: 17, w: 21 },
    { y: 28, w: 0 }
  ];
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="1" y="1" width="38" height="38" rx="11" fill="none" stroke="var(--orange)" strokeOpacity="0.5" />
      <motion.rect x="7" y="6" width="6" height="28" rx="3" fill="var(--orange)"
        initial={animate ? { scaleY: 0 } : false} animate={{ scaleY: 1 }} style={{ originY: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} />
      {bars.filter((b) => b.w).map((b, i) => (
        <motion.rect key={i} x="7" y={b.y} width={b.w} height="6" rx="3" fill="var(--orange)"
          initial={animate ? { scaleX: 0 } : false} animate={{ scaleX: 1 }} style={{ originX: 0 }}
          transition={{ duration: 0.45, delay: animate ? 0.25 + i * 0.15 : 0, ease: [0.22, 1, 0.36, 1] }} />
      ))}
    </svg>
  );
}

export function Wordmark({ size = 22 }: { size?: number }) {
  return (
    <div className="row" style={{ gap: 10 }}>
      <Mark size={size + 12} />
      <span style={{ fontWeight: 700, fontSize: size, letterSpacing: '0.12em' }}>FORJA</span>
    </div>
  );
}

export function Intro({ onDone }: { onDone: () => void }) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const steps = [10, 30, 55, 80, 100];
    const ts = steps.map((v, i) => window.setTimeout(() => setP(v), 250 + i * 190));
    const end = window.setTimeout(onDone, 1750);
    return () => { ts.forEach(clearTimeout); clearTimeout(end); };
  }, [onDone]);
  const filled = Math.round((p / 100) * 14);
  return (
    <motion.div className="intro" exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: 0.4 }}>
      <div style={{ display: 'grid', placeItems: 'center', gap: 22 }}>
        <Mark size={92} animate />
        <motion.div initial={{ opacity: 0, letterSpacing: '0.5em' }} animate={{ opacity: 1, letterSpacing: '0.24em' }} transition={{ delay: 0.55, duration: 0.6 }}
          style={{ fontWeight: 700, fontSize: 26 }}>FORJA</motion.div>
        <motion.div className="mono small" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75 }} style={{ color: 'var(--faint)' }} aria-hidden="true">
          <span className="accent">{'▓'.repeat(filled)}</span>{'░'.repeat(14 - filled)}
        </motion.div>
      </div>
    </motion.div>
  );
}

/** Animated ASCII demonstration. */
export function AsciiAnim({ anim, size = 13, speed = 700, paused = false, className = '' }: { anim: string; size?: number; speed?: number; paused?: boolean; className?: string }) {
  const frames = animFor(anim);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (paused || frames.length < 2) return;
    const t = window.setInterval(() => setI((x) => (x + 1) % frames.length), speed);
    return () => clearInterval(t);
  }, [frames, speed, paused]);
  return <div className={`ascii ${className}`} style={{ fontSize: size }} aria-hidden="true">{frames[i % frames.length]}</div>;
}

export function Sheet({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="overlay" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
          <motion.div className="sheet" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}
            initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}>
            <div className="grab" />
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Bar({ value, delay = 0 }: { value: number; delay?: number }) {
  return (
    <div className="bar" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <motion.i initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(0, Math.min(1, value)) }} transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }} />
    </div>
  );
}

export function Ring({ value, size = 120, stroke = 10, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke="var(--orange)" strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.max(0, Math.min(1, value))) }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>{children}</div>
    </div>
  );
}

export function BarChart({ data, unit = '' }: { data: { label: string; value: number }[]; unit?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="chart" role="img" aria-label={data.map((d) => `${d.label}: ${d.value}${unit}`).join(', ')}>
      {data.map((d, i) => (
        <div className="col" key={d.label + i}>
          <div className="track">
            <motion.div className={`b ${d.value ? '' : 'zero'}`} style={{ height: `${Math.max(3, (d.value / max) * 100)}%` }}
              initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.6, delay: 0.04 * i, ease: [0.22, 1, 0.36, 1] }} />
          </div>
          <span className="l" style={{ visibility: data.length > 8 && i % 2 !== (data.length - 1) % 2 ? 'hidden' : 'visible' }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Empty({ art, title, text, action }: { art: string; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="glass card" style={{ textAlign: 'center', display: 'grid', gap: 12, justifyItems: 'center', padding: 28 }}>
      <div className="ascii" style={{ fontSize: 12, color: 'var(--faint)' }} aria-hidden="true">{art}</div>
      <h3>{title}</h3>
      <p className="muted small" style={{ maxWidth: 320 }}>{text}</p>
      {action}
    </div>
  );
}

export const EMPTY_ART = `╭───────────╮
│ ░░░░░░░░░ │
│ ░░░░░░░░░ │
╰───────────╯`;

export function Spinner({ label = 'Carregando' }: { label?: string }) {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % 8), 110); return () => clearInterval(t); }, []);
  const s = '░░░░░░░░'.split('').map((c, k) => (k === i || k === (i + 7) % 8 ? '▓' : c)).join('');
  return <div role="status" className="mono small" style={{ color: 'var(--orange)', textAlign: 'center', padding: 24 }}>{s}<span className="sr-only">{label}</span></div>;
}
