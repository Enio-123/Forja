// Builds the 3D body (and the equipment around it) for one pose. The body is a
// set of ellipsoids shaped like an anatomical mannequin; the poses come from the
// joint angles in data/figures.ts, so every exercise keeps its tested motion.

import { solve, type Anim, type Pose, type Pt } from '../data/figures';
import { add, cross, dot, len, lerp, madd, mul, norm, perp, rotX, sub, type V3 } from './vec';

export const MAT_BODY = 0, MAT_METAL = 1, MAT_MATTE = 2, MAT_CORD = 3;

/** Body regions. Each one maps to a muscle by the side of the surface that is hit (engine.muscleAt). */
export const RG_NONE = 0, RG_CHEST = 1, RG_ABS = 2, RG_PELVIS = 3, RG_PEC = 4, RG_GLUTE = 5, RG_TRAPS = 6,
  RG_DELT = 7, RG_UPPERARM = 8, RG_FOREARM = 9, RG_THIGH = 10, RG_CALF = 11, RG_SHIN = 12;

export interface Ell { k: 0; c: V3; ax: [V3, V3, V3]; r: V3; mat: number; rg: number; ant: V3; foot?: boolean }
export interface Cap { k: 1; a: V3; b: V3; r: number; mat: number; rg: number; ant: V3 }
export interface Box { k: 2; lo: V3; hi: V3; mat: number; rg: number; ant: V3 }
export type Solid = Ell | Cap | Box;
export interface Line { a: V3; b: V3; mat: number }

export interface Joints3 {
  hip: V3; neck: V3; head: V3; U: V3; F: V3;
  sh: [V3, V3]; el: [V3, V3]; wr: [V3, V3]; grip: [V3, V3]; fa: [V3, V3];
  kn: [V3, V3]; an: [V3, V3]; toe: [V3, V3]; shin: [V3, V3]; foot: [V3, V3];
}
export interface Body { solids: Solid[]; j: Joints3 }

const SW = 15.5;  // shoulder joint, half width
const HW = 8;     // hip joint, half width
const X: V3 = [1, 0, 0], Y: V3 = [0, 1, 0], Z: V3 = [0, 0, 1], O: V3 = [0, 0, 0];
const IDENT: [V3, V3, V3] = [X, Y, Z];

const horizFrontOf = (F: V3): V3 => (Math.hypot(F[0], F[2]) > 1e-3 ? norm([F[0], 0, F[2]]) : X);
const ell = (c: V3, ax: [V3, V3, V3], r: V3, rg = RG_NONE, ant: V3 = O, mat = MAT_BODY): Ell => ({ k: 0, c, ax, r, mat, rg, ant });
const ball = (c: V3, r: number, mat = MAT_BODY): Ell => ell(c, IDENT, [r, r, r], RG_NONE, O, mat);
const cap = (a: V3, b: V3, r: number, mat = MAT_METAL): Cap => ({ k: 1, a, b, r, mat, rg: RG_NONE, ant: O });
const box = (lo: V3, hi: V3, mat = MAT_MATTE): Box => ({ k: 2, lo, hi, mat, rg: RG_NONE, ant: O });

/** Orthonormal frame whose first axis is u and second follows the hint. */
function frame(u: V3, hint: V3): [V3, V3, V3] {
  let v = sub(hint, mul(u, dot(hint, u)));
  v = len(v) < 1e-4 ? perp(u) : norm(v);
  return [u, v, cross(u, v)];
}

/** Ellipsoid laid along the segment a-b. */
function limbEll(a: V3, b: V3, at: number, ext: number, rAnt: number, rLat: number, ant: V3, rg: number): Ell {
  const d = sub(b, a);
  const L = len(d) || 1e-6;
  return ell(lerp(a, b, at), frame(mul(d, 1 / L), ant), [L / 2 + ext, rAnt, rLat], rg, ant);
}

