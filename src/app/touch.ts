import { controller as c } from './controller';
import { hitSelector } from '../visuals/scenes';

/**
 * Phone / tablet control. Touch only (pen too); mouse and keyboard behave exactly as before.
 *  - tap the picture          = Space (the next step)
 *  - swipe left / right       = Next / Back (the arrow keys; a quick flick in the telescope scene)
 *  - tap the bottom edge      = show the button bar (game choices, Missions, Reset…)
 *  - Moon: tapping a rock picks it; camera game: tapping the sky picks that spot.
 */
export const SHOW_BAR_EVENT = 'lse:show-bar';
const BOTTOM_EDGE = 0.85; // fraction of the screen height
const SWIPE_PX = 60;

export function installTouch() {
  let start: { x: number; y: number; t: number; id: number } | null = null;

  const ignored = (t: EventTarget | null) =>
    t instanceof Element && !!t.closest('button, input, select, textarea, a, label, .control-bar, .overlay, .setup, [data-testid=setup]');

  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    if (c.phase !== 'show' || ignored(e.target)) return;
    start = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
  };

  const onUp = (e: PointerEvent) => {
    if (!start || e.pointerId !== start.id) return;
    const s = start;
    start = null;
    if (c.phase !== 'show') return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    const w = window.innerWidth;
    const h = window.innerHeight;

    if (c.blackout) {
      c.toggleBlackout();
      return;
    }
    if (c.overlay) return; // menus/help/notes handle their own taps

    // Swipe. In the telescope scene a slow drag steers the telescope, so only a quick flick counts there.
    const quick = performance.now() - s.t < 350;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5 && (c.beat.scene !== 'search' || quick)) {
      if (dx < 0) c.next();
      else c.prev();
      return;
    }
    if (Math.hypot(dx, dy) > 24 || performance.now() - s.t > 800) return; // a drag, not a tap

    // Moon rocks sit low on the screen: a tap on one picks it before the bottom-edge check.
    if (c.beat.scene === 'moon' && !c.transition) {
      const rock = hitSelector(w, h, e.clientX, e.clientY);
      if (rock) {
        c.select(rock);
        return;
      }
    }
    if (e.clientY > h * BOTTOM_EDGE) {
      window.dispatchEvent(new Event(SHOW_BAR_EVENT));
      return;
    }
    if (c.transition) return;
    if (c.beat.scene === 'camera') {
      if (c.pickSky(e.clientX / w, e.clientY / h)) return;
    } else if (c.beat.scene === 'search') {
      c.telescope.pointerMove(e.clientX / w, e.clientY / h);
    }
    c.primary();
  };

  const onCancel = () => (start = null);
  window.addEventListener('pointerdown', onDown, { capture: true });
  window.addEventListener('pointerup', onUp, { capture: true });
  window.addEventListener('pointercancel', onCancel, { capture: true });
  return () => {
    window.removeEventListener('pointerdown', onDown, { capture: true });
    window.removeEventListener('pointerup', onUp, { capture: true });
    window.removeEventListener('pointercancel', onCancel, { capture: true });
  };
}
