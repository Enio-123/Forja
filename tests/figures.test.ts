import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../src/data/exercises';
import { cycleMs, poseAt, stillMs } from '../src/data/figures';
import { C_FLOOR, C_HL1, C_HL2, getModel, makeGrid, rasterize, sceneAt } from '../src/render/engine';
import { lowestY } from '../src/render/rig';

const COLS = 120, ROWS = 80;
const times = (ms: number, still: number) => [0, ms * 0.25, ms * 0.5, ms * 0.75, still];

describe('bonecos 3D', () => {
  it('todo exercício monta um modelo com câmera e limites válidos', () => {
    for (const e of EXERCISES) {
      const m = getModel(e.id);
      for (const v of [m.bounds.u0, m.bounds.u1, m.bounds.v0, m.bounds.v1, m.depth.near, m.depth.far]) expect(Number.isFinite(v), e.id).toBe(true);
      expect(m.bounds.u1 - m.bounds.u0, e.id).toBeGreaterThan(10);
      expect(m.bounds.v1 - m.bounds.v0, e.id).toBeGreaterThan(10);
    }
  });

  it('o corpo nunca atravessa o chão e as peças têm coordenadas finitas', () => {
    for (const e of EXERCISES) {
      const m = getModel(e.id);
      for (const t of times(cycleMs(m.anim), stillMs(m.anim))) {
        const body = m.place(poseAt(m.anim, t));
        expect(lowestY(body), `${e.id} @${Math.round(t)}ms`).toBeGreaterThan(-0.6);
        const scene = sceneAt(m, t);
        for (const s of scene.solids) {
          const pts = s.k === 0 ? [s.c] : s.k === 1 ? [s.a, s.b] : [s.lo, s.hi];
          for (const p of pts) for (const c of p) expect(Number.isFinite(c), e.id).toBe(true);
        }
      }
    }
  });

  it('desenha a figura inteira dentro do quadro, com o músculo principal em destaque', () => {
    const g = makeGrid(COLS, ROWS);
    for (const e of EXERCISES) {
      const m = getModel(e.id);
      // the main muscle glows in the strong orange; whole-body moves light everything in the soft one
      const strong = Object.values(m.hl).includes(1);
      const want = strong ? C_HL1 : C_HL2;
      let highlighted = 0;
      for (const t of times(cycleMs(m.anim), stillMs(m.anim))) {
        rasterize(m, t, g, { aspect: 0.6, floor: true });
        let figure = 0, onBorder = 0;
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
          const i = r * COLS + c;
          if (!g.glyph[i] || g.cls[i] === C_FLOOR) continue;
          figure++;
          if (g.cls[i] === want) highlighted++;
          if (r === 0 || c === 0 || c === COLS - 1) onBorder++;
        }
        expect(figure, `${e.id} @${Math.round(t)}ms`).toBeGreaterThan(250);
        expect(onBorder, `${e.id} cortado na borda @${Math.round(t)}ms`).toBe(0);
      }
      expect(highlighted, `${e.id}: músculo principal visível`).toBeGreaterThan(20);
    }
  });
});