/** Vertical half extent of a solid (for grounding and bench heights). */
export function extentY(s: Solid): [number, number] {
  if (s.k === 0) {
    const e = Math.hypot(s.r[0] * s.ax[0][1], s.r[1] * s.ax[1][1], s.r[2] * s.ax[2][1]);
    return [s.c[1] - e, s.c[1] + e];
  }
  if (s.k === 1) return [Math.min(s.a[1], s.b[1]) - s.r, Math.max(s.a[1], s.b[1]) + s.r];
  return [s.lo[1], s.hi[1]];
}

export function buildBody(anim: Anim, pose: Pose): Body {
  const j2 = solve(pose);
  const front = !!anim.front;
  const facing = anim.facing ?? 1;
  // 2D (y down) -> 3D (y up). Side views use x as forward; front views use x as lateral (z).
  const P = (p: Pt): V3 => (front ? [0, -p[1], p[0]] : [p[0], -p[1], 0]);
  const D = (a: Pt, b: Pt): V3 => P([b[0] - a[0], b[1] - a[1]]);

  const H = P(j2.hip), N = P(j2.neck), HD = P(j2.head);
  const U = norm(sub(N, H));
  const F = mul(norm(cross(U, Z)), facing);
  const antOf = (d: V3): V3 => (front ? F : mul(norm(cross(Z, d)), facing));
  const TA: [V3, V3, V3] = [U, F, cross(U, F)];

  // torso curvature (cat / cow), same convention as the 2D poses
  const dx = j2.neck[0] - j2.hip[0], dy = j2.neck[1] - j2.hip[1];
  const dl = Math.hypot(dx, dy) || 1;
  const bend = mul(P([-dy / dl, dx / dl]), -j2.c);
  const at = (up: number, fw: number, side = 0, b = 0): V3 => add(add(add(H, mul(U, up)), mul(F, fw)), add(mul(Z, side), mul(bend, b)));

  const solids: Solid[] = [
    ell(at(2, -0.5), TA, [9.5, 8.5, 12.5], RG_PELVIS, F),
    ell(at(16, 0, 0, 0.9), TA, [11, 8, 11.2], RG_ABS, F),
    ell(at(33, 0.5, 0, 0.7), TA, [15.5, 10, 14.5], RG_CHEST, F),
    ell(at(44, -2.5, 0, 0.3), TA, [6.5, 6, 12.5], RG_TRAPS, F),
    { k: 1, a: madd(N, U, -3), b: madd(N, U, 8), r: 5, mat: MAT_BODY, rg: RG_NONE, ant: F },
    ell(madd(HD, F, 1), TA, [10.5, 9.5, 8.6]),
    ell(add(madd(HD, U, -4.8), mul(F, 3.6)), TA, [5.5, 5.8, 6.4])
  ];
  for (const sd of [-1, 1]) {
    solids.push(ell(at(37, 6, sd * 6.6, 0.6), TA, [5.6, 4.6, 7.2], RG_PEC, F));
    solids.push(ell(at(-1, -4.6, sd * 6), TA, [8, 6.6, 7], RG_GLUTE, F));
  }

  const horizFront = horizFrontOf(F);
  const upright = Math.abs(pose.t) < 50;
  const lift = -(pose.dy ?? 0);
  const out = {
    sh: [] as V3[], el: [] as V3[], wr: [] as V3[], grip: [] as V3[], fa: [] as V3[],
    kn: [] as V3[], an: [] as V3[], toe: [] as V3[], shin: [] as V3[], foot: [] as V3[]
  };

  for (const i of [0, 1] as const) {
    const sg = i === 0 ? 1 : -1;
    // ---- arm
    const e2 = i === 0 ? j2.e1 : j2.e2, w2 = i === 0 ? j2.w1 : j2.w2;
    const sh = add(add(N, mul(Z, sg * SW)), mul(U, -3));
    const el = add(sh, D(j2.neck, e2));
    const wr = add(el, D(e2, w2));
    const ua = norm(sub(el, sh)), fa = norm(sub(wr, el));
    const antU = antOf(ua), antF = antOf(fa);
    solids.push(ell(add(add(sh, mul(Z, sg * 1.5)), add(mul(ua, 2.5), mul(U, 1))), frame(ua, antU), [8.6, 6.8, 6.5], RG_DELT, antU));
    solids.push(limbEll(sh, el, 0.5, 2.5, 5.4, 5.2, antU, RG_UPPERARM));
    solids.push(ball(el, 4.1));
    solids.push(limbEll(el, wr, 0.42, 1.5, 4.5, 4, antF, RG_FOREARM));
    solids.push(ball(wr, 3));
    let grip = madd(wr, fa, 4);
    if (anim.support && fa[1] < -0.6) {
      // weight on the hands: palm flat, fingers toward the head
      const hu = len([U[0], 0, U[2]]) > 0.2 ? norm([U[0], 0, U[2]]) : horizFrontOf(F);
      solids.push(ell(add(madd(wr, hu, 4.2), [0, -1.6, 0]), frame(hu, Y), [5.4, 1.9, 3.8]));
      grip = add(wr, [0, -1.6, 0]);
    } else {
      solids.push(ell(madd(wr, fa, 4.6), frame(fa, antF), [5.2, 2.6, 3.7]));
    }
    out.sh.push(sh); out.el.push(el); out.wr.push(wr); out.grip.push(grip); out.fa.push(fa);

    // ---- leg
    const k2 = i === 0 ? j2.k1 : j2.k2, f2 = i === 0 ? j2.f1 : j2.f2;
    const hj = add(add(H, mul(Z, sg * HW)), mul(U, -2));
    const kn = add(hj, D(j2.hip, k2));
    const an = add(kn, D(k2, f2));
    const th = norm(sub(kn, hj)), sn = norm(sub(an, kn));
    const antT = antOf(th), antS = antOf(sn);
    solids.push(limbEll(hj, kn, 0.48, 3.5, 7.8, 7.2, antT, RG_THIGH));
    solids.push(ball(kn, 5));
    solids.push(limbEll(kn, an, 0.5, 1, 4.6, 4.4, antS, RG_SHIN));
    solids.push(ell(madd(lerp(kn, an, 0.3), antS, -2.3), frame(sn, antS), [9.5, 5.2, 4.8], RG_CALF, antS));
    solids.push(ball(an, 3.4));
    // foot: perpendicular to the shin, flat on the floor when standing, on the toes when raised
    let fd = front ? horizFront : antS;
    if (!front && upright && sn[1] < -0.64) {
      if (anim.tiptoe && lift > 0) {
        const a = Math.asin(Math.min(0.85, lift / 13));
        fd = norm(add(mul(horizFront, Math.cos(a)), mul(Y, -Math.sin(a))));
      } else if (lift > 0) fd = norm(add(horizFront, mul(Y, -0.7)));
      else fd = horizFront;
    }
    const fr = frame(fd, Y);
    const foot = ell(sub(madd(an, fd, 5.6), fr[1]), fr, [8.8, 3.1, 4.1]);
    foot.foot = true;
    solids.push(foot);
    out.kn.push(kn); out.an.push(an); out.toe.push(madd(an, fd, 13)); out.shin.push(sn); out.foot.push(fd);
  }

  const pair = (a: V3[]) => [a[0], a[1]] as [V3, V3];
  const body: Body = {
    solids,
    j: {
      hip: H, neck: N, head: HD, U, F,
      sh: pair(out.sh), el: pair(out.el), wr: pair(out.wr), grip: pair(out.grip), fa: pair(out.fa),
      kn: pair(out.kn), an: pair(out.an), toe: pair(out.toe), shin: pair(out.shin), foot: pair(out.foot)
    }
  };
  return anim.roll ? rollBody(body, anim.roll) : body;
}

