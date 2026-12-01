// Character renderer: ray casts the 3D mannequin for every text cell, lights it
// and turns light, depth and edges into glyphs. The result is a grid of glyph
// indices, colour classes and brightness levels; paint.ts draws it on a canvas.

import { blend, EXERCISE_FIGURE, FIGURES, poseAt, type Anim, type Pose } from '../data/figures';
import { getExercise } from '../data/exercises';
import type { Muscle } from '../lib/types';
import {
  buildBody, buildProps, lowestY, translateBody, MAT_BODY, MAT_METAL, MAT_MATTE,
  RG_ABS, RG_CALF, RG_CHEST, RG_DELT, RG_GLUTE, RG_NONE, RG_PEC, RG_PELVIS, RG_SHIN, RG_THIGH, RG_TRAPS, RG_UPPERARM,
  type Body, type Line, type Solid
} from './rig';
import { cross, dot, mul, norm, type V3 } from './vec';

// ---------------- Glyphs ----------------

/** Density ramp measured on JetBrains Mono (ink coverage, light to dense). Bold entries carry a "*". */
export const RAMP = ['`', '.', '-', ':', '+', 'x', 'o', 'h', 'd', 'N', 'M*', 'N*', '@*'];
const EDGE = ['-', '\\', '|', '/', '_', '.'];
export const GLYPHS: { ch: string; bold: boolean }[] = [{ ch: ' ', bold: false }, ...[...RAMP, ...EDGE].map((g) => ({ ch: g[0], bold: g.endsWith('*') }))];
const G_RAMP = 1, G_EDGE = 1 + RAMP.length;
const G_H = G_EDGE, G_BS = G_EDGE + 1, G_V = G_EDGE + 2, G_FS = G_EDGE + 3, G_LOW = G_EDGE + 4, G_DOT = G_EDGE + 5;

/** Colour classes. */
export const C_BODY = 0, C_HL1 = 1, C_HL2 = 2, C_METAL = 3, C_MATTE = 4, C_FLOOR = 5, C_CORD = 6;
export const LEVELS = 16;

// ---------------- Camera ----------------

export interface Camera { C: V3; R: V3; U: V3; F: V3 }
const rad = (d: number) => (d * Math.PI) / 180;

export function makeCamera(yaw: number, pitch: number): Camera {
  const y = rad(yaw), p = rad(pitch);
  const C: V3 = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
  const R = norm(cross([0, 1, 0], C));
  const U = cross(C, R);
  return { C, R, U, F: mul(C, -1) };
}

// ---------------- Model ----------------

export interface Model {
  id: string;
  anim: Anim;
  cam: Camera;
  hl: Partial<Record<Muscle, 1 | 2>>;
  place: (pose: Pose) => Body;
  b0: Body;
  bEnd: Body;
  bounds: { u0: number; u1: number; v0: number; v1: number };
  depth: { near: number; far: number };
  spot: { x: number; z: number; rx: number; rz: number };
}

const BACK_MUSCLES: Muscle[] = ['costas', 'posterior', 'triceps', 'panturrilha', 'gluteos'];
const D0 = 1000;
const ALL: Muscle[] = ['peito', 'costas', 'ombros', 'biceps', 'triceps', 'core', 'gluteos', 'quadriceps', 'posterior', 'panturrilha'];

export function animFor(exerciseId: string): Anim {
  return FIGURES[EXERCISE_FIGURE[exerciseId] ?? 'agachar'] ?? FIGURES.agachar;
}

export function highlightFor(exerciseId: string): Partial<Record<Muscle, 1 | 2>> {
  const ex = getExercise(exerciseId);
  const out: Partial<Record<Muscle, 1 | 2>> = {};
  if (!ex) return out;
  ex.muscles.forEach((m, i) => {
    const lvl: 1 | 2 = i === 0 && m !== 'corpo_todo' ? 1 : 2;
    const list = m === 'corpo_todo' ? ALL : [m];
    for (const k of list) if (!out[k] || lvl < (out[k] as number)) out[k] = lvl;
  });
  return out;
}

