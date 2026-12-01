// Vector exercise figures. Each pose is a set of joint angles (degrees) solved
// with forward kinematics, so the motion between poses is natural. Angles of
// limbs are absolute: 0 points down, 90 points right (forward), 180 points up.
// Torso angle: 0 upright, 90 lying with the head to the right, -90 head left.

export interface Pose {
  t: number;                 // torso
  a1: number; b1: number;    // near upper arm, forearm
  a2: number; b2: number;    // far upper arm, forearm
  l1: number; s1: number;    // near thigh, shin
  l2: number; s2: number;    // far thigh, shin
  dy?: number;               // extra vertical offset (jumps, heel raise)
  c?: number;                // torso curvature (cat/cow)
}

export type Prop =
  | 'db' | 'kb' | 'plate' | 'bar' | 'barBack' | 'bench' | 'benchLow' | 'pullbar' | 'cable' | 'band' | 'bandFwd' | 'rope' | 'jumprope' | 'mat';

export interface Anim { frames: Pose[]; props?: Prop[]; front?: boolean; anchor?: 'foot' | 'hand'; }

const P = (t: number, a1: number, b1: number, a2: number, b2: number, l1: number, s1: number, l2: number, s2: number, extra: Partial<Pose> = {}): Pose =>
  ({ t, a1, b1, a2, b2, l1, s1, l2, s2, ...extra });

const STAND_DOWN = P(0, 2, 2, -2, -2, 3, 2, -3, -2);
const SQUAT_ARMS = P(0, 88, 90, 80, 84, 3, 2, -3, -2);
const SQUAT_LOW = P(36, 92, 94, 86, 88, 86, -26, 80, -30);
const HINGE = P(72, 4, 2, -2, -4, 12, 2, 8, -2);
const HIGH_PLANK = P(-66, 0, 0, -4, -2, 66, 66, 65, 65);
const LOW_PUSH = P(-80, 100, -10, 96, -12, 80, 80, 79, 79);
const QUAD = P(-90, 0, 0, -6, -4, 0, 90, -4, 88);

