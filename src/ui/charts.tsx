// Evolution charts: a line chart for values over time, a column chart for weekly
// counts and a sparkline for compact rows. Plain SVG, measured to the width of
// their card, with a hover/touch readout and a table for screen readers.

import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react';

const COMPACT = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
const PLAIN = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

/** `label` names the point in the readout and table; `axis` is the short form under the axis. */
export interface ChartPoint { x: number; y: number; label: string; axis?: string; note?: string }

export const fmtNum = (v: number) => PLAIN.format(v);
export const fmtKg = (v: number) => `${v >= 10000 ? COMPACT.format(v) : PLAIN.format(v)} kg`;
export function fmtSeconds(v: number) {
  const m = Math.floor(v / 60), s = Math.round(v % 60);
  return m ? `${m}min${s ? ` ${String(s).padStart(2, '0')}s` : ''}` : `${s}s`;
}
/** Formatter for an exercise progress metric. */
export const metricFmt = (metric: 'kg' | 'reps' | 's') => (metric === 'kg' ? fmtKg : metric === 's' ? fmtSeconds : (v: number) => `${PLAIN.format(v)} ${v === 1 ? 'rep' : 'reps'}`);

const tick = (v: number, compact: boolean) => (compact ? COMPACT.format(v) : PLAIN.format(v));

function niceStep(span: number, count: number) {
  const raw = span / Math.max(1, count);
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}

/** Clean axis: rounded ticks covering the values (from zero for counts and volumes). */
export function niceScale(values: number[], zero: boolean, count = 3, integer = false) {
  if (!values.length) return { lo: 0, hi: 1, ticks: [0, 1], compact: false };
  let lo = Math.min(...values), hi = Math.max(...values);
  if (zero) lo = Math.min(0, lo);
  else { const pad = (hi - lo) * 0.12; lo -= pad; hi += pad; }
  if (hi - lo < 1e-9) { const pad = Math.max(1, Math.abs(hi) * 0.04); hi += pad; if (!zero) lo -= pad; }
  let step = niceStep(hi - lo, count);
  if (integer) step = Math.max(1, Math.round(step));
  const a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let v = a; v <= b + step / 2; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return { lo: a, hi: b, ticks, compact: b >= 10000 };
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

const CHAR_W = 6.6; // tick labels are 11px: about this wide per character
/** The readout sits above the point, or below it when the point is near the top. */
const tipY = (y: number) => (y - 58 >= 0 ? y - 58 : y + 14);

function Readout({ x, y, w, value, label, note }: { x: number; y: number; w: number; value: string; label: string; note?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [tw, setTw] = useState(150);
  useLayoutEffect(() => { if (ref.current) setTw(ref.current.offsetWidth); }, [value, label, note]);
  const left = Math.min(Math.max(0, x - tw / 2), Math.max(0, w - tw));
  return (
    <div ref={ref} className="chart-tip" style={{ left, top: y }} role="presentation">
      <strong className="num">{value}</strong>
      <span><i className="chart-key" aria-hidden="true" />{label}{note ? ` · ${note}` : ''}</span>
    </div>
  );
}

function SrTable({ caption, head, rows }: { caption: string; head: [string, string]; rows: [string, string][] }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead><tr><th scope="col">{head[0]}</th><th scope="col">{head[1]}</th></tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}><th scope="row">{r[0]}</th><td>{r[1]}</td></tr>)}</tbody>
    </table>
  );
}