function makePlacer(anim: Anim) {
  const front = !!anim.front;
  const ax = front ? 2 : 0;
  const anchorOf = (b: Body, pose: Pose) => {
    if (anim.anchor === 'hand') return (b.j.grip[0][ax] + b.j.grip[1][ax]) / 2;
    if (anim.anchor === 'toe') return (b.j.toe[0][ax] + b.j.toe[1][ax]) / 2;
    if (anim.anchor === 'foot') return (b.j.an[0][ax] + b.j.an[1][ax]) / 2;
    if (Math.abs(pose.t) >= 55 && !anim.roll) return b.j.neck[ax];
    return (b.j.an[0][ax] + b.j.an[1][ax]) / 2;
  };
  const f0 = anim.frames[0];
  const ref = anchorOf(buildBody(anim, f0), f0);
  const gripTop = (b: Body) => Math.max(b.j.grip[0][1], b.j.grip[1][1]);
  // hanging: the bar is high enough for the feet to stay off the floor in every frame
  const barY = anim.anchor === 'hand' ? Math.max(...anim.frames.map((f) => { const b = buildBody(anim, f); return gripTop(b) - lowestY(b) + 5; })) : 0;
  return (pose: Pose): Body => {
    const raw = buildBody(anim, pose);
    const lift = -(pose.dy ?? 0);
    const dx = ref - anchorOf(raw, pose);
    const oy = anim.anchor === 'hand' ? barY - gripTop(raw) : -lowestY(raw, !!anim.tiptoe && lift > 0) + lift;
    return translateBody(raw, front ? [0, oy, dx] : [dx, oy, 0]);
  };
}

function chooseCamera(anim: Anim, exerciseId: string, b0: Body) {
  if (anim.cam) return makeCamera(anim.cam[0], anim.cam[1]);
  if (anim.front) return makeCamera(64, anim.roll ? 16 : 7);
  const facing = anim.facing ?? 1;
  const lying = Math.abs(anim.frames[0].t) >= 55;
  const primary = getExercise(exerciseId)?.muscles[0];
  let back = !!primary && BACK_MUSCLES.includes(primary);
  if (lying && b0.j.F[1] > 0.5) back = false; // lying face up: the back is against the floor or bench
  // lying bodies read best from above, three quarters from the feet: the whole length shows and the arms stand out
  if (lying) return makeCamera(40, 26);
  return makeCamera(facing * (back ? -38 : 32), back ? 12 : 9);
}

/** Ellipsoid extent along a unit direction. */
const extentAlong = (s: Extract<Solid, { k: 0 }>, d: V3) =>
  Math.hypot(s.r[0] * dot(s.ax[0], d), s.r[1] * dot(s.ax[1], d), s.r[2] * dot(s.ax[2], d));

function project(solids: Solid[], lines: Line[], cam: Camera, acc: { u0: number; u1: number; v0: number; v1: number; c0: number; c1: number }, depthToo: boolean) {
  const addPt = (p: V3, e: number, eu = e, ev = e, ec = e) => {
    const u = dot(p, cam.R), v = dot(p, cam.U), c = dot(p, cam.C);
    acc.u0 = Math.min(acc.u0, u - eu); acc.u1 = Math.max(acc.u1, u + eu);
    acc.v0 = Math.min(acc.v0, v - ev); acc.v1 = Math.max(acc.v1, v + ev);
    if (depthToo) { acc.c0 = Math.min(acc.c0, c - ec); acc.c1 = Math.max(acc.c1, c + ec); }
  };
  for (const s of solids) {
    if (s.k === 0) addPt(s.c, 0, extentAlong(s, cam.R), extentAlong(s, cam.U), extentAlong(s, cam.C));
    else if (s.k === 1) { addPt(s.a, s.r); addPt(s.b, s.r); }
    else for (let i = 0; i < 8; i++) addPt([i & 1 ? s.hi[0] : s.lo[0], i & 2 ? s.hi[1] : s.lo[1], i & 4 ? s.hi[2] : s.lo[2]], 0);
  }
  for (const l of lines) { addPt(l.a, 1); addPt(l.b, 1); }
}

const cache = new Map<string, Model>();

