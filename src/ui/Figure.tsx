import { useEffect, useMemo, useRef, useState } from 'react';
import { blend, EXERCISE_FIGURE, FIGURES, GROUND, makeOffsets, place, solve, viewBoxFor, type Anim, type Joints, type Pose, type Pt } from '../data/figures';

const HOLD = 380, MOVE = 950;

function poseAt(anim: Anim, ms: number): Pose {
  const n = anim.frames.length;
  if (n === 1) return anim.frames[0];
  const seg = HOLD + MOVE;
  // two-frame moves go there and back; longer sequences loop
  const order = n === 2 ? [0, 1] : anim.frames.map((_, i) => i);
  const total = seg * (n === 2 ? 2 : n);
  const t = ((Math.max(0, ms) % total) + total) % total;
  const i = Math.floor(t / seg);
  const local = t - i * seg;
  const from = n === 2 ? order[i % 2] : order[i];
  const to = n === 2 ? order[(i + 1) % 2] : order[(i + 1) % n];
  if (local < HOLD) return anim.frames[from];
  return blend(anim.frames[from], anim.frames[to], (local - HOLD) / MOVE);
}

import { getExercise } from '../data/exercises';
import type { Muscle } from '../lib/types';

const MUSCLE_PARTS: Record<Muscle, Part[]> = {
  peito: ['chest'], costas: ['chest'], ombros: ['shoulder'], biceps: ['upperArm'], triceps: ['upperArm'], core: ['abs'],
  gluteos: ['glute'], quadriceps: ['thigh'], posterior: ['thigh'], panturrilha: ['shin'], corpo_todo: ['chest', 'abs', 'thigh']
};

export function highlightFor(id: string): Highlight {
  const ex = getExercise(id);
  const out: Highlight = {};
  if (!ex) return out;
  ex.muscles.forEach((m, i) => { for (const p of MUSCLE_PARTS[m]) if (!out[p] || (i === 0 && out[p] === 2)) out[p] = i === 0 ? 1 : 2; });
  return out;
}

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function figureFor(exerciseId: string): Anim {
  return FIGURES[EXERCISE_FIGURE[exerciseId] ?? 'agachar'] ?? FIGURES.agachar;
}

/** Animated vector demonstration of an exercise. */
export function Figure({ exerciseId, size = 180, playing = true, ghost = true, className = '' }: { exerciseId: string; size?: number; playing?: boolean; ghost?: boolean; className?: string }) {
  const hl = useMemo(() => highlightFor(exerciseId), [exerciseId]);
  const anim = figureFor(exerciseId);
  const offs = useMemo(() => makeOffsets(anim), [anim]);
  const vb = useMemo(() => viewBoxFor(anim, offs), [anim, offs]);
  const [ms, setMs] = useState(0);
  const ref = useRef<SVGSVGElement>(null);
  const visible = useRef(true);
  const active = playing && !reduced();

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => { visible.current = e.isIntersecting; }, { rootMargin: '80px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!active) { setMs(HOLD + MOVE + HOLD); return; }
    let raf = 0, start = performance.now() - ms, last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible.current || document.hidden) { start = now - last; return; }
      last = now - start;
      setMs(last);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, anim]);

  const pose = active ? poseAt(anim, ms) : anim.frames[anim.frames.length - 1];
  const j = useMemo(() => { const s = solve(pose); return place(s, offs(pose, s)); }, [pose, offs]);
  const j0 = useMemo(() => { const p = anim.frames[0]; const s = solve(p); return place(s, offs(p, s)); }, [anim, offs]);
  const jEnd = useMemo(() => { const p = anim.frames[anim.frames.length - 1]; const s = solve(p); return place(s, offs(p, s)); }, [anim, offs]);
  const ghostJ = active ? null : (ghost && anim.frames.length > 1 ? j0 : null);

  return (
    <svg ref={ref} className={`figure ${className}`} viewBox={`${vb.x} ${vb.y} ${vb.size} ${vb.size}`} width={size} height={size} aria-hidden="true">
      <line x1={vb.x + 12} x2={vb.x + vb.size - 12} y1={GROUND} y2={GROUND} className="fig-floor" />
      <StaticProps anim={anim} j0={j0} jEnd={jEnd} />
      {ghostJ && <Body j={ghostJ} anim={anim} ghost />}
      <Body j={j} anim={anim} hl={hl} />
      <MovingProps anim={anim} j={j} />
    </svg>
  );
}

