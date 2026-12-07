import { createRoot } from 'react-dom/client';
import nunito800 from '@fontsource/nunito/files/nunito-latin-800-normal.woff2?url';
import nunito700 from '@fontsource/nunito/files/nunito-latin-700-normal.woff2?url';
import { App } from './app/App';
import { controller } from './app/controller';
import { audio } from './audio/audio';
import { cometPose } from './visuals/expedition';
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
    const { p, away, len, L } = cometPose(window.innerWidth, window.innerHeight, s);
    return { p, away, len, sun: L.sun, nucleusR: L.nucleusR };
  },
  cameraMode: () => cameraMode(),
};

void loadFonts().finally(() => {
  createRoot(document.getElementById('root')!).render(<App />);
});
