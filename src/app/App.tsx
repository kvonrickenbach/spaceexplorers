import { LIFTOFF_NAME } from '../chapters/welcome';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { audio } from '../audio/audio';
import { checkPhotoDecoding, heroFor, photoById, preflight, resolveBeatPhotoId } from '../content/content';
import { placeholderFor } from '../visuals/placeholderPhotos';
import { drawIcon, PAL, type IconKind } from '../visuals/art';
import { PhotoViewer } from '../visuals/PhotoViewer';
import { Stage } from '../visuals/Stage';
import { BEATS, CHAPTER_LABEL, CHAPTER_ORDER } from './beats';
import { controller as c } from './controller';
import { ROCK_NAMES, ROCK_SIZES } from '../chapters/activities';
import { CueSheet } from './CueSheet';
import { installKeyboard } from './keyboard';
import { installTouch, SHOW_BAR_EVENT } from './touch';
import type { ChapterId } from '../content/content';

function isTouchDevice() {
  return typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
}

/** Phones/tablets: fill the screen and hold landscape where the browser allows it (Android; iPhone Safari ignores both). */
function goFullscreenLandscape() {
  const el = document.documentElement;
  if (document.fullscreenElement || !el.requestFullscreen) return;
  el.requestFullscreen()
    .then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('landscape'))
    .catch(() => {});
}

function useController() {
  useSyncExternalStore(c.subscribe, c.getVersion);
  return c;
}

/** Finale: every big photo from the show together (the five chapter heroes plus the
 *  nebula-game pictures and the finished Orion photo), each uncropped, with a name tag,
 *  under the question "Which one is your favorite?". */
const COLLAGE: { id: string | ChapterId; name: string }[] = [
  { id: 'moon', name: 'Moon' },
  { id: 'sun', name: 'Sun' },
  { id: 'comet', name: 'Comet' },
  { id: 'galaxy', name: 'Andromeda Galaxy' },
  { id: 'exposure-final', name: 'Orion Nebula' },
  { id: 'nebula', name: 'Rosette Nebula' },
  { id: 'game-horsehead', name: 'Horsehead Nebula' },
  { id: 'game-jellyfish', name: 'Jellyfish Nebula' },
  { id: 'game-eagle', name: 'Eagle Nebula' },
  { id: 'game-christmas-tree', name: 'Christmas Tree' },
];
const HERO_IDS: string[] = ['moon', 'sun', 'comet', 'nebula', 'galaxy'];

function Collage() {
  return (
    <div className="collage fade-in" data-testid="collage">
      {COLLAGE.map(({ id, name }) => {
        const p = HERO_IDS.includes(id) ? heroFor(id as ChapterId) : photoById(id);
        if (!p) return null;
        const src = p.src ?? placeholderFor(p);
        return (
          <figure key={id} className={p.src ? 'real' : 'placeholder'}>
            <img src={src} alt={p.alt ?? p.title ?? ''} draggable={false} />
            <span className="collage-name">{name}</span>
            {!p.src && <figcaption>Placeholder</figcaption>}
          </figure>
        );
      })}
    </div>
  );
}