/** Values over time. `zero` starts the axis at zero (counts, volumes); weights and loads use their own range. */
export function LineChart({ points, fmt, label, zero = false, height = 188, head = ['Data', 'Valor'], endLabel = true }: {
  points: ChartPoint[]; fmt: (v: number) => string; label: string; zero?: boolean; height?: number; head?: [string, string];
  endLabel?: boolean; // off when the card already shows the latest value in large type
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const n = points.length;
  const sc = useMemo(() => niceScale(points.map((p) => p.y), zero, 3), [points, zero]);
  if (!n) return null;

  const tickText = sc.ticks.map((v) => tick(v, sc.compact));
  const padL = Math.max(...tickText.map((s) => s.length)) * CHAR_W + 12, padR = 10, padT = 22, AX = 24;
  const plotW = Math.max(20, w - padL - padR), plotH = height - AX - padT;
  const x0 = points[0].x, x1 = points[n - 1].x;
  const X = (x: number) => padL + (x1 === x0 ? plotW / 2 : ((x - x0) / (x1 - x0)) * plotW);
  const Y = (y: number) => padT + (1 - (y - sc.lo) / (sc.hi - sc.lo)) * plotH;
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
  const base = padT + plotH;
  const area = `${line}L${X(x1).toFixed(1)},${base}L${X(x0).toFixed(1)},${base}Z`;
  const last = points[n - 1];
  const dots = n <= 16 ? points.map((_, i) => i) : [n - 1];

  // x labels: first and last, plus the middle when there is room
  const xl: number[] = n === 1 ? [0] : plotW > 220 && n > 2 ? [0, Math.floor((n - 1) / 2), n - 1] : [0, n - 1];

  const pick = (e: RPointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    let best = 0;
    for (let i = 1; i < n; i++) if (Math.abs(X(points[i].x) - px) < Math.abs(X(points[best].x) - px)) best = i;
    setActive(best);
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); setActive((a) => Math.max(0, (a ?? n - 1) - 1)); }
    if (e.key === 'ArrowRight') { e.preventDefault(); setActive((a) => Math.min(n - 1, (a ?? n - 1) + 1)); }
  };
  const a = active != null ? points[active] : null;
  // the end value sits on the side the line does not come from, when there is room
  const prev = n > 1 ? points[n - 2] : last;
  let endUp = prev.y <= last.y;
  if (endUp && Y(last.y) - padT < 14) endUp = false;
  if (!endUp && base - Y(last.y) < 22) endUp = true;

  return (
    <div ref={ref} className="chart-box" style={{ height }} tabIndex={0} role="figure" aria-label={label}
      onFocus={() => setActive(n - 1)} onBlur={() => setActive(null)} onKeyDown={key}>
      {w > 0 && (
        <svg width={w} height={height} onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setActive(null)} aria-hidden="true">
          {sc.ticks.map((v, i) => (
            <g key={v}>
              <line x1={padL} x2={w - padR} y1={Y(v)} y2={Y(v)} className="chart-grid" />
              <text x={padL - 8} y={Y(v)} className="chart-tick" textAnchor="end" dominantBaseline="middle">{tickText[i]}</text>
            </g>
          ))}
          {xl.map((i) => (
            <text key={i} x={X(points[i].x)} y={height - 6} className="chart-tick" textAnchor={n === 1 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{points[i].axis ?? points[i].label}</text>
          ))}
          {n > 1 && zero && <motion.path d={area} className="chart-area" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.3 }} />}
          {n > 1 && <path key={line} d={line} pathLength={1} className={`chart-line${reduce ? '' : ' draw'}`} />}
          {a && <line x1={X(a.x)} x2={X(a.x)} y1={padT - 6} y2={base} className="chart-cross" />}
          {dots.map((i) => <circle key={i} cx={X(points[i].x)} cy={Y(points[i].y)} r={active === i ? 5.5 : 4} className="chart-dot" />)}
          {a && active != null && !dots.includes(active) && <circle cx={X(a.x)} cy={Y(a.y)} r={5.5} className="chart-dot" />}
          {!a && endLabel && <text x={X(last.x)} y={endUp ? Y(last.y) - 12 : Y(last.y) + 21} textAnchor={n === 1 ? 'middle' : 'end'} className="chart-end">{fmt(last.y)}</text>}
          <rect x={0} y={0} width={w} height={height} fill="transparent" />
        </svg>
      )}
      {a && <Readout x={X(a.x)} y={tipY(Y(a.y))} w={w} value={fmt(a.y)} label={a.label} note={a.note} />}
      <SrTable caption={label} head={head} rows={points.map((p) => [p.label, fmt(p.y) + (p.note ? ` (${p.note})` : '')])} />
    </div>
  );
}