export function getModel(exerciseId: string): Model {
  const hit = cache.get(exerciseId);
  if (hit) return hit;
  const anim = animFor(exerciseId);
  const place = makePlacer(anim);
  const b0 = place(anim.frames[0]);
  const bEnd = place(anim.frames[anim.frames.length - 1]);
  const cam = chooseCamera(anim, exerciseId, b0);

  // bounds over the whole motion (arcs between key poses included)
  const acc = { u0: Infinity, u1: -Infinity, v0: Infinity, v1: -Infinity, c0: Infinity, c1: -Infinity };
  const n = anim.frames.length;
  let fx0 = Infinity, fx1 = -Infinity, fz0 = Infinity, fz1 = -Infinity;
  // ropes swing on their own clock: sample a whole turn of them at every pose
  const swinging = (anim.props ?? []).some((p) => p === 'jumprope' || p === 'rope');
  const phases = swinging ? Array.from({ length: 12 }, (_, k) => (k / 12) * 0.8) : [-1];
  for (let i = 0; i < n; i++) {
    const a = anim.frames[i], b = anim.frames[(i + 1) % n];
    for (const t of [0, 0.2, 0.4, 0.6, 0.8]) {
      const body = place(blend(a, b, t));
      project(body.solids, [], cam, acc, true);
      for (const ph of phases) {
        const props = buildProps(anim, body, b0, bEnd, ph < 0 ? t * 1.3 : ph);
        project(props.solids, props.lines, cam, acc, false);
      }
      for (const s of body.solids) if (s.k === 0) {
        fx0 = Math.min(fx0, s.c[0]); fx1 = Math.max(fx1, s.c[0]); fz0 = Math.min(fz0, s.c[2]); fz1 = Math.max(fz1, s.c[2]);
      }
    }
  }
  // the lit floor around the feet belongs to the picture too
  const spot = { x: (fx0 + fx1) / 2, z: (fz0 + fz1) / 2, rx: (fx1 - fx0) / 2 + 12, rz: (fz1 - fz0) / 2 + 12 };
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const p: V3 = [spot.x + Math.cos(a) * spot.rx * 0.4, 0, spot.z + Math.sin(a) * spot.rz * 0.4];
    const u = dot(p, cam.R), v = dot(p, cam.U);
    acc.u0 = Math.min(acc.u0, u); acc.u1 = Math.max(acc.u1, u); acc.v0 = Math.min(acc.v0, v); acc.v1 = Math.max(acc.v1, v);
  }
  const model: Model = {
    id: exerciseId, anim, cam, hl: highlightFor(exerciseId), place, b0, bEnd,
    bounds: { u0: acc.u0, u1: acc.u1, v0: acc.v0, v1: acc.v1 },
    depth: { near: D0 - acc.c1, far: D0 - acc.c0 },
    spot
  };
  cache.set(exerciseId, model);
  return model;
}

/** Scene (body + equipment) at a time in ms. */
export function sceneAt(m: Model, ms: number): { solids: Solid[]; lines: Line[] } {
  const body = m.place(poseAt(m.anim, ms));
  const props = buildProps(m.anim, body, m.b0, m.bEnd, ms / 1000);
  return { solids: [...body.solids, ...props.solids], lines: props.lines };
}

// ---------------- Muscles ----------------

/** Muscle under a surface point: the region plus which side of the limb or torso is facing out. */
export function muscleAt(rg: number, n: V3, ant: V3): Muscle | null {
  const f = dot(n, ant);
  switch (rg) {
    case RG_CHEST: return f > 0.3 ? 'peito' : f < 0.05 ? 'costas' : null;
    case RG_ABS: return f > -0.35 ? 'core' : 'costas';
    case RG_PELVIS: return f < -0.25 ? 'gluteos' : null;
    case RG_PEC: return 'peito';
    case RG_GLUTE: return 'gluteos';
    case RG_TRAPS: return 'costas';
    case RG_DELT: return 'ombros';
    case RG_UPPERARM: return f >= 0 ? 'biceps' : 'triceps';
    case RG_THIGH: return f > -0.15 ? 'quadriceps' : 'posterior';
    case RG_CALF: return 'panturrilha';
    case RG_SHIN: return f < -0.3 ? 'panturrilha' : null;
    default: return null;
  }
}

// ---------------- Rasterizer ----------------

export interface Grid {
  cols: number; rows: number;
  glyph: Uint8Array; cls: Uint8Array; lvl: Uint8Array;
  cov: Float32Array; lum: Float32Array; depth: Float32Array; votes: Uint8Array;
}

export function makeGrid(cols: number, rows: number): Grid {
  const n = cols * rows;
  return {
    cols, rows,
    glyph: new Uint8Array(n), cls: new Uint8Array(n), lvl: new Uint8Array(n),
    cov: new Float32Array(n), lum: new Float32Array(n), depth: new Float32Array(n), votes: new Uint8Array(n * 5)
  };
}

interface Prep {
  k: number; mat: number; rg: number; hlRegion: boolean; ant: V3;
  umin: number; umax: number; vmin: number; vmax: number;
  sc: V3; sr: number;
  // ellipsoid
  c: V3; A: [V3, V3, V3]; ax: [V3, V3, V3]; r: V3;
  b0: number; b1: number; b2: number; du0: number; du1: number; du2: number; dv0: number; dv1: number; dv2: number; ld0: number; ld1: number; ld2: number; AA: number;
  // capsule
  a: V3; ba: V3; baba: number; bard: number; oa0: V3; cr: number;
  // box
  lo: V3; hi: V3;
}

const SUB_X = 2, SUB_Y = 2;