/** Tapered limb: a capsule from a (width wa) to b (width wb). */
function capsule(a: Pt, b: Pt, wa: number, wb: number): string {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 0.001;
  const nx = -dy / len, ny = dx / len;
  const ra = wa / 2, rb = wb / 2;
  const p1 = [a[0] + nx * ra, a[1] + ny * ra], p2 = [b[0] + nx * rb, b[1] + ny * rb];
  const p3 = [b[0] - nx * rb, b[1] - ny * rb], p4 = [a[0] - nx * ra, a[1] - ny * ra];
  return `M${p1[0]} ${p1[1]} L${p2[0]} ${p2[1]} A${rb} ${rb} 0 0 0 ${p3[0]} ${p3[1]} L${p4[0]} ${p4[1]} A${ra} ${ra} 0 0 0 ${p1[0]} ${p1[1]}Z`;
}

const mid = (a: Pt, b: Pt, t = 0.5): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export type Part = 'chest' | 'abs' | 'shoulder' | 'upperArm' | 'forearm' | 'glute' | 'thigh' | 'shin';
export type Highlight = Partial<Record<Part, 1 | 2>>; // 1 primary, 2 secondary

function Body({ j, anim, ghost = false, hl = {} }: { j: Joints; anim: Anim; ghost?: boolean; hl?: Highlight }) {
  if (ghost) {
    const g = (a: Pt, b: Pt, w: number, k: string) => <path key={k} d={capsule(a, b, w, w * 0.8)} className="fig-ghost" />;
    return <g>{[g(j.hip, j.neck, 18, 't'), g(j.neck, j.e1, 9, 'a'), g(j.e1, j.w1, 7, 'b'), g(j.hip, j.k1, 13, 'c'), g(j.k1, j.f1, 9, 'd'), g(j.hip, j.k2, 13, 'e'), g(j.k2, j.f2, 9, 'f'), g(j.neck, j.e2, 9, 'h'), g(j.e2, j.w2, 7, 'i')]}<circle cx={j.head[0]} cy={j.head[1]} r={10.5} className="fig-ghost" /></g>;
  }
  const cls = (part: Part, far: boolean) => {
    const h = hl[part];
    if (far && !anim.front) return h ? 'fig-far-hl' : 'fig-far';
    return h === 1 ? 'fig-hl' : h === 2 ? 'fig-hl2' : 'fig-body';
  };
  const foot = (k: Pt, f: Pt) => {
    const dx = f[0] - k[0], dy = f[1] - k[1]; const l = Math.hypot(dx, dy) || 1;
    const dir: Pt = anim.front ? [0, 0] : [dy / l, -dx / l];
    return [f[0] + dir[0] * 9, f[1] + dir[1] * 9] as Pt;
  };
  const limbSet = (far: boolean) => {
    const [e, w, k, f] = far ? [j.e2, j.w2, j.k2, j.f2] : [j.e1, j.w1, j.k1, j.f1];
    const ft = foot(k, f);
    return {
      leg: <g key={far ? 'lf' : 'ln'} className={far ? '' : 'fig-outline'}>
        <path d={capsule(j.hip, k, 16, 11.5)} className={cls('thigh', far)} />
        <path d={capsule(k, f, 11, 7.5)} className={cls('shin', far)} />
        {!anim.front && <path d={capsule(f, ft, 7, 5.5)} className={far ? 'fig-far' : 'fig-body'} />}
      </g>,
      arm: <g key={far ? 'af' : 'an'} className={far ? '' : 'fig-outline'}>
        <path d={capsule(j.neck, e, 11, 8.5)} className={cls('upperArm', far)} />
        <path d={capsule(e, w, 8.5, 6.5)} className={cls('forearm', far)} />
        <circle cx={w[0]} cy={w[1]} r={4.2} className={far ? 'fig-far' : 'fig-body'} />
      </g>
    };
  };
  const far = limbSet(true), near = limbSet(false);
  // torso: upper (chest/back) and lower (abs) halves, curved for cat/cow
  const mx = (j.hip[0] + j.neck[0]) / 2, my = (j.hip[1] + j.neck[1]) / 2;
  const dx = j.neck[0] - j.hip[0], dy = j.neck[1] - j.hip[1];
  const len = Math.hypot(dx, dy) || 1;
  const bend: Pt = [mx - (-dy / len) * j.c, my - (dx / len) * j.c];
  const waist = mid(j.hip, bend, 0.85);
  const chestTop = mid(bend, j.neck, 0.55);
  const shoulder = mid(j.neck, j.hip, 0.04);
  const neckTop = mid(j.neck, j.head, 0.45);
  return (
    <g>
      {far.leg}{far.arm}
      <path d={capsule(j.hip, waist, 20, 19)} className={cls('abs', false)} />
      <path d={capsule(waist, chestTop, 19, 23)} className={cls('chest', false)} />
      <path d={capsule(chestTop, j.neck, 23, 19)} className={cls('chest', false)} />
      <circle cx={j.hip[0]} cy={j.hip[1]} r={10} className={cls('glute', false)} />
      <path d={capsule(j.neck, neckTop, 8, 7)} className="fig-body" />
      <circle cx={j.head[0]} cy={j.head[1]} r={10.5} className="fig-body" />
      {near.leg}
      <circle cx={shoulder[0]} cy={shoulder[1]} r={7.5} className={`${cls('shoulder', false)} fig-outline-1`} />
      {near.arm}
    </g>
  );
}