export const FIGURES: Record<string, Anim> = {
  agachar: { frames: [SQUAT_ARMS, SQUAT_LOW] },
  agacharBanco: { frames: [SQUAT_ARMS, P(30, 92, 94, 86, 88, 90, -6, 86, -10)], props: ['benchLow'] },
  agacharGoblet: { frames: [P(0, 18, 168, 14, 164, 3, 2, -3, -2), P(30, 40, 190, 36, 186, 86, -26, 80, -30)], props: ['db'] },
  agacharBarra: { frames: [P(0, -40, 160, -44, 156, 3, 2, -3, -2), P(34, -20, 170, -24, 166, 86, -26, 80, -30)], props: ['barBack'] },
  legPress: { frames: [P(-62, 40, 70, 36, 66, 160, 70, 156, 66), P(-62, 40, 70, 36, 66, 122, 122, 118, 118)], props: ['bench', 'plate'] },
  agacharSalto: { frames: [SQUAT_LOW, P(0, 170, 175, 164, 170, 0, -6, -6, -12, { dy: -22 })] },
  avancar: { frames: [STAND_DOWN, P(0, 4, 2, -4, -2, 82, 0, -24, -88)] },
  bulgaro: { frames: [P(0, 2, 2, -2, -2, 22, 0, -40, -95), P(4, 4, 2, -2, -2, 80, 4, -10, -100)], props: ['benchLow'] },
  ponte: { frames: [P(-90, 92, 92, 88, 88, 128, -10, 124, -12), P(-112, 92, 92, 88, 88, 96, -12, 92, -14)] },
  dobradica: { frames: [STAND_DOWN, HINGE] },
  stiff: { frames: [STAND_DOWN, HINGE], props: ['db'] },
  terra: { frames: [P(4, 2, 2, -2, -2, 4, 2, 0, -2), P(58, 4, 4, 0, 0, 60, -14, 56, -18)], props: ['bar'] },
  swing: { frames: [P(66, -24, -30, -28, -34, 34, -6, 30, -8), P(-4, 92, 94, 88, 90, 2, 0, -2, -2)], props: ['kb'] },
  flexora: { frames: [P(-90, -150, -120, -146, -116, 90, 90, 88, 88), P(-90, -150, -120, -146, -116, 90, -10, 88, -6)], props: ['bench'] },
  panturrilha: { frames: [STAND_DOWN, { ...STAND_DOWN, dy: -9 }] },
  flexao: { frames: [HIGH_PLANK, LOW_PUSH] },
  flexaoInclinada: { frames: [P(-58, 30, 30, 26, 26, 122, 122, 120, 120), P(-66, 82, -4, 78, -6, 114, 114, 112, 112)], props: ['bench'] },
  supino: { frames: [P(-90, 178, 180, 174, 176, 96, 0, 92, -2), P(-90, 64, 170, 60, 166, 96, 0, 92, -2)], props: ['bench', 'db'] },
  supinoBarra: { frames: [P(-90, 178, 180, 174, 176, 96, 0, 92, -2), P(-90, 64, 170, 60, 166, 96, 0, 92, -2)], props: ['bench', 'bar'] },
  desenvolvimento: { frames: [P(0, 34, 172, 30, 168, 3, 2, -3, -2), P(0, 176, 178, 172, 174, 3, 2, -3, -2)], props: ['db'] },
  desenvolvimentoElastico: { frames: [P(0, 34, 172, 30, 168, 3, 2, -3, -2), P(0, 176, 178, 172, 174, 3, 2, -3, -2)], props: ['band'] },
  mergulho: { frames: [P(-4, -24, -6, -28, -8, 84, 12, 80, 10), P(-6, -100, -10, -104, -12, 64, 30, 60, 28)], props: ['benchLow'] },
  triceps: { frames: [P(6, 6, 150, 2, 146, 3, 2, -3, -2), P(6, 6, 6, 2, 2, 3, 2, -3, -2)], props: ['cable'] },
  remada: { frames: [P(70, 2, 0, -14, -10, 12, 2, 8, -2), P(70, -84, -6, -14, -10, 12, 2, 8, -2)], props: ['db', 'benchLow'] },
  remadaElastico: { frames: [P(0, 88, 90, 84, 86, 3, 2, -3, -2), P(0, -24, 82, -28, 78, 3, 2, -3, -2)], props: ['bandFwd'] },
  remadaInvertida: { frames: [P(-62, 178, 178, 174, 174, 62, 62, 60, 60), P(-52, 124, 204, 120, 200, 52, 52, 50, 50)], props: ['pullbar'] },
  puxada: { frames: [P(-4, 174, 178, 170, 174, 92, 2, 88, 0), P(-8, 24, 168, 20, 164, 92, 2, 88, 0)], props: ['cable'] },
  barraFixa: { frames: [P(0, 176, 178, 172, 174, -10, -40, -14, -44), P(0, 22, 168, 18, 164, -10, -40, -14, -44)], props: ['pullbar'], anchor: 'hand' },
  rosca: { frames: [STAND_DOWN, P(0, 6, 150, 2, 146, 3, 2, -3, -2)], props: ['db'] },
  roscaElastico: { frames: [STAND_DOWN, P(0, 6, 150, 2, 146, 3, 2, -3, -2)], props: ['band'] },
  prancha: { frames: [P(-78, 0, -90, -4, -94, 78, 78, 77, 77), P(-76, 0, -90, -4, -94, 76, 76, 75, 75)] },
  deadbug: { frames: [P(-90, 180, 180, 176, 176, 180, 90, 176, 88), P(-90, 252, 254, 176, 176, 180, 90, 96, 96)] },
  perdigueiro: { frames: [QUAD, P(-90, -90, -90, -6, -4, 0, 90, 90, 90)] },
  abdominal: { frames: [P(-90, 96, 96, 92, 92, 150, 12, 146, 10), P(-58, 112, 112, 108, 108, 150, 12, 146, 10)] },
  elevacaoPernas: { frames: [P(-90, 92, 92, 88, 88, 96, 96, 94, 94), P(-90, 92, 92, 88, 88, 178, 178, 176, 176)] },
  polichinelo: { front: true, frames: [P(0, 16, 12, -16, -12, 4, 2, -4, -2), P(0, 150, 168, -150, -168, 24, 18, -24, -18, { dy: -6 })] },
  passoLateral: { front: true, frames: [P(0, 16, 12, -16, -12, 4, 2, -4, -2), P(0, 150, 168, -150, -168, 4, 2, -28, -24)] },
  corrida: { frames: [P(4, -40, 70, 44, 130, 84, 2, -8, -20), P(4, 44, 130, -40, 70, -8, -20, 84, 2)] },
  escalador: { frames: [P(-66, 0, 0, -4, -2, -40, 50, 66, 66), P(-66, 0, 0, -4, -2, 66, 66, -40, 50)] },
  burpee: { frames: [STAND_DOWN, P(40, 40, 10, 36, 6, 90, -30, 86, -34), HIGH_PLANK, P(0, 168, 172, 162, 168, 0, -6, -6, -12, { dy: -18 })] },
  corda: { frames: [P(16, 64, 90, 58, 84, 38, -18, 34, -22), P(16, 98, 100, 92, 96, 38, -18, 34, -22)], props: ['rope'] },
  pularCorda: { frames: [P(0, 30, 70, -30, -70, 3, 2, -3, -2), P(0, 30, 70, -30, -70, 3, 2, -3, -2, { dy: -10 })], props: ['jumprope'], front: true },
  gato: { frames: [{ ...QUAD, c: -14 }, { ...QUAD, c: 10 }] },
  quadril9090: { frames: [P(0, 8, 8, 4, 4, 78, -4, -4, -90), P(-10, 8, 8, 4, 4, 98, 12, -32, -100)] },
  aberturaToracica: { front: true, frames: [P(0, 70, 90, -70, -90, 4, 2, -4, -2), P(0, 100, 100, -100, -100, 4, 2, -4, -2)] },
  alongarPosterior: { frames: [STAND_DOWN, P(44, 36, 36, 32, 32, 40, 40, -4, -4)] }
};

