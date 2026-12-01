import { useEffect, useMemo, useRef, useState } from 'react';
import { stillMs } from '../data/figures';
import { getModel, makeGrid, rasterize } from '../render/engine';
import { FONT, paint } from '../render/paint';

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

let fontReady: Promise<unknown> | null = null;
function loadFont() {
  if (!fontReady) {
    fontReady = typeof document !== 'undefined' && document.fonts
      ? Promise.all([document.fonts.load(`400 12px ${FONT}`), document.fonts.load(`700 12px ${FONT}`)]).catch(() => null)
      : Promise.resolve();
  }
  return fontReady;
}

/**
 * Animated demonstration of an exercise: a 3D body drawn with characters,
 * lit from the front, with the worked muscles in orange.
 * `fill` makes it take the size of its parent instead of `size`.
 */
export function Figure({ exerciseId, size = 180, height, playing = true, fill = false, className = '' }: {
  exerciseId: string; size?: number; height?: number; playing?: boolean; fill?: boolean; className?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const time = useRef<number | null>(null);
  const [box, setBox] = useState({ w: size, h: height ?? size });
  // drops the text resolution a step at a time on devices that cannot keep up
  const [quality, setQuality] = useState(1);
  const model = useMemo(() => getModel(exerciseId), [exerciseId]);
  const active = playing && !reduced();

  useEffect(() => {
    if (!fill) { setBox({ w: size, h: height ?? size }); return; }
    const el = wrap.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => {
      const r = e.contentRect;
      setBox((b) => (Math.abs(b.w - r.width) < 1 && Math.abs(b.h - r.height) < 1 ? b : { w: Math.round(r.width), h: Math.round(r.height) }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fill, size, height]);

  useEffect(() => { time.current = null; }, [exerciseId]);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv || box.w < 8 || box.h < 8) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(box.w * dpr);
    cv.height = Math.round(box.h * dpr);
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    // Up to 90 text rows: fine enough to read the body. Glyphs stay at least 7 device pixels tall so they
    // still read as characters; small thumbnails switch to a dot matrix instead.
    const thumb = box.h < 130;
    const cellH = thumb ? Math.max(1.5, box.h / 44) * dpr : Math.max(7, (box.h / (90 * quality)) * dpr);
    const cellW = cellH * 0.6;
    const cols = Math.max(4, Math.floor(cv.width / cellW)), rows = Math.max(4, Math.floor(cv.height / cellH));
    const grid = makeGrid(cols, rows);
    const metrics = { cellW, cellH, fontPx: cellH, x0: (cv.width - cols * cellW) / 2, y0: (cv.height - rows * cellH) / 2, dots: thumb };
    const draw = (ms: number) => { rasterize(model, ms, grid, { aspect: 0.6, floor: !thumb }); paint(ctx, grid, metrics); };
    // still pictures rest on the most telling pose (the end of the movement unless the figure says otherwise)
    if (time.current === null) time.current = stillMs(model.anim);
    let alive = true;
    draw(time.current);
    loadFont().then(() => { if (alive && time.current !== null) draw(time.current); });
    if (!active) return () => { alive = false; };

    let raf = 0, visible = true, last = -1e9, cost = 0, frames = 0;
    let start = performance.now() - time.current;
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '60px' }) : null;
    io?.observe(cv);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) { start = now - (time.current ?? 0); return; }
      if (now - last < 33) return; // about 30 frames per second is plenty for text
      last = now;
      time.current = now - start;
      const t0 = performance.now();
      draw(time.current);
      cost = frames++ ? cost * 0.85 + (performance.now() - t0) * 0.15 : performance.now() - t0;
      if (frames > 12 && cost > 24 && quality > 0.62) { frames = 0; setQuality((q) => Math.max(0.6, q * 0.85)); }
    };
    raf = requestAnimationFrame(loop);
    return () => { alive = false; cancelAnimationFrame(raf); io?.disconnect(); };
  }, [model, box.w, box.h, active, quality]);

  if (fill) {
    return (
      <div ref={wrap} className={`figure-fill ${className}`}>
        <canvas ref={canvas} style={{ width: box.w, height: box.h, display: 'block' }} aria-hidden="true" />
      </div>
    );
  }
  return <canvas ref={canvas} className={`figure ${className}`} style={{ width: box.w, height: box.h, display: 'block' }} aria-hidden="true" />;
}
