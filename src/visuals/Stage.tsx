import { useEffect, useRef } from 'react';
import { controller as c } from '../app/controller';
import { drawFrame, hitSelector } from './scenes';

/**
 * Full-screen audience canvas. One requestAnimationFrame loop drives the scene
 * clock and drawing; it stops drawing while blacked out or on a settled photo.
 */
export function Stage() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d', { alpha: false })!;
    let raf = 0;
    let last = performance.now();
    let cssW = 0;
    let cssH = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = window.innerWidth;
      cssH = window.innerHeight;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    const frame = (t: number) => {
      const dt = t - last;
      last = t;
      c.tick(dt);
      const settledPhoto = c.beat.scene === 'photo' && !c.transition;
      if (c.phase === 'show' && !c.blackout && !settledPhoto) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = 1;
        drawFrame({
          ctx,
          w: cssW,
          h: cssH,
          S: Math.min(cssW, cssH),
          dpr,
          c,
          now: c.clock.now,
          still: c.reducedMotion,
        });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const toFrac = (e: PointerEvent) => ({ x: e.clientX / cssW, y: e.clientY / cssH });
    const onMove = (e: PointerEvent) => {
      if (c.phase !== 'show' || c.blackout || c.overlay) return;
      if (c.beat.scene === 'search' && !c.transition) {
        const p = toFrac(e);
        c.telescope.pointerMove(p.x, p.y);
      }
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return; // touch and pen: see app/touch.ts
      if (c.phase !== 'show' || c.blackout || c.overlay || c.transition) return;
      if (c.beat.scene === 'moon') {
        const s = hitSelector(cssW, cssH, e.clientX, e.clientY);
        if (s) c.select(s);
      } else if (c.beat.scene === 'camera') {
        const p = toFrac(e);
        c.pickSky(p.x, p.y);
      }
    };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
    };
  }, []);

  return <canvas ref={ref} className="stage" aria-label="Audience screen" />;
}