function StaticProps({ anim, j0, jEnd }: { anim: Anim; j0: Joints; jEnd: Joints }) {
  const p = anim.props ?? [];
  const out: JSX.Element[] = [];
  const minY = (a: Joints) => Math.max(a.hip[1], a.neck[1]);
  if (p.includes('bench')) {
    // flat bench under the torso of the first frame (or under the hands for incline push-ups)
    const lying = Math.abs(anim.frames[0].t) >= 55 && anim.frames[0].t !== -58;
    const top = lying ? minY(j0) + 7 : Math.max(j0.w1[1], j0.w2[1]) + 5;
    const x1 = lying ? Math.min(j0.hip[0], j0.neck[0]) - 12 : Math.min(j0.w1[0], j0.w2[0]) - 22;
    const x2 = lying ? Math.max(j0.hip[0], j0.neck[0]) + 12 : Math.max(j0.w1[0], j0.w2[0]) + 22;
    out.push(<g key="bench" className="fig-prop-dim"><rect x={x1} y={top} width={x2 - x1} height="8" rx="4" /><line x1={x1 + 10} x2={x1 + 10} y1={top + 8} y2={GROUND} /><line x1={x2 - 10} x2={x2 - 10} y1={top + 8} y2={GROUND} /></g>);
  }
  if (p.includes('benchLow')) {
    // a low box: behind the hips (squat, bulgarian, dips) or under the free hand (row)
    const f = anim.frames[0];
    let cx: number, top: number;
    if (f.t >= 55) { cx = Math.max(j0.w2[0], j0.w1[0]) + 6; top = Math.max(j0.w2[1], j0.w1[1]) + 4; }
    else if (f.l2 < -30) { cx = Math.min(j0.f2[0], jEnd.f2[0]) - 6; top = Math.min(j0.f2[1], jEnd.f2[1]) + 5; }
    else if (f.a1 < 0 && f.l1 > 60) { cx = Math.min(j0.w1[0], j0.w2[0]) - 4; top = Math.max(j0.w1[1], j0.w2[1]) + 4; }
    else { cx = jEnd.hip[0] - 4; top = jEnd.hip[1] + 6; }
    const w = 46;
    out.push(<rect key="box" x={cx - w / 2} y={top} width={w} height={Math.max(8, GROUND - top)} rx="5" className="fig-prop-dim" />);
  }
  if (p.includes('pullbar')) {
    const y = Math.min(j0.w1[1], j0.w2[1]) - 3;
    const x = (j0.w1[0] + j0.w2[0]) / 2;
    out.push(<line key="pb" x1={x - 34} x2={x + 34} y1={y} y2={y} className="fig-prop" />);
    if (anim.anchor !== 'hand') out.push(<g key="pbp" className="fig-prop-dim"><line x1={x - 30} x2={x - 30} y1={y} y2={GROUND} /></g>);
  }
  if (p.includes('cable')) out.push(<g key="pulley" className="fig-prop-dim"><circle cx={j0.w1[0] + 4} cy="14" r="6" /></g>);
  return <>{out}</>;
}