function prepare(solids: Solid[], cam: Camera, hl: Model['hl']): Prep[] {
  const { R, U, C, F } = cam;
  const out: Prep[] = [];
  const hlRegions = new Set<number>();
  const probe = (rg: number) => {
    for (const nn of [[1, 0, 0], [-1, 0, 0], [0, 0.6, 0.8], [0, -0.6, -0.8]] as V3[]) {
      const m = muscleAt(rg, nn, [1, 0, 0]);
      if (m && hl[m]) return true;
    }
    return false;
  };
  for (const rg of [RG_CHEST, RG_ABS, RG_PELVIS, RG_PEC, RG_GLUTE, RG_TRAPS, RG_DELT, RG_UPPERARM, RG_THIGH, RG_CALF, RG_SHIN]) if (probe(rg)) hlRegions.add(rg);
  const origin = mul(C, D0);
  for (const s of solids) {
    const p = { k: s.k, mat: s.mat, rg: s.rg, hlRegion: s.mat === MAT_BODY && s.rg !== RG_NONE && hlRegions.has(s.rg), ant: s.ant } as Prep;
    if (s.k === 0) {
      const A: [V3, V3, V3] = [mul(s.ax[0], 1 / s.r[0]), mul(s.ax[1], 1 / s.r[1]), mul(s.ax[2], 1 / s.r[2])];
      const oc: V3 = [origin[0] - s.c[0], origin[1] - s.c[1], origin[2] - s.c[2]];
      p.c = s.c; p.A = A; p.ax = s.ax; p.r = s.r;
      p.b0 = dot(oc, A[0]); p.b1 = dot(oc, A[1]); p.b2 = dot(oc, A[2]);
      p.du0 = dot(R, A[0]); p.du1 = dot(R, A[1]); p.du2 = dot(R, A[2]);
      p.dv0 = dot(U, A[0]); p.dv1 = dot(U, A[1]); p.dv2 = dot(U, A[2]);
      p.ld0 = dot(F, A[0]); p.ld1 = dot(F, A[1]); p.ld2 = dot(F, A[2]);
      p.AA = p.ld0 * p.ld0 + p.ld1 * p.ld1 + p.ld2 * p.ld2;
      const eu = extentAlong(s, R), ev = extentAlong(s, U);
      const cu = dot(s.c, R), cv = dot(s.c, U);
      p.umin = cu - eu; p.umax = cu + eu; p.vmin = cv - ev; p.vmax = cv + ev;
      p.sc = s.c; p.sr = Math.max(s.r[0], s.r[1], s.r[2]);
    } else if (s.k === 1) {
      const ba: V3 = [s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]];
      p.a = s.a; p.ba = ba; p.baba = dot(ba, ba); p.bard = dot(ba, F); p.cr = s.r;
      p.oa0 = [origin[0] - s.a[0], origin[1] - s.a[1], origin[2] - s.a[2]];
      const ua = dot(s.a, R), ub = dot(s.b, R), va = dot(s.a, U), vb = dot(s.b, U);
      p.umin = Math.min(ua, ub) - s.r; p.umax = Math.max(ua, ub) + s.r; p.vmin = Math.min(va, vb) - s.r; p.vmax = Math.max(va, vb) + s.r;
      p.sc = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, (s.a[2] + s.b[2]) / 2]; p.sr = Math.sqrt(p.baba) / 2 + s.r;
    } else {
      p.lo = s.lo; p.hi = s.hi;
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (let i = 0; i < 8; i++) {
        const q: V3 = [i & 1 ? s.hi[0] : s.lo[0], i & 2 ? s.hi[1] : s.lo[1], i & 4 ? s.hi[2] : s.lo[2]];
        const u = dot(q, R), v = dot(q, U);
        u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
      }
      p.umin = u0; p.umax = u1; p.vmin = v0; p.vmax = v1;
      p.sc = [(s.lo[0] + s.hi[0]) / 2, (s.lo[1] + s.hi[1]) / 2, (s.lo[2] + s.hi[2]) / 2];
      p.sr = Math.hypot(s.hi[0] - s.lo[0], s.hi[1] - s.lo[1], s.hi[2] - s.lo[2]) / 2;
    }
    out.push(p);
  }
  return out;
}

// scratch for the last box hit
let boxAxis = 0;