export function App() {
  useController();
  useEffect(() => installKeyboard(), []);
  useEffect(() => installTouch(), []);
  const beat = c.beat;
  const inShow = c.phase === 'show';
  const photoVisible = inShow && (beat.scene === 'photo' || beat.scene === 'zoom') && beat.photoId;

  return (
    <div className={`app ${inShow ? 'in-show' : 'in-setup'} scene-${beat.scene}`}>
      <Stage />
      {photoVisible && <PhotoViewer key={beat.id} photoId={resolveBeatPhotoId(beat.photoId)!} zoomReveal={beat.scene === 'zoom'} />}
      {inShow && beat.scene === 'collage' && <Collage />}
      {inShow && <PresenterChrome />}
      {inShow && c.overlay === 'help' && <HelpOverlay />}
      {inShow && c.overlay === 'notes' && <NotesOverlay />}
      {inShow && c.overlay === 'menu' && <MissionMenu />}
      {inShow && c.blackout && <Blackout />}
      {!inShow && <SetupScreen />}
      <CueSheet printOnly />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Icons for DOM menus                                                  */
/* ------------------------------------------------------------------ */

const CHAPTER_ICON: Record<ChapterId, IconKind | 'school' | 'camera' | 'earth'> = {
  welcome: 'school',
  moon: 'moon',
  sun: 'sun',
  comet: 'comet',
  nebula: 'nebula',
  galaxy: 'galaxy',
  camera: 'camera',
  finale: 'earth',
};

function IconCanvas({ kind, size, lit = true }: { kind: IconKind | 'school' | 'camera' | 'earth'; size: number; lit?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const d = window.devicePixelRatio || 1;
    cv.width = size * d;
    cv.height = size * d;
    const ctx = cv.getContext('2d')!;
    ctx.scale(d, d);
    ctx.clearRect(0, 0, size, size);
    const m = size / 2;
    if (kind === 'school') {
      ctx.fillStyle = '#C47E63';
      ctx.fillRect(size * 0.14, size * 0.42, size * 0.72, size * 0.36);
      ctx.fillStyle = PAL.cream;
      ctx.beginPath();
      ctx.moveTo(size * 0.36, size * 0.42);
      ctx.lineTo(m, size * 0.24);
      ctx.lineTo(size * 0.64, size * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F3C77A';
      for (const x of [0.2, 0.32, 0.6, 0.72]) ctx.fillRect(size * x, size * 0.5, size * 0.07, size * 0.1);
      ctx.fillStyle = '#2F5E98';
      ctx.fillRect(size * 0.45, size * 0.6, size * 0.1, size * 0.18);
    } else if (kind === 'camera') {
      ctx.fillStyle = '#C9CFDA';
      ctx.beginPath();
      ctx.roundRect(size * 0.14, size * 0.3, size * 0.72, size * 0.46, size * 0.08);
      ctx.fill();
      ctx.fillStyle = '#26354F';
      ctx.beginPath();
      ctx.arc(m, size * 0.53, size * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PAL.amber;
      ctx.fillRect(size * 0.62, size * 0.22, size * 0.14, size * 0.1);
    } else if (kind === 'earth') {
      ctx.fillStyle = '#4A7FB0';
      ctx.beginPath();
      ctx.arc(m, m, size * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9DBF8A';
      ctx.beginPath();
      ctx.ellipse(m - size * 0.08, m - size * 0.06, size * 0.14, size * 0.1, 0.5, 0, Math.PI * 2);
      ctx.ellipse(m + size * 0.12, m + size * 0.12, size * 0.1, size * 0.07, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else drawIcon(ctx, kind, m, m, size * 0.8, lit);
  }, [kind, size, lit]);
  return <canvas ref={ref} style={{ width: size, height: size }} aria-hidden />;
}

/* ------------------------------------------------------------------ */
/* Presenter chrome: auto-hiding control bar + idle cursor              */
/* ------------------------------------------------------------------ */

function PresenterChrome() {
  const [barVisible, setBarVisible] = useState(false);
  const hideTimer = useRef<number | undefined>(undefined);
  const cursorTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      document.body.classList.remove('cursor-idle');
      clearTimeout(cursorTimer.current);
      cursorTimer.current = window.setTimeout(() => document.body.classList.add('cursor-idle'), 1500);
      // Deliberate pointer movement into the bottom control region summons the bar.
      if (e.clientY > window.innerHeight * 0.86) {
        setBarVisible(true);
        clearTimeout(hideTimer.current);
        hideTimer.current = window.setTimeout(() => setBarVisible(false), 2500);
      }
    };
    // Touch: a tap on the bottom edge (see touch.ts) shows the bar for a while.
    const onShowBar = () => {
      setBarVisible(true);
      clearTimeout(hideTimer.current);
      hideTimer.current = window.setTimeout(() => setBarVisible(false), 6000);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener(SHOW_BAR_EVENT, onShowBar);
    document.body.classList.add('cursor-idle');
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener(SHOW_BAR_EVENT, onShowBar);
      document.body.classList.remove('cursor-idle');
      clearTimeout(hideTimer.current);
      clearTimeout(cursorTimer.current);
    };
  }, []);

  // A new screen starts with the bar out of the way (it can cover the Moon rocks on a phone).
  const beatId = c.beat.id;
  useEffect(() => {
    clearTimeout(hideTimer.current);
    setBarVisible(false);
  }, [beatId]);

  const keepOpen = () => {
    clearTimeout(hideTimer.current);
    setBarVisible(true);
  };
  const scheduleHide = () => {
    clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setBarVisible(false), 1500);
  };
  // Buttons must not keep focus, or Space would re-click them.
  const act = (fn: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => {
    fn();
    e.currentTarget.blur();
  };
  const s = c.settings;
  return (
    <div
      className={`control-bar ${barVisible && !c.blackout ? 'visible' : ''}`}
      onPointerEnter={(e) => e.pointerType === 'mouse' && keepOpen()}
      onPointerLeave={(e) => e.pointerType === 'mouse' && scheduleHide()}
      onPointerDown={(e) => e.pointerType !== 'mouse' && window.dispatchEvent(new Event(SHOW_BAR_EVENT))}
      data-testid="control-bar"
    >
      <button onClick={act(() => c.prev())} title="Back (Left)">◀ Back</button>
      <button className="primary" onClick={act(() => c.primary())} title="Action (Space)">
        ● Action
      </button>
      <button onClick={act(() => c.next())} title="Next (Right)">Next ▶</button>
      {c.beat.scene === 'moon' &&
        ROCK_SIZES.map((n) => (
          <button key={n} className={c.moon.selected === n ? 'on' : ''} onClick={act(() => c.select(n))}>
            {ROCK_NAMES[n]}
          </button>
        ))}
      {c.beat.scene === 'welcome' &&
        c.liftoff.stage === LIFTOFF_NAME &&
        [0, 1, 2].map((i) => (
          <button key={i} className={c.robotPick === i ? 'on' : ''} onClick={act(() => c.select(i + 1))} title={`Robot name ${i + 1} (key ${i + 1})`}>
            {i + 1} {c.settings.robotNames?.[i] ?? ''}
          </button>
        ))}
      {c.beat.scene === 'shapes' &&
        c.shapes.phase === 1 &&
        [1, 2, 3].map((n) => (
          <button key={n} onClick={act(() => c.select(n as 1 | 2 | 3))} title={`Guess ${n}`}>
            Guess {n}
          </button>
        ))}
      {c.beat.scene === 'tails' &&
        c.tails.phase === 0 &&
        c.tails.item().choices.map((_, i) => i + 1).map((n) => (
          <button key={n} onClick={act(() => c.select(n as 1 | 2 | 3))} title={`Arrow ${n}`}>
            Arrow {n}
          </button>
        ))}
      {c.beat.scene === 'year' &&
        c.year.quarter >= 4 &&
        [3, 4, 5, 6, 7].map((n) => (
          <button key={n} onClick={act(() => c.select(n))} title={`${n} trips (key ${n})`}>
            {n} trips
          </button>
        ))}
      <button onClick={act(() => c.reset())} title="Reset (R)">↺ Reset</button>
      <button onClick={act(() => c.photo())} title="Photo (P)">Photo</button>
      <button onClick={act(() => c.setOverlay('menu'))} title="Missions (M)">Missions</button>
      <button className={s.soundEnabled ? 'on' : 'off'} onClick={act(() => c.toggleSound())} title="Sound (S)">
        {s.soundEnabled ? 'Sound on' : 'Sound off'}
      </button>
      <button className={s.musicEnabled ? 'on' : 'off'} onClick={act(() => c.toggleMusic())} title="Music (A)">
        {s.musicEnabled ? 'Music on' : 'Music off'}
      </button>
      <button onClick={act(() => c.toggleBlackout())} title="Blackout (B)">Blackout</button>
      <button onClick={act(() => c.toggleFullscreen())} title="Fullscreen (F)">Fullscreen</button>
      <button onClick={act(() => c.setOverlay('help'))} title="Help (H)">Keys</button>
      <button onClick={act(() => c.openSetup())} title="Back to setup (presenter only)">Setup</button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Overlays                                                             */
/* ------------------------------------------------------------------ */

export const KEY_ROWS: [string, string][] = [
  ['Space', 'Do the current action; if nothing is left, go to the next beat'],
  ['→ Right', 'Next beat (skips an activity or travel)'],
  ['← Left', 'Back one beat'],
  ['1 · 2 · 3', 'Small / medium / large rock (Moon)'],
  ['R', 'Reset / replay this activity'],
  ['P', 'Jump to this chapter’s photo · P again returns'],
  ['M', 'Mission menu (choose a destination)'],
  ['N', 'Presenter notes (visible on the projector!)'],
  ['F', 'Fullscreen (Esc exits)'],
  ['S', 'Sound on/off (music + effects)'],
  ['A', 'Music on/off'],
  ['B', 'Blackout on/off (returns to the same moment)'],
  ['H', 'This key list (visible on the projector!)'],
];

function HelpOverlay() {
  return (
    <div className="overlay help" data-testid="help-overlay" onClick={() => c.setOverlay('help')}>
      <div className="panel">
        <h2>Keys</h2>
        <table>
          <tbody>
            {KEY_ROWS.map(([k, d]) => (
              <tr key={k}>
                <th>{k}</th>
                <td>{d}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hint">H or Esc closes · On this beat, Space = {c.beat.primaryLabel}</p>
      </div>
    </div>
  );
}

function NotesOverlay() {
  const b = c.beat;
  const next = BEATS[c.beatIndex + 1];
  return (
    <div className="overlay notes" data-testid="notes-overlay" onClick={() => c.setOverlay('notes')}>
      <div className="panel">
        <h2>
          {b.id} · {CHAPTER_LABEL[b.chapter]}
          {b.placeholder ? ' (placeholder)' : ''}
        </h2>
        <p className="say">{b.notes.say}</p>
        <p>
          <strong>Keys:</strong> {b.notes.key}
        </p>
        <p>
          <strong>Screen:</strong> {b.notes.response}
        </p>
        {next && (
          <p className="hint">
            Next: {next.id} · {CHAPTER_LABEL[next.chapter]}
          </p>
        )}
        <p className="hint">Visible on the projector — N or Esc closes.</p>
      </div>
    </div>
  );
}

function MissionMenu() {
  return (
    <div className="overlay menu" data-testid="mission-menu">
      <div className="menu-grid">
        {CHAPTER_ORDER.map((ch, i) => (
          <button
            key={ch}
            className={`menu-card ${c.menuIndex === i ? 'focused' : ''} ${c.discovered.has(ch) ? 'found' : ''}`}
            onClick={(e) => {
              e.currentTarget.blur();
              c.goToChapter(ch);
            }}
            onPointerEnter={() => {
              c.menuIndex = i;
              c.emit();
            }}
          >
            <IconCanvas kind={CHAPTER_ICON[ch]} size={96} />
            <span>{CHAPTER_LABEL[ch]}</span>
          </button>
        ))}
      </div>
      <div className="menu-footer">
        <button
          className="small"
          onClick={(e) => {
            e.currentTarget.blur();
            c.resetAll();
          }}
        >
          Start over
        </button>
        <button
          className="small"
          onClick={(e) => {
            e.currentTarget.blur();
            c.setOverlay('menu');
          }}
        >
          Close
        </button>
      </div>
    </div>
  );
}

function Blackout() {
  return (
    <div className="blackout" data-testid="blackout">
      <svg viewBox="0 0 120 80" className="constellation" aria-hidden>
        <polyline points="10,60 34,40 58,48 82,22 108,30" fill="none" stroke="#3A4A6A" strokeWidth="1.5" />
        {[
          [10, 60],
          [34, 40],
          [58, 48],
          [82, 22],
          [108, 30],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#8796B5" />
        ))}
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Setup screen (before projection)                                     */
/* ------------------------------------------------------------------ */

function SetupScreen() {
  const s = c.settings;
  const report = preflight();
  const [showSheet, setShowSheet] = useState(false);
  const [broken, setBroken] = useState<string[]>([]);
  useEffect(() => {
    void checkPhotoDecoding().then(setBroken);
  }, []);
  const [testing, setTesting] = useState('');
  const moonPreview = BEATS.find((b) => b.id === 'M06')!.photoId!;

  const testMusic = async () => {
    await audio.unlock();
    setTesting('music');
    audio.setBeatMusic(true);
    setTimeout(() => {
      if (c.phase === 'setup') audio.setBeatMusic(false);
      setTesting('');
    }, 6000);
  };
  const testEffects = async () => {
    await audio.unlock();
    setTesting('effects');
    audio.play('rock-launch');
    setTimeout(() => audio.play('moon-impact'), 800);
    setTimeout(() => audio.play('discovery-chime'), 1700);
    setTimeout(() => setTesting(''), 2600);
  };

  return (
    <div className="setup" data-testid="setup">
      <div className="setup-inner">
        <header>
          <h1>MKA Junior K Blue Space Explorers</h1>
          <p className="sub">Presenter setup — do this before the projector is showing the class.</p>
          <button className="start" data-testid="start" onClick={() => {
              void c.startShow();
              if (isTouchDevice()) goFullscreenLandscape();
            }} autoFocus>
            Start the show ▶
          </button>
          <p className="sub small">
            Start unlocks sound. Then press <kbd>F</kbd> for fullscreen and <kbd>Space</kbd> on your cue. The control bar appears
            only if you move the pointer to the bottom edge.
          </p>
          <p className="sub small" data-testid="touch-hint">
            <b>On a phone or tablet:</b> turn it sideways. <b>Tap</b> the picture for the next step, <b>swipe</b> left or right
            to skip forward or back, and <b>tap the bottom edge</b> for the buttons (game choices, Missions, Reset).
          </p>
          {!report.productionReady && (
            <p className="warn-banner" data-testid="not-ready">
              Rehearsal build: one or more hero photos are missing or unverified (placeholders will be shown, clearly labelled).
            </p>
          )}
        </header>

        <section>
          <h2>Sound</h2>
          <label>
            Music level <span>{Math.round(s.musicGain * 100)}%</span>
            <input type="range" min={0} max={0.6} step={0.01} value={s.musicGain} onChange={(e) => c.updateSettings({ musicGain: +e.target.value })} />
          </label>
          <label>
            Effects level <span>{Math.round(s.effectsGain * 100)}%</span>
            <input type="range" min={0} max={1} step={0.01} value={s.effectsGain} onChange={(e) => c.updateSettings({ effectsGain: +e.target.value })} />
          </label>
          <div className="row">
            <button onClick={testMusic} disabled={testing !== ''}>
              {testing === 'music' ? 'Playing music…' : 'Test music'}
            </button>
            <button onClick={testEffects} disabled={testing !== ''}>
              {testing === 'effects' ? 'Playing effects…' : 'Test effects'}
            </button>
          </div>
          <label className="check">
            <input type="checkbox" checked={s.soundEnabled} onChange={(e) => c.updateSettings({ soundEnabled: e.target.checked })} /> Sound on at start
            (uncheck for a silent show)
          </label>
          <label className="check">
            <input type="checkbox" checked={s.musicEnabled} onChange={(e) => c.updateSettings({ musicEnabled: e.target.checked })} /> Music on at start
          </label>
          <label className="check">
            <input type="checkbox" checked={s.placeholderSounds} onChange={(e) => c.updateSettings({ placeholderSounds: e.target.checked })} /> Use built-in
            placeholder sounds where no approved file exists
          </label>
        </section>

        <section>
          <h2>Photo display (projector adjustment)</h2>
          <p className="sub small">Changes only how photos are shown on screen. The photo files are never altered.</p>
          <div className="display-adjust">
            <div className="preview">
              <PhotoPreview photoId={moonPreview} />
            </div>
            <div>
              <label>
                Brightness <span>{s.photoBrightness.toFixed(2)}×</span>
                <input type="range" min={0.7} max={1.6} step={0.05} value={s.photoBrightness} onChange={(e) => c.updateSettings({ photoBrightness: +e.target.value })} />
              </label>
              <label>
                Contrast <span>{s.photoContrast.toFixed(2)}×</span>
                <input type="range" min={0.7} max={1.5} step={0.05} value={s.photoContrast} onChange={(e) => c.updateSettings({ photoContrast: +e.target.value })} />
              </label>
              <button onClick={() => c.updateSettings({ photoBrightness: 1, photoContrast: 1 })}>Reset display</button>
            </div>
          </div>
        </section>

        <section>
          <h2>Robot helper</h2>
          <p className="sub small">The class picks the robot’s name at the start (keys 1, 2, 3 — Space keeps name 1). The robot is silent: you read its speech bubbles aloud.</p>
          <div className="robot-names">
            {[0, 1, 2].map((i) => (
              <label key={i}>
                Name {i + 1}
                <input
                  type="text"
                  maxLength={12}
                  value={s.robotNames?.[i] ?? ''}
                  onChange={(e) => {
                    const names = [...(s.robotNames ?? ['BEEP', 'ZIGGY', 'COSMO'])] as [string, string, string];
                    names[i] = e.target.value.toUpperCase();
                    c.updateSettings({ robotNames: names });
                  }}
                  onKeyDown={(e) => e.stopPropagation()}
                />
              </label>
            ))}
          </div>
        </section>

        <section>
          <h2>Motion</h2>
          <div className="row">
            {(['auto', 'on', 'off'] as const).map((m) => (
              <label key={m} className="check">
                <input type="radio" name="rm" checked={s.reducedMotion === m} onChange={() => c.updateSettings({ reducedMotion: m })} />
                {m === 'auto' ? `Follow computer setting (${c.systemReducedMotion ? 'reduced' : 'standard'})` : m === 'on' ? 'Reduced motion' : 'Standard motion'}
              </label>
            ))}
          </div>
        </section>

        <section>
          <h2>Asset check</h2>
          <ul className="preflight" data-testid="preflight">
            {broken.map((id) => (
              <li key={`broken-${id}`} className="missing">
                <span className="dot" />
                <strong>Photo · {id}</strong> — file is bundled but could not be decoded. Re-export it as JPEG/PNG and rebuild. A
                labelled placeholder is shown instead.
              </li>
            ))}
            {audio.decodeErrors.map((id) => (
              <li key={`abroken-${id}`} className="warn">
                <span className="dot" />
                <strong>Audio · {id}</strong> — file could not be decoded; placeholder or silence is used.
              </li>
            ))}
            {report.items.map((it) => (
              <li key={it.label} className={it.status}>
                <span className="dot" />
                <strong>{it.label}</strong> — {it.detail}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>Printed cue sheet</h2>
          <div className="row">
            <button onClick={() => window.print()}>Print cue sheet</button>
            <button onClick={() => setShowSheet((v) => !v)}>{showSheet ? 'Hide preview' : 'Preview'}</button>
          </div>
          {showSheet && <CueSheet />}
        </section>
      </div>
    </div>
  );
}

function PhotoPreview({ photoId }: { photoId: string }) {
  const s = c.settings;
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    const p = photoById(photoId);
    if (p) setSrc(p.src ?? placeholderFor(p));
  }, [photoId]);
  if (!src) return null;
  return <img src={src} alt="" style={{ filter: `brightness(${s.photoBrightness}) contrast(${s.photoContrast})` }} />;
}
