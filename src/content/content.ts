import mission from './mission.json';
import audioManifest from './audio-manifest.json';

export type ChapterId = 'welcome' | 'moon' | 'sun' | 'comet' | 'nebula' | 'galaxy' | 'camera' | 'finale';

export interface Hotspot {
  x: number;
  y: number;
  r: number;
  label?: string;
}

export interface PhotoEntry {
  id: string;
  chapterId: ChapterId;
  file: string;
  role: 'hero' | 'extra' | 'exposure' | 'game';
  title?: string;
  objectName?: string;
  verified?: boolean;
  credit?: string;
  prompt?: string;
  notes?: string;
  alt?: string;
  stage?: number;
  hotspots?: Hotspot[];
  /** "What is this cloud named after?" game (role 'game'). */
  game?: GameSpec;
}

export type ShapeKind = 'horse' | 'elephant' | 'flame' | 'tree' | 'jellyfish' | 'eagle' | 'crab' | 'cactus' | 'fish' | 'cat' | 'rabbit' | 'bird' | 'flower';

export interface GameSpec {
  /** Three pictures shown as choices; `answer` is one of them. */
  choices: [ShapeKind, ShapeKind, ShapeKind];
  answer: ShapeKind;
  /** Where the answer's outline sits on the photo: centre (fractions of width/height),
   *  height as a fraction of the photo's height, rotation in radians, mirrored. */
  pose: { x: number; y: number; h: number; rot?: number; flip?: boolean };
  /** Optional second, smaller match: after the outline lands, a copy flies here
   *  (e.g. the Christmas Tree's little upside-down Cone). Same units as `pose`. */
  echo?: { x: number; y: number; h: number; rot?: number; flip?: boolean };
  /** Spoken punchline for the presenter notes. */
  say?: string;
}

export interface ResolvedPhoto extends PhotoEntry {
  /** Inlined data URL when the file exists, otherwise null (placeholder is drawn instead). */
  src: string | null;
}

// Every file under src/assets is inlined at build time (data: URLs), so the release is a
// single HTML file that works from file:// without fetch.
const photoFiles = import.meta.glob('../assets/photos/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const audioFiles = import.meta.glob('../assets/audio/*.{mp3,wav,ogg,m4a}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const baseName = (p: string) => p.split('/').pop() ?? p;

const photoByName = new Map<string, string>();
for (const [path, url] of Object.entries(photoFiles)) photoByName.set(baseName(path).toLowerCase(), url);

const audioByStem = new Map<string, string>();
for (const [path, url] of Object.entries(audioFiles)) {
  const stem = baseName(path).replace(/\.[^.]+$/, '').toLowerCase();
  audioByStem.set(stem, url);
}

export const photos: ResolvedPhoto[] = (mission.photos as PhotoEntry[]).map((p) => ({
  ...p,
  hotspots: p.hotspots ?? [],
  src: photoByName.get((p.file ?? '').toLowerCase()) ?? null,
}));

/** The naming game's photos, in order. Missing files fall back to labelled placeholders. */
export function gameItems(): ResolvedPhoto[] {
  return photos.filter((p) => p.role === 'game' && p.game);
}

export function photoById(id: string): ResolvedPhoto | undefined {
  return photos.find((p) => p.id === id);
}

export function heroFor(chapter: ChapterId): ResolvedPhoto | undefined {
  return photos.find((p) => p.chapterId === chapter && p.role === 'hero');
}

/**
 * Space Camera assets. 'matched' only when single, stack and final exposures of the
 * same field are all supplied. 'partial' when the single and final are real but the
 * middle (stacked) frame is missing: that one frame is a visibly labelled illustration
 * (the finished photo dimmed). Otherwise the pretend fallback is used (visibly
 * labelled) and the finished photo is the first available of exposure-final,
 * galaxy hero, nebula hero — shown unchanged.
 */
export function cameraMode(): 'matched' | 'partial' | 'pretend' {
  const has = (id: string) => !!photoById(id)?.src;
  if (has('exposure-single') && has('exposure-final')) return has('exposure-stack') ? 'matched' : 'partial';
  return 'pretend';
}

export function cameraFinalPhoto(): ResolvedPhoto | undefined {
  for (const id of ['exposure-final', 'galaxy-hero', 'nebula-hero']) {
    const p = photoById(id);
    if (p?.src) return p;
  }
  return photoById('exposure-final');
}

/** Photo shown on a beat; the camera's finished photo is resolved at run time. */
export function resolveBeatPhotoId(photoId: string | undefined): string | undefined {
  if (photoId === 'exposure-final') return cameraFinalPhoto()?.id ?? photoId;
  return photoId;
}

export interface AudioEntry {
  id: string;
  stem: string;
  gain: number;
  cue?: string;
  priority?: string;
  url: string | null;
}

export const musicEntry: AudioEntry = {
  ...audioManifest.music,
  url: audioByStem.get(audioManifest.music.stem.toLowerCase()) ?? null,
};

export const effectEntries: AudioEntry[] = audioManifest.effects.map((e) => ({
  ...e,
  url: audioByStem.get(e.stem.toLowerCase()) ?? null,
}));

/** Preflight report for the setup screen only (never shown in audience mode). */
export interface PreflightItem {
  label: string;
  status: 'ok' | 'missing' | 'warn';
  detail: string;
  required: boolean;
}

export function preflight(): { items: PreflightItem[]; productionReady: boolean } {
  const items: PreflightItem[] = [];
  for (const p of photos) {
    const required = p.role === 'hero' || p.role === 'game';
    if (!p.src) {
      items.push({
        label: `Photo · ${p.title ?? p.id}`,
        status: required ? 'missing' : 'warn',
        detail: required
          ? `Missing ${p.role === 'game' ? 'naming-game' : 'hero'} photo. Add src/assets/photos/${p.file} and rebuild. A labelled placeholder is shown until then.`
          : `Optional — add src/assets/photos/${p.file} to include it.`,
        required,
      });
    } else if (required && !p.verified) {
      items.push({
        label: `Photo · ${p.title ?? p.id}`,
        status: 'warn',
        detail: `Present (${p.file}) but object identity not marked verified in mission.json.`,
        required,
      });
    } else {
      items.push({ label: `Photo · ${p.title ?? p.id}`, status: 'ok', detail: p.file, required });
    }
  }
  const allAudio = [musicEntry, ...effectEntries];
  for (const a of allAudio) {
    items.push({
      label: `Audio · ${a.id}`,
      status: a.url ? 'ok' : 'warn',
      detail: a.url ? 'Approved local file bundled' : 'No file — placeholder synth or silence',
      required: false,
    });
  }
  const productionReady = photos.filter((p) => p.role === 'hero' || p.role === 'game').every((p) => p.src && p.verified);
  return { items, productionReady };
}

/** Setup-only: try to decode every bundled photo; returns ids that fail. */
export function checkPhotoDecoding(): Promise<string[]> {
  return Promise.all(
    photos
      .filter((p) => p.src)
      .map(
        (p) =>
          new Promise<string | null>((resolve) => {
            const img = new Image();
            img.onload = () => resolve(img.naturalWidth > 0 ? null : p.id);
            img.onerror = () => resolve(p.id);
            img.src = p.src!;
          }),
      ),
  ).then((r) => r.filter((x): x is string => !!x));
}
