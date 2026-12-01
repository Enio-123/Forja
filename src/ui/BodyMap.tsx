import type { Muscle } from '../lib/types';

type Shape = { m: Muscle | null; el: 'e' | 'r' | 'p'; a: number[] | string };
const sym = (cx: number, rest: number[], m: Muscle | null): Shape[] => [
  { m, el: 'e', a: [cx, ...rest] }, { m, el: 'e', a: [100 - cx, ...rest] }
];

const BASE: Shape[] = [
  { m: null, el: 'e', a: [50, 16, 10, 12] },
  { m: null, el: 'r', a: [45, 26, 10, 9, 3] },
  ...sym(22, [84, 4.5, 12], null),
  ...sym(20.5, [100, 3.6, 4.2], null),
  { m: null, el: 'p', a: 'M36 92 Q50 98 64 92 L66 106 Q50 112 34 106 Z' },
  ...sym(43, [150, 5, 4], null),
  ...sym(44, [194, 6, 3.5], null)
];

const FRONT: Shape[] = [
  ...sym(31, [42, 8.5, 7.5], 'ombros'),
  { m: 'peito', el: 'p', a: 'M36 38 Q43 35 49.2 37 L49.2 55 Q42 58 36 52 Z' },
  { m: 'peito', el: 'p', a: 'M64 38 Q57 35 50.8 37 L50.8 55 Q58 58 64 52 Z' },
  { m: 'core', el: 'r', a: [41.5, 58, 17, 33, 4] },
  { m: 'core', el: 'p', a: 'M35 58 L40 59 L40 90 L36 88 Q33 74 35 58 Z' },
  { m: 'core', el: 'p', a: 'M65 58 L60 59 L60 90 L64 88 Q67 74 65 58 Z' },
  ...sym(26, [60, 5.2, 11], 'biceps'),
  ...sym(42.5, [126, 8, 22], 'quadriceps'),
  ...sym(43, [172, 5.4, 16], 'panturrilha')
];

const BACK: Shape[] = [
  { m: 'costas', el: 'p', a: 'M50 28 L61 38 L50 52 L39 38 Z' },
  ...sym(31, [42, 8.5, 7.5], 'ombros'),
  { m: 'costas', el: 'p', a: 'M37 46 L48.8 54 L48.8 80 Q40 78 36 66 Z' },
  { m: 'costas', el: 'p', a: 'M63 46 L51.2 54 L51.2 80 Q60 78 64 66 Z' },
  { m: 'costas', el: 'r', a: [42.5, 82, 15, 10, 3] },
  ...sym(26, [60, 5.2, 11], 'triceps'),
  ...sym(43, [103, 8.5, 9], 'gluteos'),
  ...sym(42.5, [134, 7.6, 19], 'posterior'),
  ...sym(43, [169, 6, 14], 'panturrilha')
];

function fill(m: Muscle | null, primary: Muscle[], secondary: Muscle[], whole: boolean) {
  if (!m) return 'bm-base';
  if (primary.includes(m)) return 'bm-hl';
  if (secondary.includes(m) || whole) return 'bm-hl2';
  return 'bm-off';
}

function Silhouette({ shapes, primary, secondary, whole, label }: { shapes: Shape[]; primary: Muscle[]; secondary: Muscle[]; whole: boolean; label: string }) {
  return (
    <figure style={{ margin: 0, display: 'grid', justifyItems: 'center', gap: 6 }}>
      <svg viewBox="0 0 100 205" width="104" height="213" aria-hidden="true">
        {[...BASE, ...shapes].map((s, i) => {
          const c = fill(s.m, primary, secondary, whole);
          if (s.el === 'e') { const [cx, cy, rx, ry] = s.a as number[]; return <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} className={c} />; }
          if (s.el === 'r') { const [x, y, w, h, r] = s.a as number[]; return <rect key={i} x={x} y={y} width={w} height={h} rx={r} className={c} />; }
          return <path key={i} d={s.a as string} className={c} />;
        })}
      </svg>
      <figcaption className="tiny muted">{label}</figcaption>
    </figure>
  );
}

export function BodyMap({ muscles }: { muscles: Muscle[] }) {
  const whole = muscles.includes('corpo_todo');
  const list = muscles.filter((m) => m !== 'corpo_todo');
  const primary = list.slice(0, 1);
  const secondary = list.slice(1);
  return (
    <div className="row" style={{ justifyContent: 'center', gap: 28, alignItems: 'flex-start' }}>
      <Silhouette shapes={FRONT} primary={primary} secondary={secondary} whole={whole} label="Frente" />
      <Silhouette shapes={BACK} primary={primary} secondary={secondary} whole={whole} label="Costas" />
    </div>
  );
}