function MovingProps({ anim, j }: { anim: Anim; j: Joints }) {
  const p = anim.props ?? [];
  const out: JSX.Element[] = [];
  const hands: Pt[] = [j.w1, j.w2];
  if (p.includes('db')) for (const [i, h] of hands.entries()) out.push(<g key={'db' + i} className={i === 0 ? 'fig-prop' : 'fig-prop-far'}><rect x={h[0] - 9} y={h[1] - 3.5} width="18" height="7" rx="3.5" /><rect x={h[0] - 11} y={h[1] - 7} width="6" height="14" rx="2" /><rect x={h[0] + 5} y={h[1] - 7} width="6" height="14" rx="2" /></g>);
  if (p.includes('bar')) out.push(<g key="bar" className="fig-prop"><circle cx={j.w1[0]} cy={j.w1[1]} r="13" className="fig-plate" /><circle cx={j.w1[0]} cy={j.w1[1]} r="3" /></g>);
  if (p.includes('barBack')) out.push(<g key="bb" className="fig-prop"><circle cx={j.neck[0] - 2} cy={j.neck[1] - 1} r="13" className="fig-plate" /><circle cx={j.neck[0] - 2} cy={j.neck[1] - 1} r="3" /></g>);
  if (p.includes('kb')) { const m: Pt = [(j.w1[0] + j.w2[0]) / 2, (j.w1[1] + j.w2[1]) / 2]; out.push(<g key="kb" className="fig-prop"><circle cx={m[0]} cy={m[1] + 11} r="9" /><path d={`M${m[0] - 6} ${m[1] + 5} Q${m[0]} ${m[1] - 6} ${m[0] + 6} ${m[1] + 5}`} fill="none" className="fig-handle" /></g>); }
  if (p.includes('plate')) { const f: Pt = [(j.f1[0] + j.f2[0]) / 2, (j.f1[1] + j.f2[1]) / 2]; const d = Math.atan2(f[1] - j.k1[1], f[0] - j.k1[0]); const nx = -Math.sin(d) * 16, ny = Math.cos(d) * 16; out.push(<line key="pl" x1={f[0] + nx} y1={f[1] + ny} x2={f[0] - nx} y2={f[1] - ny} className="fig-cable-strong" />); }
  if (p.includes('cable')) out.push(<line key="cb" x1={j.w1[0] + 4} y1="14" x2={j.w1[0]} y2={j.w1[1]} className="fig-cable" />);
  if (p.includes('band')) for (const [i, h] of hands.entries()) out.push(<line key={'bd' + i} x1={(j.f1[0] + j.f2[0]) / 2} y1={GROUND - 2} x2={h[0]} y2={h[1]} className="fig-cable" />);
  if (p.includes('bandFwd')) out.push(<g key="bf"><line x1="184" y1={j.w1[1] - 2} x2={j.w1[0]} y2={j.w1[1]} className="fig-cable" /><circle cx="186" cy={j.w1[1] - 2} r="3.5" className="fig-prop" /></g>);
  if (p.includes('rope')) {
    const h = j.w1; const amp = 10 * Math.sin((h[1] + h[0]) / 6);
    out.push(<path key="rp" d={`M${h[0]} ${h[1]} q14 ${-12 - amp} 28 0 t28 0 t28 0`} fill="none" className="fig-cable-strong" />);
  }
  if (p.includes('jumprope')) {
    const cx = (j.w1[0] + j.w2[0]) / 2; const top = j.head[1] - 22; const bot = Math.max(j.f1[1], j.f2[1]) + 4;
    out.push(<path key="jr" d={`M${j.w2[0]} ${j.w2[1]} C${j.w2[0] - 30} ${top} ${j.w1[0] + 30} ${top} ${j.w1[0]} ${j.w1[1]}`} fill="none" className="fig-cable" opacity={bot > 0 ? 1 : 0} data-cx={cx} />);
  }
  return <>{out}</>;
}