/** Camera ray through (u, v): distance to the solid or -1. */
function hitCam(p: Prep, u: number, v: number, cam: Camera): number {
  if (p.k === 0) {
    const l0 = p.b0 + u * p.du0 + v * p.dv0, l1 = p.b1 + u * p.du1 + v * p.dv1, l2 = p.b2 + u * p.du2 + v * p.dv2;
    const B = l0 * p.ld0 + l1 * p.ld1 + l2 * p.ld2;
    const CC = l0 * l0 + l1 * l1 + l2 * l2 - 1;
    const disc = B * B - p.AA * CC;
    return disc <= 0 ? -1 : (-B - Math.sqrt(disc)) / p.AA;
  }
  const R = cam.R, U = cam.U;
  if (p.k === 1) {
    const ox = p.oa0[0] + u * R[0] + v * U[0], oy = p.oa0[1] + u * R[1] + v * U[1], oz = p.oa0[2] + u * R[2] + v * U[2];
    return capsuleT(p, [ox, oy, oz], cam.F);
  }
  const O: V3 = [cam.C[0] * D0 + u * R[0] + v * U[0], cam.C[1] * D0 + u * R[1] + v * U[1], cam.C[2] * D0 + u * R[2] + v * U[2]];
  return boxT(p, O, cam.F);
}

function capsuleT(p: Prep, oa: V3, d: V3): number {
  const ba = p.ba, baba = p.baba;
  const bard = ba[0] * d[0] + ba[1] * d[1] + ba[2] * d[2];
  const baoa = ba[0] * oa[0] + ba[1] * oa[1] + ba[2] * oa[2];
  const rdoa = d[0] * oa[0] + d[1] * oa[1] + d[2] * oa[2];
  const oaoa = oa[0] * oa[0] + oa[1] * oa[1] + oa[2] * oa[2];
  const a = baba - bard * bard;
  const r2 = p.cr * p.cr;
  if (a > 1e-9) {
    const b = baba * rdoa - baoa * bard;
    const c = baba * oaoa - baoa * baoa - r2 * baba;
    const h = b * b - a * c;
    if (h < 0) return -1;
    const t = (-b - Math.sqrt(h)) / a;
    const y = baoa + t * bard;
    if (y > 0 && y < baba) return t;
    const oc: V3 = y <= 0 ? oa : [oa[0] - ba[0], oa[1] - ba[1], oa[2] - ba[2]];
    const bb = d[0] * oc[0] + d[1] * oc[1] + d[2] * oc[2];
    const cc = oc[0] * oc[0] + oc[1] * oc[1] + oc[2] * oc[2] - r2;
    const hh = bb * bb - cc;
    return hh > 0 ? -bb - Math.sqrt(hh) : -1;
  }
  // ray along the axis: only the caps can be hit
  let best = -1;
  for (const oc of [oa, [oa[0] - ba[0], oa[1] - ba[1], oa[2] - ba[2]] as V3]) {
    const bb = d[0] * oc[0] + d[1] * oc[1] + d[2] * oc[2];
    const cc = oc[0] * oc[0] + oc[1] * oc[1] + oc[2] * oc[2] - r2;
    const hh = bb * bb - cc;
    if (hh > 0) { const t = -bb - Math.sqrt(hh); if (t > 0 && (best < 0 || t < best)) best = t; }
  }
  return best;
}

function boxT(p: Prep, o: V3, d: V3): number {
  let tmin = -Infinity, tmax = Infinity, axis = 0;
  for (let m = 0; m < 3; m++) {
    if (Math.abs(d[m]) < 1e-9) {
      if (o[m] < p.lo[m] || o[m] > p.hi[m]) return -1;
      continue;
    }
    let t1 = (p.lo[m] - o[m]) / d[m], t2 = (p.hi[m] - o[m]) / d[m];
    if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; }
    if (t1 > tmin) { tmin = t1; axis = m; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax || tmax < 0) return -1;
  }
  boxAxis = axis;
  return tmin;
}

/** Any ray (for shadows): distance to the solid or -1. */
function hitRay(p: Prep, o: V3, d: V3): number {
  // bounding sphere first
  const ox = o[0] - p.sc[0], oy = o[1] - p.sc[1], oz = o[2] - p.sc[2];
  const b = ox * d[0] + oy * d[1] + oz * d[2];
  const c = ox * ox + oy * oy + oz * oz - p.sr * p.sr;
  if (c > 0 && b > 0) return -1;
  if (b * b - c < 0) return -1;
  if (p.k === 0) {
    const oc: V3 = [o[0] - p.c[0], o[1] - p.c[1], o[2] - p.c[2]];
    const l0 = dot(oc, p.A[0]), l1 = dot(oc, p.A[1]), l2 = dot(oc, p.A[2]);
    const d0 = dot(d, p.A[0]), d1 = dot(d, p.A[1]), d2 = dot(d, p.A[2]);
    const AA = d0 * d0 + d1 * d1 + d2 * d2;
    const B = l0 * d0 + l1 * d1 + l2 * d2;
    const CC = l0 * l0 + l1 * l1 + l2 * l2 - 1;
    const disc = B * B - AA * CC;
    if (disc <= 0) return -1;
    const t = (-B - Math.sqrt(disc)) / AA;
    return t > 0 ? t : -1;
  }
  if (p.k === 1) return capsuleT(p, [o[0] - p.a[0], o[1] - p.a[1], o[2] - p.a[2]], d);
  return boxT(p, o, d);
}

