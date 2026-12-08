/** Presenter settings. Stored locally if the browser allows it; never required. */
export interface Settings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  musicGain: number;
  effectsGain: number;
  placeholderSounds: boolean;
  reducedMotion: 'auto' | 'on' | 'off';
  /** Non-destructive projector adjustment applied to the photo viewer only (CSS filter). */
  photoBrightness: number;
  photoContrast: number;
  /** The robot helper's three name choices; the class votes with keys 1–3 (Space keeps the first). */
  robotName: string;
}

export const DEFAULT_SETTINGS: Settings = {
  soundEnabled: true,
  musicEnabled: true,
  musicGain: 0.15,
  effectsGain: 0.35,
  placeholderSounds: true,
  reducedMotion: 'auto',
  photoBrightness: 1,
  photoContrast: 1,
  robotName: 'COSMO',
};

const KEY = 'lse-settings-v1';

export function loadSettings(): Settings {
  try {
    const raw = window.localStorage?.getItem(KEY);
    if (raw) {
      const s = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } as Settings;
      if (typeof s.robotName !== 'string' || !s.robotName.trim()) s.robotName = DEFAULT_SETTINGS.robotName;
      delete (s as { robotNames?: unknown }).robotNames; // 0.14.0 three-name vote, retired
      return s;
    }
  } catch {
    /* storage unavailable under some file:// policies — defaults are fine */
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(s: Settings) {
  try {
    window.localStorage?.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}