function rollBody(b: Body, deg: number): Body {
  const R = (p: V3) => rotX(p, deg);
  const solids = b.solids.map((s): Solid => {
    if (s.k === 0) return { ...s, c: R(s.c), ax: [R(s.ax[0]), R(s.ax[1]), R(s.ax[2])], ant: R(s.ant) };
    if (s.k === 1) return { ...s, a: R(s.a), b: R(s.b), ant: R(s.ant) };
    return s;
  });
  const P2 = (p: [V3, V3]) => [R(p[0]), R(p[1])] as [V3, V3];
  const j = b.j;
  return {
    solids,
    j: {
      hip: R(j.hip), neck: R(j.neck), head: R(j.head), U: R(j.U), F: R(j.F),
      sh: P2(j.sh), el: P2(j.el), wr: P2(j.wr), grip: P2(j.grip), fa: P2(j.fa),
      kn: P2(j.kn), an: P2(j.an), toe: P2(j.toe), shin: P2(j.shin), foot: P2(j.foot)
    }
  };
}

export function translateBody(b: Body, o: V3): Body {
  const T = (p: V3) => add(p, o);
  const solids = b.solids.map((s): Solid => (s.k === 0 ? { ...s, c: T(s.c) } : s.k === 1 ? { ...s, a: T(s.a), b: T(s.b) } : { ...s, lo: T(s.lo), hi: T(s.hi) }));
  const P2 = (p: [V3, V3]) => [T(p[0]), T(p[1])] as [V3, V3];
  const j = b.j;
  return {
    solids,
    j: { ...j, hip: T(j.hip), neck: T(j.neck), head: T(j.head), sh: P2(j.sh), el: P2(j.el), wr: P2(j.wr), grip: P2(j.grip), kn: P2(j.kn), an: P2(j.an), toe: P2(j.toe) }
  };
}

