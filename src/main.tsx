import { createRoot } from 'react-dom/client';
import nunito800 from '@fontsource/nunito/files/nunito-latin-800-normal.woff2?url';
import nunito700 from '@fontsource/nunito/files/nunito-latin-700-normal.woff2?url';
import { App } from './app/App';
import { controller } from './app/controller';
import { audio } from './audio/audio';
import { cometState } from './visuals/expedition';
import { EARTH_R, sunEarthPx, sunSpotPx } from './visuals/sun';
import { gameCards } from './visuals/shapesScene';
import { cameraMode } from './content/content';
import './styles.css';

// Bundled font (inlined as a data URL — no remote fonts). Falls back to system fonts if it fails.
async function loadFonts() {
  try {
    const faces = [new FontFace('Nunito', `url(${nunito800})`, { weight: '800' }), new FontFace('Nunito', `url(${nunito700})`, { weight: '700' })];
    await Promise.all(faces.map(async (f) => document.fonts.add(await f.load())));
  } catch {
    /* system font fallback */
  }
}

// Read-only hook for automated tests (no UI, no data collection).
(window as unknown as { __lse: unknown }).__lse = {
  state: () => controller.snapshot(),
  audio: () => audio.debug(),
  log: () => controller.log.slice(),
  cometPose: (s: number) => {
    const { p, away, len, L } = cometState(window.innerWidth, window.innerHeight, s, s, 1);
    return { p, away, len, sun: L.sun, nucleusR: L.nucleusR };
  },
  cameraMode: () => cameraMode(),
  gameCards: () => gameCards(window.innerWidth, window.innerHeight, 1),
  sunGeom: () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const S = Math.min(w, h);
    const spots = [0, 1, 2, 3, 4].map((i) => {
      const p = sunSpotPx(w, h, i);
      return { x: p.x, y: p.y, ring: Math.max(p.r * 1.8, S * 0.03) };
    });
    const e = sunEarthPx(w, h);
    return { spots, sunR: sunSpotPx(w, h, 0).R, earthR: EARTH_R * sunSpotPx(w, h, 0).R, earthAt: { x: e.x, y: e.y } };
  },
};

void loadFonts().finally(() => {
  createRoot(document.getElementById('root')!).render(<App />);
});
