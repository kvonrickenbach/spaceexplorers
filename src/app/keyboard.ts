import { CHAPTER_ORDER } from './beats';
import { controller as c } from './controller';

/**
 * Global keyboard routing. Ignores auto-repeat, modifier shortcuts and focused inputs.
 * Handled on keydown so feedback starts immediately.
 */
export function installKeyboard() {
  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (c.phase !== 'show') return; // setup screen uses normal focus/buttons

    const key = e.key;
    const code = e.code;
    const isSpace = key === ' ' || code === 'Space';
    // Stop the page scrolling / buttons re-activating on Space/arrows.
    if (isSpace || key.startsWith('Arrow') || key === 'Enter') e.preventDefault();
    if (e.repeat) return;
    const k = key.length === 1 ? key.toLowerCase() : key;

    // Blackout: only B, master mute and fullscreen recovery work.
    if (c.blackout) {
      if (k === 'b') c.toggleBlackout();
      else if (k === 's') c.toggleSound();
      else if (k === 'f') c.toggleFullscreen();
      return;
    }

    // Mission menu has its own simple navigation.
    if (c.overlay === 'menu') {
      if (k === 'm' || key === 'Escape') c.setOverlay('menu');
      else if (key === 'ArrowRight' || key === 'ArrowDown') {
        c.menuIndex = (c.menuIndex + 1) % CHAPTER_ORDER.length;
        c.emit();
      } else if (key === 'ArrowLeft' || key === 'ArrowUp') {
        c.menuIndex = (c.menuIndex + CHAPTER_ORDER.length - 1) % CHAPTER_ORDER.length;
        c.emit();
      } else if (isSpace || key === 'Enter') c.goToChapter(CHAPTER_ORDER[c.menuIndex]);
      else if (k === 'b') c.toggleBlackout();
      else if (k === 's') c.toggleSound();
      else if (k === 'f') c.toggleFullscreen();
      return;
    }

    if (key === 'Escape') {
      if (c.overlay) c.setOverlay(c.overlay);
      return;
    }

    switch (k) {
      case ' ':
        c.primary();
        break;
      case 'Enter':
        break;
      case 'ArrowRight':
        c.next();
        break;
      case 'ArrowLeft':
        c.prev();
        break;
      case '1':
      case '2':
      case '3':
      case '4':
      case '5':
      case '6':
      case '7':
      case '8':
      case '9':
        c.select(Number(k));
        break;
      case 'r':
        c.reset();
        break;
      case 'p':
        c.photo();
        break;
      case 'm':
        c.setOverlay('menu');
        break;
      case 'n':
        c.setOverlay('notes');
        break;
      case 'h':
      case '?':
        c.setOverlay('help');
        break;
      case 'f':
        c.toggleFullscreen();
        break;
      case 's':
        c.toggleSound();
        break;
      case 'a':
        c.toggleMusic();
        break;
      case 'b':
        c.toggleBlackout();
        break;
      default:
        if (isSpace) c.primary();
    }
  };
  window.addEventListener('keydown', onKey, { capture: true });
  return () => window.removeEventListener('keydown', onKey, { capture: true });
}