/** Lowest point of the body (feet left out for tiptoe frames, so the toes can reach down). */
export function lowestY(b: Body, skipFeet = false): number {
  let m = Infinity;
  for (const s of b.solids) {
    if (skipFeet && s.k === 0 && s.foot) continue;
    m = Math.min(m, extentY(s)[0]);
  }
  return m;
}

const TORSO = new Set([RG_PELVIS, RG_ABS, RG_CHEST]);
const torsoBottom = (b: Body) => Math.min(...b.solids.filter((s) => TORSO.has(s.rg)).map((s) => extentY(s)[0]));
const hipsBottom = (b: Body) => Math.min(...b.solids.filter((s) => s.rg === RG_PELVIS || s.rg === RG_GLUTE).map((s) => extentY(s)[0]));
const avg = (a: V3, b: V3) => lerp(a, b, 0.5);

/** Equipment for the current frame. b0 / bEnd are the first and last key poses (placed), used for fixed furniture. */
export function buildProps(anim: Anim, b: Body, b0: Body, bEnd: Body, time: number): { solids: Solid[]; lines: Line[] } {
  const p = anim.props ?? [];
  const solids: Solid[] = [];
  const lines: Line[] = [];
  const j = b.j, j0 = b0.j, jE = bEnd.j;
  const f0 = anim.frames[0];
  const dirX = norm([j0.F[0], 0, 0])[0] || 1; // forward along x for the first pose
  const plateRim = (c: V3, s: number) => {
    solids.push(ell(madd(c, Z, s * 33), [Z, Y, X], [2.2, 13.5, 13.5], RG_NONE, O, MAT_METAL));
    solids.push(ell(madd(c, Z, s * 37.5), [Z, Y, X], [2, 11, 11], RG_NONE, O, MAT_METAL));
    solids.push(ell(madd(c, Z, s * 29.5), [Z, Y, X], [1.3, 2.8, 2.8], RG_NONE, O, MAT_METAL));
  };

  if (p.includes('db')) for (const g of j.grip) {
    solids.push(cap(madd(g, Z, -6.5), madd(g, Z, 6.5), 1.4));
    for (const s of [-1, 1]) solids.push(ell(madd(g, Z, s * 7.6), [Z, Y, X], [2.7, 5.6, 5.6], RG_NONE, O, MAT_METAL));
  }
  if (p.includes('bar')) {
    const c = avg(j.grip[0], j.grip[1]);
    solids.push(cap(madd(c, Z, -50), madd(c, Z, 50), 1.3));
    plateRim(c, -1); plateRim(c, 1);
  }
  if (p.includes('barBack')) {
    const c = add(madd(j.neck, j.F, -6.5), mul(j.U, -2));
    solids.push(cap(madd(c, Z, -50), madd(c, Z, 50), 1.3));
    plateRim(c, -1); plateRim(c, 1);
  }
  if (p.includes('kb')) {
    const g = avg(j.grip[0], j.grip[1]);
    const fa = norm(add(j.fa[0], j.fa[1]));
    solids.push(cap(madd(g, Z, -4.5), madd(g, Z, 4.5), 1.3));
    for (const s of [-1, 1]) solids.push(cap(madd(g, Z, s * 4.5), madd(madd(g, Z, s * 4), fa, 4.5), 1.2));
    solids.push(ball(madd(g, fa, 10.5), 7.4, MAT_METAL));
  }
  if (p.includes('plate')) {
    const n = norm(add(j.shin[0], j.shin[1]));
    const c = madd(avg(madd(j.an[0], j.foot[0], 5), madd(j.an[1], j.foot[1], 5)), n, 3.6);
    solids.push(ell(c, frame(n, Z), [1.8, 15, 19], RG_NONE, O, MAT_MATTE));
  }
  if (p.includes('bench')) {
    const t0 = Math.abs(f0.t);
    if ((anim.facing ?? 1) === -1 && t0 < 75) {
      // incline push-up: hands on the bench
      const top = Math.min(j0.wr[0][1], j0.wr[1][1]) - 3.2;
      const cx = (j0.grip[0][0] + j0.grip[1][0]) / 2;
      solids.push(box([cx - 16, top - 6, -24], [cx + 16, top, 24]));
      solids.push(box([cx - 13, 0, -20], [cx - 8, top - 6, 20]), box([cx + 8, 0, -20], [cx + 13, top - 6, 20]));
    } else if (t0 < 75) {
      // reclined seat (leg press): back pad along the torso and a base under the hips
      const U0 = j0.U, F0 = j0.F;
      solids.push(ell(add(madd(j0.hip, U0, 18), mul(F0, -12)), [U0, F0, cross(U0, F0)], [30, 3, 14], RG_NONE, O, MAT_MATTE));
      const hb = hipsBottom(b0);
      solids.push(box([j0.hip[0] - 16, 0, -14], [j0.hip[0] + 12, hb, 14]));
    } else {
      const top = torsoBottom(b0);
      const xs = [j0.hip[0], j0.neck[0]];
      if ((anim.facing ?? 1) === -1) xs.push(j0.kn[0][0] - 5 * Math.sign(j0.kn[0][0] - j0.hip[0]));
      const x1 = Math.min(...xs) - 14, x2 = Math.max(...xs) + 14;
      solids.push(box([x1, top - 5, -12], [x2, top, 12]));
      solids.push(box([x1 + 4, 0, -10], [x1 + 9, top - 5, 10]), box([x2 - 9, 0, -10], [x2 - 4, top - 5, 10]));
    }
  }
  if (p.includes('benchLow')) {
    if (f0.t >= 55) {
      const h = j0.wr[1];
      solids.push(box([h[0] - 24, 0, -SW - 14], [h[0] + 18, h[1] - 3.2, -SW + 9]));
    } else if (f0.l2 < -30) {
      const top = Math.min(j0.an[1][1], jE.an[1][1]) - 3.6;
      const x = Math.min(j0.an[1][0], jE.an[1][0]);
      solids.push(box([x - 22, 0, -20], [x + 6, top, 5]));
    } else if (f0.a1 < 0 && f0.l1 > 60) {
      const top = Math.min(j0.grip[0][1], j0.grip[1][1], jE.grip[0][1], jE.grip[1][1]) - 3;
      const x = Math.min(j0.grip[0][0], j0.grip[1][0]);
      solids.push(box([x - 18, 0, -24], [x + 7, top, 24]));
    } else {
      const top = hipsBottom(bEnd);
      solids.push(box([jE.hip[0] - 24, 0, -17], [jE.hip[0] + 7, top, 17]));
    }
  }
  if (p.includes('seat')) {
    const top = hipsBottom(b0);
    solids.push(box([j0.hip[0] - 13, 0, -14], [j0.hip[0] + 13, top, 14]));
  }
  if (p.includes('pullbar')) {
    const c = avg(j0.grip[0], j0.grip[1]);
    solids.push(cap([c[0], c[1], -44], [c[0], c[1], 44], 1.5));
    for (const s of [-1, 1]) solids.push(cap([c[0], 0, s * 44], [c[0], c[1] + 5, s * 44], 2, MAT_MATTE));
  }
  if (p.includes('cable')) {
    const g0 = avg(j0.grip[0], j0.grip[1]);
    const pul: V3 = [g0[0] + dirX * 10, 168, 0];
    const colX = pul[0] + dirX * 9;
    solids.push(box([colX - 2.5, 0, -4], [colX + 2.5, 176, 4]));
    solids.push(box([Math.min(colX, pul[0]) - 2, 172, -2.5], [Math.max(colX, pul[0]) + 2, 176, 2.5]));
    solids.push(ell(pul, [Z, Y, X], [2.2, 5.6, 5.6], RG_NONE, O, MAT_METAL));
    const g = avg(j.grip[0], j.grip[1]);
    const half = Math.abs(j.grip[0][2] - j.grip[1][2]) / 2 + 5;
    solids.push(cap(madd(g, Z, -half), madd(g, Z, half), 1.3));
    lines.push({ a: madd(pul, Y, -5), b: g, mat: MAT_CORD });
  }
  if (p.includes('band')) for (const i of [0, 1]) {
    const foot = j.an[i];
    lines.push({ a: [foot[0] + dirX * 4, 1.5, foot[2]], b: j.grip[i], mat: MAT_CORD });
  }
  if (p.includes('bandFwd')) {
    const g0 = avg(j0.grip[0], j0.grip[1]);
    const ax = g0[0] + dirX * 78;
    solids.push(cap([ax, 0, 0], [ax, g0[1] + 14, 0], 2.2, MAT_MATTE));
    for (const i of [0, 1]) lines.push({ a: [ax, g0[1], 0], b: j.grip[i], mat: MAT_CORD });
  }
  if (p.includes('rope')) for (const i of [0, 1]) {
    const g = j.grip[i];
    const anchor: V3 = [j0.grip[0][0] + dirX * 98, 3, g[2] * 0.6];
    let prev = g;
    for (let k = 1; k <= 16; k++) {
      const s = k / 16;
      const base = lerp(g, anchor, s);
      const wave = 9 * Math.pow(1 - s, 0.7) * Math.sin(Math.PI * 2 * (s * 1.6 - time * 1.4) + i * 0.9);
      const pt: V3 = [base[0], Math.max(1.2, base[1] + wave), base[2]];
      lines.push({ a: prev, b: pt, mat: MAT_CORD });
      prev = pt;
    }
  }
  if (p.includes('jumprope')) {
    const g0 = j.grip[0], g1 = j.grip[1];
    const hy = (g0[1] + g1[1]) / 2, hx = (g0[0] + g1[0]) / 2;
    const R = hy + 2;
    const phi = time * Math.PI * 2 * 1.25;
    let prev = g1;
    for (let k = 1; k <= 18; k++) {
      const s = k / 18;
      const bulge = Math.sin(Math.PI * s);
      const pt: V3 = [hx - bulge * R * Math.sin(phi) * 0.55, hy - bulge * R * Math.cos(phi), g1[2] + (g0[2] - g1[2]) * s];
      lines.push({ a: prev, b: pt, mat: MAT_CORD });
      prev = pt;
    }
  }
  return { solids, lines };
}