/** Which figure each exercise uses. */
export const EXERCISE_FIGURE: Record<string, string> = {
  'agachamento-livre': 'agachar', 'agachamento-caixa': 'agacharBanco', 'agachamento-goblet': 'agacharGoblet', 'agachamento-barra': 'agacharBarra',
  'leg-press': 'legPress', 'avanco': 'avancar', 'afundo-bulgaro': 'bulgaro', 'ponte-gluteo': 'ponte', 'stiff-halteres': 'stiff',
  'kettlebell-swing': 'swing', 'levantamento-terra': 'terra', 'mesa-flexora': 'flexora', 'panturrilha': 'panturrilha',
  'flexao-inclinada': 'flexaoInclinada', 'flexao': 'flexao', 'supino-halteres': 'supino', 'supino-barra': 'supinoBarra',
  'desenvolvimento-halteres': 'desenvolvimento', 'desenvolvimento-elastico': 'desenvolvimentoElastico', 'mergulho-banco': 'mergulho',
  'triceps-polia': 'triceps', 'remada-halter': 'remada', 'remada-elastico': 'remadaElastico', 'remada-australiana': 'remadaInvertida',
  'puxada-frente': 'puxada', 'barra-fixa': 'barraFixa', 'rosca-halteres': 'rosca', 'rosca-elastico': 'roscaElastico',
  'prancha': 'prancha', 'prancha-lateral': 'prancha', 'dead-bug': 'deadbug', 'bird-dog': 'perdigueiro', 'abdominal-crunch': 'abdominal',
  'elevacao-pernas': 'elevacaoPernas', 'polichinelo': 'polichinelo', 'polichinelo-sem-salto': 'passoLateral', 'marcha-joelhos': 'corrida',
  'corrida-lugar': 'corrida', 'escalador': 'escalador', 'burpee': 'burpee', 'corda-naval': 'corda', 'pular-corda': 'pularCorda',
  'agachamento-salto': 'agacharSalto', 'gato-camelo': 'gato', 'mobilidade-quadril': 'quadril9090', 'alongamento-peito': 'aberturaToracica',
  'alongamento-posterior': 'alongarPosterior'
};

// ---------------- Kinematics ----------------
export const L = { torso: 50, head: 17, ua: 27, fa: 25, th: 38, sh: 38 };
export type Pt = [number, number];
export interface Joints { head: Pt; neck: Pt; hip: Pt; e1: Pt; w1: Pt; e2: Pt; w2: Pt; k1: Pt; f1: Pt; k2: Pt; f2: Pt; c: number; }

const rad = (d: number) => (d * Math.PI) / 180;
const limb = (o: Pt, ang: number, len: number): Pt => [o[0] + Math.sin(rad(ang)) * len, o[1] + Math.cos(rad(ang)) * len];