const NRM: V3 = [0, 0, 0];
function setN(x: number, y: number, z: number): V3 {
  const l = Math.sqrt(x * x + y * y + z * z) || 1;
  NRM[0] = x / l; NRM[1] = y / l; NRM[2] = z / l;
  return NRM;
}

/** Surface normal at pos (shared scratch vector: read it before the next call). */
function normalAt(p: Prep, pos: V3, cam: Camera): V3 {
  if (p.k === 0) {
    const lx = pos[0] - p.c[0], ly = pos[1] - p.c[1], lz = pos[2] - p.c[2];
    const A = p.A, ax = p.ax, r = p.r;
    const q0 = (lx * A[0][0] + ly * A[0][1] + lz * A[0][2]) / r[0];
    const q1 = (lx * A[1][0] + ly * A[1][1] + lz * A[1][2]) / r[1];
    const q2 = (lx * A[2][0] + ly * A[2][1] + lz * A[2][2]) / r[2];
    return setN(
      ax[0][0] * q0 + ax[1][0] * q1 + ax[2][0] * q2,
      ax[0][1] * q0 + ax[1][1] * q1 + ax[2][1] * q2,
      ax[0][2] * q0 + ax[1][2] * q1 + ax[2][2] * q2
    );
  }
  if (p.k === 1) {
    const px = pos[0] - p.a[0], py = pos[1] - p.a[1], pz = pos[2] - p.a[2];
    const h = Math.max(0, Math.min(1, (px * p.ba[0] + py * p.ba[1] + pz * p.ba[2]) / p.baba));
    return setN(px - p.ba[0] * h, py - p.ba[1] * h, pz - p.ba[2] * h);
  }
  NRM[0] = 0; NRM[1] = 0; NRM[2] = 0;
  NRM[boxAxis] = cam.F[boxAxis] > 0 ? -1 : 1;
  return NRM;
}

export interface RasterOpts { aspect: number; floor?: boolean; edges?: boolean }

