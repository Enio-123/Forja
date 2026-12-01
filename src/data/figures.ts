// Exercise figures. Each pose is a set of joint angles (degrees) solved with
// forward kinematics, so the motion between poses is natural; src/render turns
// them into a 3D body drawn with characters. Angles of limbs are absolute:
// 0 points down, 90 points right (forward), 180 points up.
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
  | 'db' | 'kb' | 'plate' | 'bar' | 'barBack' | 'bench' | 'benchLow' | 'pullbar' | 'cable' | 'band' | 'bandFwd' | 'rope' | 'jumprope' | 'mat' | 'seat';

export interface Anim {
  frames: Pose[];
  props?: Prop[];
  front?: boolean;           // limbs move in the frontal plane (seen from the front)
  anchor?: 'foot' | 'hand' | 'toe'; // 'hand': hangs from the hands; 'toe': pivots on the toes (planks)
  facing?: 1 | -1;           // -1: lying face down / facing back (chest direction flipped)
  tiptoe?: boolean;          // raised frames keep the toes on the floor
  roll?: number;             // whole body rotated around the depth axis (side plank)
  support?: boolean;         // the hands carry weight: palms flat on the surface
  cam?: [number, number];    // camera yaw and pitch, when the automatic choice is not the clearest
  still?: number;            // key pose shown while paused (default: the end of the movement)
}

const P = (t: number, a1: number, b1: number, a2: number, b2: number, l1: number, s1: number, l2: number, s2: number, extra: Partial<Pose> = {}): Pose =>
  ({ t, a1, b1, a2, b2, l1, s1, l2, s2, ...extra });

const STAND_DOWN = P(0, 2, 2, -2, -2, 3, 2, -3, -2);
const SQUAT_ARMS = P(0, 88, 90, 80, 84, 3, 2, -3, -2);
const SQUAT_LOW = P(36, 92, 94, 86, 88, 86, -26, 80, -30);
const HINGE = P(72, 4, 2, -2, -4, 12, 2, 8, -2);
// planks: body straight, pivoting on the toes, hands fixed on the floor (solved with 2-link IK)
const HIGH_PLANK = P(-70, 0, 0, 0, 0, 70, 70, 70, 70);
const LOW_PUSH = P(-87, 98.3, -32.5, 98.3, -32.5, 87, 87, 87, 87);
const QUAD = P(-90, 0, 0, -6, -4, 0, 90, -4, 88);