export function solve(p: Pose): Joints {
  const hip: Pt = [0, 0];
  const neck: Pt = [Math.sin(rad(p.t)) * L.torso, -Math.cos(rad(p.t)) * L.torso];
  const head: Pt = [neck[0] + Math.sin(rad(p.t)) * L.head, neck[1] - Math.cos(rad(p.t)) * L.head];
  const e1 = limb(neck, p.a1, L.ua), w1 = limb(e1, p.b1, L.fa);
  const e2 = limb(neck, p.a2, L.ua), w2 = limb(e2, p.b2, L.fa);
  const k1 = limb(hip, p.l1, L.th), f1 = limb(k1, p.s1, L.sh);
  const k2 = limb(hip, p.l2, L.th), f2 = limb(k2, p.s2, L.sh);
  return { head, neck, hip, e1, w1, e2, w2, k1, f1, k2, f2, c: p.c ?? 0 };
}

export const GROUND = 176;
const HEAD_R = 10.5;

/** Places solved joints in the 200x200 box: grounded on the lowest point, anchored on the first frame. */
export function place(j: Joints, offset: Pt): Joints {
  const m = (q: Pt): Pt => [q[0] + offset[0], q[1] + offset[1]];
  return { head: m(j.head), neck: m(j.neck), hip: m(j.hip), e1: m(j.e1), w1: m(j.w1), e2: m(j.e2), w2: m(j.w2), k1: m(j.k1), f1: m(j.f1), k2: m(j.k2), f2: m(j.f2), c: j.c };
}

function anchorX(anim: Anim, p: Pose, j: Joints): number {
  if (anim.anchor === 'hand') return (j.w1[0] + j.w2[0]) / 2;
  if (Math.abs(p.t) >= 55) return j.neck[0];
  return (j.f1[0] + j.f2[0]) / 2;
}

function lowestY(j: Joints) {
  const pts = [j.w1, j.w2, j.f1, j.f2, j.k1, j.k2, j.hip, j.e1, j.e2, j.neck];
  return Math.max(...pts.map((q) => q[1]), j.head[1] + HEAD_R - 5);
}

/** Offsets that keep the figure centred on the first frame and grounded (or hanging) on every frame. */
export function makeOffsets(anim: Anim) {
  const p0 = anim.frames[0];
  const j0 = solve(p0);
  // centre using the union of all frames so wide poses never leave the box
  let minX = Infinity, maxX = -Infinity;
  for (const f of anim.frames) {
    const j = solve(f);
    const dx = anchorX(anim, p0, j0) - anchorX(anim, f, j);
    for (const q of [j.w1, j.w2, j.f1, j.f2, j.k1, j.k2, j.hip, j.e1, j.e2, j.neck, j.head]) { minX = Math.min(minX, q[0] + dx); maxX = Math.max(maxX, q[0] + dx); }
  }
  const ref = anchorX(anim, p0, j0) + (100 - (minX + maxX) / 2);
  return (p: Pose, j: Joints): Pt => {
    const ox = ref - anchorX(anim, p, j);
    if (anim.anchor === 'hand') return [ox, 34 - Math.min(j.w1[1], j.w2[1])];
    return [ox, GROUND - 5 - lowestY(j) + (p.dy ?? 0)];
  };
}

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function blend(a: Pose, b: Pose, t: number): Pose {
  const k = ease(t);
  const keys = ['t', 'a1', 'b1', 'a2', 'b2', 'l1', 's1', 'l2', 's2'] as const;
  const out = { ...a } as Pose;
  for (const key of keys) out[key] = lerp(a[key], b[key], k);
  out.dy = lerp(a.dy ?? 0, b.dy ?? 0, k);
  out.c = lerp(a.c ?? 0, b.c ?? 0, k);
  return out;
}

/** Square view box that contains every frame of the animation. */
export function viewBoxFor(anim: Anim, offs: (p: Pose, j: Joints) => Pt): { x: number; y: number; size: number } {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = GROUND;
  for (const f of anim.frames) {
    const sj = solve(f);
    const j = place(sj, offs(f, sj));
    for (const q of [j.w1, j.w2, j.f1, j.f2, j.k1, j.k2, j.hip, j.e1, j.e2, j.neck]) { minX = Math.min(minX, q[0]); maxX = Math.max(maxX, q[0]); minY = Math.min(minY, q[1]); maxY = Math.max(maxY, q[1]); }
    minX = Math.min(minX, j.head[0] - HEAD_R); maxX = Math.max(maxX, j.head[0] + HEAD_R); minY = Math.min(minY, j.head[1] - HEAD_R);
  }
  const pad = 20;
  const w = maxX - minX + pad * 2, h = maxY - minY + pad * 2;
  const size = Math.max(150, w, h);
  return { x: (minX + maxX) / 2 - size / 2, y: maxY + pad * 0.6 - size, size };
}