/** Renders the scene at ms into the grid. */
export function rasterize(m: Model, ms: number, g: Grid, opts: RasterOpts): void {
  const { cols, rows } = g;
  const cam = m.cam;
  const { R, U, C, F } = cam;
  const scene = sceneAt(m, ms);
  const preps = prepare(scene.solids, cam, m.hl);
  const np = preps.length;

  // fit the motion bounds into the grid
  const a = opts.aspect;
  const bw = m.bounds.u1 - m.bounds.u0, bh = m.bounds.v1 - m.bounds.v0;
  const s = Math.max(bh / (rows * 0.95), bw / (cols * a * 0.95));
  const cw = s * a;
  const uc = (m.bounds.u0 + m.bounds.u1) / 2, vc = (m.bounds.v0 + m.bounds.v1) / 2;
  const uLeft = uc - (cols / 2) * cw, vTop = vc + (rows / 2) * s;

  // lights (fixed to the camera, so every angle reads the same)
  const Lk = norm([-0.5 * R[0] + 0.8 * U[0] + 0.62 * C[0], -0.5 * R[1] + 0.8 * U[1] + 0.62 * C[1], -0.5 * R[2] + 0.8 * U[2] + 0.62 * C[2]]);
  const Lb = norm([0.75 * R[0] + 0.3 * U[0] - 0.6 * C[0], 0.75 * R[1] + 0.3 * U[1] - 0.6 * C[1], 0.75 * R[2] + 0.3 * U[2] - 0.6 * C[2]]);
  const Hk = norm([Lk[0] + C[0], Lk[1] + C[1], Lk[2] + C[2]]);
  const near = m.depth.near, span = Math.max(1, m.depth.far - m.depth.near);

  g.glyph.fill(0); g.cls.fill(0); g.lvl.fill(0); g.cov.fill(0); g.lum.fill(0); g.depth.fill(Infinity); g.votes.fill(0);

  const rowList = new Int32Array(np);
  const cellList = new Int32Array(np);
  const subs = SUB_X * SUB_Y;
  const pos: V3 = [0, 0, 0];

  for (let r = 0; r < rows; r++) {
    const vHi = vTop - r * s, vLo = vHi - s;
    let nr = 0;
    for (let k = 0; k < np; k++) { const p = preps[k]; if (p.vmax >= vLo && p.vmin <= vHi) rowList[nr++] = k; }
    if (!nr) continue;
    for (let c = 0; c < cols; c++) {
      const uLo = uLeft + c * cw, uHi = uLo + cw;
      let nc = 0;
      for (let q = 0; q < nr; q++) { const p = preps[rowList[q]]; if (p.umax >= uLo && p.umin <= uHi) cellList[nc++] = rowList[q]; }
      if (!nc) continue;
      const idx = r * cols + c;
      let hits = 0, sum = 0, dmin = Infinity;
      for (let sy = 0; sy < SUB_Y; sy++) {
        const v = vHi - ((sy + 0.5) / SUB_Y) * s;
        for (let sx = 0; sx < SUB_X; sx++) {
          const u = uLo + ((sx + 0.5) / SUB_X) * cw;
          let best = -1, bt = Infinity;
          for (let q = 0; q < nc; q++) {
            const k = cellList[q];
            const t = hitCam(preps[k], u, v, cam);
            if (t > 0 && t < bt) { bt = t; best = k; }
          }
          if (best < 0) continue;
          const p = preps[best];
          if (p.k === 2) hitCam(p, u, v, cam); // refresh the face of the box that was hit
          pos[0] = C[0] * D0 + u * R[0] + v * U[0] + F[0] * bt;
          pos[1] = C[1] * D0 + u * R[1] + v * U[1] + F[1] * bt;
          pos[2] = C[2] * D0 + u * R[2] + v * U[2] + F[2] * bt;
          const n = normalAt(p, pos, cam);
          const ndl = n[0] * Lk[0] + n[1] * Lk[1] + n[2] * Lk[2];
          const ndb = Math.max(0, n[0] * Lb[0] + n[1] * Lb[1] + n[2] * Lb[2]);
          const ndv = Math.max(0, n[0] * C[0] + n[1] * C[1] + n[2] * C[2]);
          const fres = (1 - ndv) * (1 - ndv) * (1 - ndv);
          const diff = Math.max(0, (ndl + 0.12) / 1.12);
          let L: number;
          let cls: number;
          if (p.mat === MAT_METAL) {
            const spec = Math.pow(Math.max(0, n[0] * Hk[0] + n[1] * Hk[1] + n[2] * Hk[2]), 26);
            L = 0.12 + 0.5 * diff + 0.85 * spec + 0.3 * fres;
            cls = 3;
          } else if (p.mat === MAT_MATTE) {
            L = 0.05 + 0.32 * diff + 0.1 * fres;
            cls = 4;
          } else {
            L = 0.04 + 1.05 * Math.pow(diff, 1.5) + 0.42 * ndb * ndb + 0.14 * fres;
            cls = 0;
            if (p.hlRegion) {
              const mu = muscleAt(p.rg, n, p.ant);
              const lv = mu ? m.hl[mu] : undefined;
              if (lv) cls = lv;
            }
          }
          // depth fog: the far side of the body falls back into the dark
          const dn = Math.max(0, Math.min(1, (bt - near) / span));
          L *= 1 - 0.5 * dn;
          hits++; sum += L; if (bt < dmin) dmin = bt;
          g.votes[idx * 5 + cls]++;
        }
      }
      if (!hits) continue;
      g.cov[idx] = hits / subs;
      g.lum[idx] = Math.pow(sum / hits, 0.78);
      g.depth[idx] = dmin;
      let bc = 0, bv = -1;
      for (let k = 0; k < 5; k++) { const vv = g.votes[idx * 5 + k]; if (vv > bv) { bv = vv; bc = k; } }
      g.cls[idx] = bc;
    }
  }

  // glyphs: density for the inside, oriented strokes on silhouettes and in front of farther parts
  const thr = 7;
  const glyphAng = (Math.atan2(1, a) * 180) / Math.PI; // slope of "\" in a cell
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const cov = g.cov[idx];
      if (cov <= 0) continue;
      const d = g.depth[idx];
      let gx = 0, gy = 0, occluded = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const rr = r + dy, cc = c + dx;
        let f = 0;
        if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) {
          const j = rr * cols + cc;
          f = g.cov[j];
          if (f > 0 && g.depth[j] < d - thr) occluded = true;
        }
        const w = dx && dy ? 1 : 2;
        gx += dx * w * f; gy += dy * w * f;
      }
      let L = g.lum[idx];
      // a part in front casts a thin dark rim on what is behind it, so overlapping limbs stay readable
      if (occluded) L *= 0.42;
      if (opts.edges !== false && cov < 0.7) {
        if (cov <= 1 / 6 + 1e-6) {
          g.glyph[idx] = G_DOT;
        } else if (Math.abs(gx) + Math.abs(gy) < 0.5) {
          g.glyph[idx] = G_RAMP + rampIndex(L);
        } else {
          // tangent of the silhouette, measured in screen units
          const ang = (Math.atan2(gy, gx / a) * 180) / Math.PI + 90;
          const t = ((ang % 180) + 180) % 180;
          const dist = (x: number) => Math.min(Math.abs(t - x), 180 - Math.abs(t - x));
          const opts4: [number, number][] = [[0, G_H], [glyphAng, G_BS], [90, G_V], [180 - glyphAng, G_FS]];
          let bestG = G_H, bd = Infinity;
          for (const [x, gg] of opts4) { const dd = dist(x); if (dd < bd) { bd = dd; bestG = gg; } }
          if (bestG === G_H && gy < 0) bestG = G_LOW;
          g.glyph[idx] = bestG;
        }
        L = Math.min(1.1, L * 0.7 + 0.3);
      } else {
        g.glyph[idx] = G_RAMP + rampIndex(L);
      }
      g.lvl[idx] = Math.max(1, Math.min(LEVELS - 1, Math.round((L / 1.05) * (LEVELS - 1))));
    }
  }

  // floor: lit dots around the feet, broken by the shadow
  if (opts.floor !== false && F[1] < -0.02) {
    const Lw = norm([-0.35, 1, 0.3]);
    const sp = m.spot;
    // each solid's bounding sphere projected on the floor along the light: a cheap first test
    const shadowDisk = preps.map((p) => {
      const k = p.sc[1] / Lw[1];
      return [p.sc[0] - Lw[0] * k, p.sc[2] - Lw[2] * k, (p.sr * 1.6) ** 2];
    });
    for (let r = 0; r < rows; r++) {
      const v = vTop - (r + 0.5) * s;
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        if (g.cov[idx] > 0) continue;
        const u = uLeft + (c + 0.5) * cw;
        const ox = C[0] * D0 + u * R[0] + v * U[0], oy = C[1] * D0 + u * R[1] + v * U[1], oz = C[2] * D0 + u * R[2] + v * U[2];
        const t = -oy / F[1];
        const px = ox + F[0] * t, pz = oz + F[2] * t;
        const dd = ((px - sp.x) / sp.rx) ** 2 + ((pz - sp.z) / sp.rz) ** 2;
        if (dd >= 1) continue;
        if ((r + c) & 1) continue;
        let I = 0.1 + (1 - dd) * 0.38;
        const P: V3 = [px, 0.01, pz];
        for (let k = 0; k < np; k++) {
          const sh = shadowDisk[k];
          if ((px - sh[0]) ** 2 + (pz - sh[1]) ** 2 > sh[2]) continue;
          if (hitRay(preps[k], P, Lw) > 0) { I *= 0.12; break; }
        }
        if (I < 0.035) continue;
        g.glyph[idx] = G_RAMP + Math.min(2, Math.floor(I * 7));
        g.cls[idx] = C_FLOOR;
        g.lvl[idx] = Math.max(1, Math.min(LEVELS - 1, Math.round(I * 2 * (LEVELS - 1))));
      }
    }
  }

  // cables, bands and ropes: strokes stepped across the cells, hidden behind the body
  for (const ln of scene.lines) {
    const pa = toCell(ln.a), pb = toCell(ln.b);
    const steps = Math.ceil(Math.max(Math.abs(pb[0] - pa[0]), Math.abs(pb[1] - pa[1])) * 2) + 1;
    const ang = ((Math.atan2(pb[1] - pa[1], (pb[0] - pa[0]) * a) * 180) / Math.PI + 180) % 180;
    const dist = (x: number) => Math.min(Math.abs(ang - x), 180 - Math.abs(ang - x));
    let gl = G_H, bd = Infinity;
    for (const [x, gg] of [[0, G_H], [glyphAng, G_BS], [90, G_V], [180 - glyphAng, G_FS]] as [number, number][]) { const dd = dist(x); if (dd < bd) { bd = dd; gl = gg; } }
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cc = Math.floor(pa[0] + (pb[0] - pa[0]) * t), rr = Math.floor(pa[1] + (pb[1] - pa[1]) * t);
      if (cc < 0 || rr < 0 || cc >= cols || rr >= rows) continue;
      const idx = rr * cols + cc;
      const dep = pa[2] + (pb[2] - pa[2]) * t;
      if (g.cov[idx] > 0 && g.depth[idx] < dep - 1) continue;
      g.glyph[idx] = gl; g.cls[idx] = C_CORD; g.lvl[idx] = 11;
    }
  }

  function toCell(p: V3): [number, number, number] {
    const u = dot(p, R), v = dot(p, U);
    return [(u - uLeft) / cw, (vTop - v) / s, D0 - dot(p, C)];
  }
}

export function rampIndex(L: number): number {
  const x = Math.max(0, Math.min(1, L / 1.1));
  return Math.min(RAMP.length - 1, Math.floor(x * RAMP.length));
}