/** Columns from a zero baseline (weekly counts). The current, last column carries its value. */
export function ColumnChart({ data, fmt, short = fmtNum, label, height = 168, head = ['Semana', 'Valor'] }: {
  data: { label: string; value: number; title: string }[]; fmt: (v: number) => string; short?: (v: number) => string; label: string; height?: number; head?: [string, string];
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const n = data.length;
  const sc = useMemo(() => niceScale(data.map((d) => d.value), true, 3, true), [data]);
  if (!n) return null;

  const tickText = sc.ticks.map((v) => tick(v, sc.compact));
  const padL = Math.max(...tickText.map((s) => s.length)) * CHAR_W + 12, padR = 4, padT = 22, AX = 24;
  const plotW = Math.max(20, w - padL - padR), plotH = height - AX - padT;
  const slot = plotW / n;
  const bw = Math.min(24, Math.max(4, slot - 6));
  const Y = (y: number) => padT + (1 - (y - sc.lo) / (sc.hi - sc.lo)) * plotH;
  const base = padT + plotH;
  const cx = (i: number) => padL + slot * (i + 0.5);
  // keep x labels from colliding: every k-th one, always the last
  const every = Math.max(1, Math.ceil(40 / slot));
  const col = (i: number) => {
    const h = Math.max(0, base - Y(data[i].value));
    if (h < 0.5) return '';
    const r = Math.min(4, h, bw / 2), x = cx(i) - bw / 2, y = base - h;
    return `M${x},${base}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${base}Z`;
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); setActive((a) => Math.max(0, (a ?? n - 1) - 1)); }
    if (e.key === 'ArrowRight') { e.preventDefault(); setActive((a) => Math.min(n - 1, (a ?? n - 1) + 1)); }
  };
  const a = active != null ? data[active] : null;

  return (
    <div ref={ref} className="chart-box" style={{ height }} tabIndex={0} role="figure" aria-label={label}
      onFocus={() => setActive(n - 1)} onBlur={() => setActive(null)} onKeyDown={key}>
      {w > 0 && (
        <svg width={w} height={height} onPointerLeave={() => setActive(null)} aria-hidden="true">
          {sc.ticks.map((v, i) => (
            <g key={v}>
              <line x1={padL} x2={w - padR} y1={Y(v)} y2={Y(v)} className="chart-grid" />
              <text x={padL - 8} y={Y(v)} className="chart-tick" textAnchor="end" dominantBaseline="middle">{tickText[i]}</text>
            </g>
          ))}
          {data.map((d, i) => (
            <g key={i}>
              <motion.path d={col(i)} className={`chart-col${active === i ? ' on' : ''}`} style={{ originY: 1, transformBox: 'fill-box' }}
                initial={reduce ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.55, delay: 0.03 * i, ease: [0.22, 1, 0.36, 1] }} />
              {(i % every === (n - 1) % every) && <text x={cx(i)} y={height - 6} className="chart-tick" textAnchor="middle">{d.label}</text>}
              <rect x={cx(i) - slot / 2} y={padT - 8} width={slot} height={plotH + 8} fill="transparent"
                onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)} />
            </g>
          ))}
          {!a && <text x={cx(n - 1)} y={Y(data[n - 1].value) - 8} textAnchor="middle" className="chart-end">{short(data[n - 1].value)}</text>}
        </svg>
      )}
      {a && active != null && <Readout x={cx(active)} y={tipY(Y(a.value))} w={w} value={fmt(a.value)} label={a.title} />}
      <SrTable caption={label} head={head} rows={data.map((d) => [d.title, fmt(d.value)])} />
    </div>
  );
}

/** Compact trend for a row: the line in a quiet tone, the latest value marked in the accent. */
export function Sparkline({ values, width = 88, height = 30 }: { values: number[]; width?: number; height?: number }) {
  if (values.length < 2) return null;
  const lo = Math.min(...values), hi = Math.max(...values);
  const pad = 5;
  const X = (i: number) => pad + (i / (values.length - 1)) * (width - pad * 2);
  const Y = (v: number) => (hi === lo ? height / 2 : pad + (1 - (v - lo) / (hi - lo)) * (height - pad * 2));
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('');
  const i = values.length - 1;
  return (
    <svg width={width} height={height} aria-hidden="true" className="spark">
      <path d={d} className="spark-line" />
      <circle cx={X(i)} cy={Y(values[i])} r={4} className="chart-dot" />
    </svg>
  );
}
