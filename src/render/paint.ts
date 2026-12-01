// Draws a rendered grid on a 2D canvas: glyphs when they are big enough to be
// read, a fine dot matrix on small thumbnails.

import { GLYPHS, LEVELS, type Grid } from './engine';

type Stop = [number, string];

// colour ramps per class: body, primary muscle, secondary muscle, metal, matte, floor, cable
const RAMPS: Stop[][] = [
  [[0, '#3a2f28'], [0.3, '#8e7f74'], [0.62, '#e6dace'], [1, '#ffffff']],
  [[0, '#4a1800'], [0.3, '#c2540d'], [0.62, '#ff7a1a'], [1, '#ffc996']],
  [[0, '#3a2416'], [0.3, '#9c6644'], [0.62, '#eaa97a'], [1, '#ffe1c6']],
  [[0, '#1b1f23'], [0.35, '#59636c'], [0.72, '#b9c4cc'], [1, '#f4f8fb']],
  [[0, '#16110e'], [0.35, '#3a312b'], [0.72, '#6b5e55'], [1, '#918378']],
  [[0, '#140f0c'], [0.35, '#3b2f27'], [0.72, '#6f5e51'], [1, '#8b7767']],
  [[0, '#1f2226'], [0.35, '#6c757c'], [0.72, '#b2bbc2'], [1, '#e3e9ed']]
];

const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

function sample(stops: Stop[], x: number): string {
  for (let i = 1; i < stops.length; i++) {
    if (x <= stops[i][0]) {
      const [x0, c0] = stops[i - 1], [x1, c1] = stops[i];
      const t = (x - x0) / (x1 - x0 || 1);
      const a = hex(c0), b = hex(c1);
      return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)})`;
    }
  }
  return stops[stops.length - 1][1];
}

/** COLORS[cls * LEVELS + lvl] */
export const COLORS: string[] = RAMPS.flatMap((r) => Array.from({ length: LEVELS }, (_, i) => sample(r, i / (LEVELS - 1))));

export interface Metrics { cellW: number; cellH: number; fontPx: number; x0: number; y0: number; dots: boolean }

export const FONT = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const buckets: number[][] = Array.from({ length: COLORS.length * 2 }, () => []);

export function paint(ctx: CanvasRenderingContext2D, g: Grid, m: Metrics) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const b of buckets) b.length = 0;
  const n = g.cols * g.rows;
  for (let i = 0; i < n; i++) {
    const gi = g.glyph[i];
    if (!gi) continue;
    const key = g.cls[i] * LEVELS + g.lvl[i];
    buckets[key * 2 + (GLYPHS[gi].bold ? 1 : 0)].push(i);
  }
  if (m.dots) {
    for (let k = 0; k < COLORS.length; k++) {
      const list = buckets[k * 2].concat(buckets[k * 2 + 1]);
      if (!list.length) continue;
      ctx.fillStyle = COLORS[k];
      for (const i of list) {
        const c = i % g.cols, r = (i / g.cols) | 0;
        const lv = g.lvl[i] / (LEVELS - 1);
        const w = m.cellW * (0.45 + 0.55 * Math.min(1, lv * 1.3));
        const h = Math.min(m.cellH, w * 1.15);
        ctx.fillRect(m.x0 + c * m.cellW + (m.cellW - w) / 2, m.y0 + r * m.cellH + (m.cellH - h) / 2, w, h);
      }
    }
    return;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const bold of [0, 1]) {
    ctx.font = `${bold ? 700 : 400} ${m.fontPx}px ${FONT}`;
    for (let k = 0; k < COLORS.length; k++) {
      const list = buckets[k * 2 + bold];
      if (!list.length) continue;
      ctx.fillStyle = COLORS[k];
      for (const i of list) {
        const c = i % g.cols, r = (i / g.cols) | 0;
        ctx.fillText(GLYPHS[g.glyph[i]].ch, m.x0 + (c + 0.5) * m.cellW, m.y0 + (r + 0.55) * m.cellH);
      }
    }
  }
}