export const FIGURES: Record<string, Anim> = {
  agachar: { frames: [SQUAT_ARMS, SQUAT_LOW] },
  agacharBanco: { frames: [SQUAT_ARMS, P(30, 92, 94, 86, 88, 90, -6, 86, -10)], props: ['benchLow'] },
  agacharGoblet: { frames: [P(0, 18, 168, 14, 164, 3, 2, -3, -2), P(30, 40, 190, 36, 186, 86, -26, 80, -30)], props: ['db'] },
  agacharBarra: { frames: [P(0, -40, 160, -44, 156, 3, 2, -3, -2), P(34, -20, 170, -24, 166, 86, -26, 80, -30)], props: ['barBack'] },
  legPress: { frames: [P(-62, 40, 70, 36, 66, 160, 70, 156, 66), P(-62, 40, 70, 36, 66, 122, 122, 118, 118)], props: ['bench', 'plate'] },
  agacharSalto: { still: 0, frames: [SQUAT_LOW, P(0, 170, 175, 164, 170, 0, -6, -6, -12, { dy: -22 })] },
  avancar: { frames: [STAND_DOWN, P(0, 4, 2, -4, -2, 82, 0, -24, -88)] },
  bulgaro: { frames: [P(0, 2, 2, -2, -2, 22, 0, -40, -95), P(4, 4, 2, -2, -2, 80, 4, -10, -100)], props: ['benchLow'] },
  ponte: { frames: [P(-90, 92, 92, 88, 88, 128, -10, 124, -12), P(-112, 92, 92, 88, 88, 96, -12, 92, -14)] },
  dobradica: { frames: [STAND_DOWN, HINGE] },
  stiff: { frames: [STAND_DOWN, HINGE], props: ['db'] },
  terra: { frames: [P(4, 2, 2, -2, -2, 4, 2, 0, -2), P(58, 4, 4, 0, 0, 60, -14, 56, -18)], props: ['bar'] },
  swing: { frames: [P(66, -24, -30, -28, -34, 34, -6, 30, -8), P(-4, 92, 94, 88, 90, 2, 0, -2, -2)], props: ['kb'] },
  flexora: { facing: -1, frames: [P(-90, -58, -14, -54, -10, 90, 90, 88, 88), P(-90, -58, -14, -54, -10, 90, 196, 88, 192)], props: ['bench'] },
  panturrilha: { tiptoe: true, frames: [STAND_DOWN, { ...STAND_DOWN, dy: -9 }] },
  flexao: { facing: -1, anchor: 'toe', support: true, frames: [HIGH_PLANK, LOW_PUSH] },
  flexaoInclinada: { facing: -1, anchor: 'toe', support: true, frames: [P(-52, 0, 0, 0, 0, 52, 52, 52, 52), P(-64, 72.9, -19.4, 72.9, -19.4, 64, 64, 64, 64)], props: ['bench'] },
  supino: { frames: [P(-90, 178, 180, 174, 176, 96, 0, 92, -2), P(-90, 64, 170, 60, 166, 96, 0, 92, -2)], props: ['bench', 'db'] },
  supinoBarra: { frames: [P(-90, 178, 180, 174, 176, 96, 0, 92, -2), P(-90, 64, 170, 60, 166, 96, 0, 92, -2)], props: ['bench', 'bar'] },
  desenvolvimento: { front: true, frames: [P(0, 84, 176, -84, -176, 4, 2, -4, -2), P(0, 166, 174, -166, -174, 4, 2, -4, -2)], props: ['db'] },
  desenvolvimentoElastico: { front: true, frames: [P(0, 84, 176, -84, -176, 4, 2, -4, -2), P(0, 166, 174, -166, -174, 4, 2, -4, -2)], props: ['band'] },
  mergulho: { frames: [P(-4, -24, -6, -28, -8, 84, 12, 80, 10), P(-6, -100, -10, -104, -12, 64, 30, 60, 28)], props: ['benchLow'] },
  triceps: { frames: [P(6, 6, 150, 2, 146, 3, 2, -3, -2), P(6, 6, 6, 2, 2, 3, 2, -3, -2)], props: ['cable'] },
  remada: { cam: [-40, 26], frames: [P(70, 2, 0, -14, -10, 12, 2, 8, -2), P(70, -84, -6, -14, -10, 12, 2, 8, -2)], props: ['db', 'benchLow'] },
  remadaElastico: { frames: [P(0, 88, 90, 84, 86, 3, 2, -3, -2), P(0, -24, 82, -28, 78, 3, 2, -3, -2)], props: ['bandFwd'] },
  remadaInvertida: { anchor: 'foot', frames: [P(-62, 152, 152, 152, 152, 62, 62, 62, 62), P(-50, 96.5, -148.5, 96.5, -148.5, 50, 50, 50, 50)], props: ['pullbar'] },
  puxada: { props: ['cable', 'seat'], frames: [P(-4, 174, 178, 170, 174, 92, 2, 88, 0), P(-8, 24, 168, 20, 164, 92, 2, 88, 0)] },
  barraFixa: { frames: [P(0, 176, 178, 172, 174, -10, -40, -14, -44), P(0, 22, 168, 18, 164, -10, -40, -14, -44)], props: ['pullbar'], anchor: 'hand' },
  rosca: { frames: [STAND_DOWN, P(0, 6, 150, 2, 146, 3, 2, -3, -2)], props: ['db'] },
  roscaElastico: { frames: [STAND_DOWN, P(0, 6, 150, 2, 146, 3, 2, -3, -2)], props: ['band'] },
  pranchaLateral: { front: true, roll: 72, frames: [P(0, 72, 72, -30, -24, 2, 1, -2, -1), P(0, 72, 72, -108, -108, 2, 1, -2, -1)] },
  prancha: { facing: -1, frames: [P(-78, 0, -90, -4, -94, 78, 78, 77, 77), P(-76, 0, -90, -4, -94, 76, 76, 75, 75)] },
  deadbug: { frames: [P(-90, 180, 180, 176, 176, 180, 90, 176, 88), P(-90, 252, 254, 176, 176, 180, 90, 96, 96)] },
  perdigueiro: { facing: -1, support: true, frames: [QUAD, P(-90, -90, -90, -6, -4, 0, 90, 90, 90)] },
  abdominal: { frames: [P(-90, 96, 96, 92, 92, 150, 12, 146, 10), P(-58, 112, 112, 108, 108, 150, 12, 146, 10)] },
  elevacaoPernas: { frames: [P(-90, 92, 92, 88, 88, 96, 96, 94, 94), P(-90, 92, 92, 88, 88, 178, 178, 176, 176)] },
  polichinelo: { front: true, frames: [P(0, 16, 12, -16, -12, 4, 2, -4, -2), P(0, 150, 168, -150, -168, 24, 18, -24, -18, { dy: -6 })] },
  passoLateral: { front: true, frames: [P(0, 16, 12, -16, -12, 4, 2, -4, -2), P(0, 150, 168, -150, -168, 4, 2, -28, -24)] },
  corrida: { frames: [P(4, -40, 70, 44, 130, 84, 2, -8, -20), P(4, 44, 130, -40, 70, -8, -20, 84, 2)] },
  escalador: { facing: -1, anchor: 'toe', support: true, frames: [P(-70, 0, 0, 0, 0, -36, 56, 70, 70), P(-70, 0, 0, 0, 0, 70, 70, -36, 56)] },
  burpee: { still: 2, frames: [STAND_DOWN, P(40, 40, 10, 36, 6, 90, -30, 86, -34), P(70, 0, 0, 0, 0, -70, -70, -70, -70), P(0, 168, 172, 162, 168, 0, -6, -6, -12, { dy: -18 })] },
  corda: { frames: [P(16, 64, 90, 58, 84, 38, -18, 34, -22), P(16, 98, 100, 92, 96, 38, -18, 34, -22)], props: ['rope'] },
  pularCorda: { frames: [P(0, 30, 70, -30, -70, 3, 2, -3, -2), P(0, 30, 70, -30, -70, 3, 2, -3, -2, { dy: -10 })], props: ['jumprope'], front: true },
  gato: { facing: -1, support: true, frames: [{ ...QUAD, c: -14 }, { ...QUAD, c: 10 }] },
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
  'prancha': 'prancha', 'prancha-lateral': 'pranchaLateral', 'dead-bug': 'deadbug', 'bird-dog': 'perdigueiro', 'abdominal-crunch': 'abdominal',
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

// ---------------- Timing ----------------

export const HOLD = 380, MOVE = 950;

/** Pose at a time (ms): two-frame moves go there and back, longer sequences loop. */
export function poseAt(anim: Anim, ms: number): Pose {
  const n = anim.frames.length;
  if (n === 1) return anim.frames[0];
  const seg = HOLD + MOVE;
  const total = seg * (n === 2 ? 2 : n);
  const t = ((Math.max(0, ms) % total) + total) % total;
  const i = Math.floor(t / seg);
  const local = t - i * seg;
  const from = n === 2 ? i % 2 : i;
  const to = n === 2 ? (i + 1) % 2 : (i + 1) % n;
  if (local < HOLD) return anim.frames[from];
  return blend(anim.frames[from], anim.frames[to], (local - HOLD) / MOVE);
}

/** Time (ms) at which a paused figure rests: the middle of the hold on its still pose. */
export const stillMs = (anim: Anim) => (anim.still ?? (anim.frames.length > 1 ? 1 : 0)) * (HOLD + MOVE) + HOLD / 2;

/** Length of one full cycle (ms). */
export const cycleMs = (anim: Anim) => (HOLD + MOVE) * (anim.frames.length === 2 ? 2 : anim.frames.length);
