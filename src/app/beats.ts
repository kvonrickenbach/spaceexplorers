import type { ChapterId } from '../content/content';

export type SceneKind =
  | 'welcome'
  | 'search'
  | 'zoom'
  | 'moon'
  | 'photo'
  | 'comet-placeholder'
  | 'nebula-placeholder'
  | 'galaxy-placeholder'
  | 'camera-placeholder'
  | 'finale';

export interface BeatNotes {
  say: string;
  key: string;
  response: string;
}

export interface Beat {
  /** Stable script ID from 01-show-script.md (W01, T01, M02 …). */
  id: string;
  chapter: ChapterId;
  scene: SceneKind;
  /** Ambient music plays on this beat (fades out on photo/speech holds). */
  music: boolean;
  /** Arrive via the shared star-travel transition when advancing forward. */
  travelIn?: boolean;
  /** Arrive via the rocket lift-off from the school (first leg only). */
  launchIn?: boolean;
  /** Photo shown on this beat (photo scenes and the telescope zoom). */
  photoId?: string;
  /** Short title that briefly appears on arrival. */
  title?: string;
  /** What Space does here, for notes/help. */
  primaryLabel: string;
  notes: BeatNotes;
  placeholder?: boolean;
}

/**
 * The linear default route. Comet → finale are Task C placeholders at this checkpoint.
 * Notes text is the presenter cue from the show script (setup/recovery overlay only).
 */
export const BEATS: Beat[] = [
  {
    id: 'W01',
    chapter: 'welcome',
    scene: 'welcome',
    music: true,
    title: 'MKA Junior K Blue Space Explorers',
    primaryLabel: 'Blast off (rocket lifts off from school, then the telescope search)',
    notes: {
      say: '“Hi! I take pictures of things in space. Look — it’s our school! And there’s a rocket ship right outside. Want to come on a space adventure with me?” Show the real lens and camera (press B for a calm dark screen while you do). Then: “Let’s climb aboard. Hands up. Three, two, one, blast off!”',
      key: 'B / B for the telescope demo · Space on “blast off”',
      response: 'Rocket lifts off past the school into the night sky (~3.4 s), then the telescope search waits.',
    },
  },
  {
    id: 'T01',
    chapter: 'welcome',
    scene: 'search',
    music: true,
    launchIn: true,
    primaryLabel: 'Assisted find (reticle glides to the Moon)',
    notes: {
      say: '“The Moon is hiding in the sky. Can you point to it?” If no response: “Let’s look over here.”',
      key: 'Trackpad moves the circle · or Space = assisted find',
      response: 'Circle finds the Moon, glows and chimes once. Then Space zooms.',
    },
  },
  {
    id: 'T02',
    chapter: 'welcome',
    scene: 'zoom',
    music: false,
    photoId: 'moon-hero',
    primaryLabel: 'Enter the crater activity',
    notes: {
      say: '“Make a little telescope with your hands. Let’s see it up close!” Then: “Can you see all those circles?” Say “this is my photo” only once a real photo is in.',
      key: 'Space (zoom happens on arrival) · Space again = crater activity',
      response: '1.5–2 s zoom to the Moon picture, then hold.',
    },
  },
  {
    id: 'M01',
    chapter: 'moon',
    scene: 'moon',
    music: true,
    title: 'The Moon',
    primaryLabel: 'THROW the selected rock (repeats; never advances)',
    notes: {
      say: '“Those circles are holes called craters. Let’s try a tiny space rock.” (1) — “Pick up your pretend rock. Three, two, one, THROW!” (Space) — “What about a GIANT rock?” (5) — “Three, two, one, THROW!” (Space) — then turns: “Who wants to pick the next rock?” (1–5, Space) and count the craters together (counter top-right).',
      key: '1–5 choose rock (tiny → giant) · Space on THROW · P or Right = real photo',
      response: 'Rock flies ~0.8 s, dusty thump, crater stays. Next rock is ready ~1.5 s after the press.',
    },
  },
  {
    id: 'M06',
    chapter: 'moon',
    scene: 'photo',
    music: false,
    photoId: 'moon-hero',
    primaryLabel: 'Fly to the comet',
    notes: {
      say: '“Space rocks really did hit the Moon and leave holes. Can you point to a big crater? A little one?” Then: “Next stop: an icy space rock. Ready to fly?”',
      key: 'Space on “fly” · P returns to the craters',
      response: 'Full real photo holds until you press.',
    },
  },
  {
    id: 'C01',
    chapter: 'comet',
    scene: 'comet-placeholder',
    music: true,
    travelIn: true,
    title: 'A Comet',
    placeholder: true,
    primaryLabel: 'Show comet photo (activity arrives in Task C)',
    notes: { say: 'Comet activity is a Task C placeholder.', key: 'Space / Right', response: 'Placeholder scene.' },
  },
  {
    id: 'C04',
    chapter: 'comet',
    scene: 'photo',
    music: false,
    photoId: 'comet-hero',
    primaryLabel: 'Fly to the space cloud',
    notes: { say: '“Here’s a comet I photographed. Can you find its tail?”', key: 'Space', response: 'Photo holds.' },
  },
  {
    id: 'N01',
    chapter: 'nebula',
    scene: 'nebula-placeholder',
    music: true,
    travelIn: true,
    title: 'A Space Cloud',
    placeholder: true,
    primaryLabel: 'Show nebula photo (activity arrives in Task C)',
    notes: { say: 'Nebula activity is a Task C placeholder.', key: 'Space / Right', response: 'Placeholder scene.' },
  },
  {
    id: 'N05',
    chapter: 'nebula',
    scene: 'photo',
    music: false,
    photoId: 'nebula-hero',
    primaryLabel: 'Fly to the galaxy',
    notes: { say: '“What colors can you see?” (Only call it a star nursery once the object is verified.)', key: 'Space', response: 'Photo holds.' },
  },
  {
    id: 'G01',
    chapter: 'galaxy',
    scene: 'galaxy-placeholder',
    music: true,
    travelIn: true,
    title: 'More Stars!',
    placeholder: true,
    primaryLabel: 'Show galaxy photo (activity arrives in Task C)',
    notes: { say: 'Galaxy activity is a Task C placeholder.', key: 'Space / Right', response: 'Placeholder scene.' },
  },
  {
    id: 'G06',
    chapter: 'galaxy',
    scene: 'photo',
    music: false,
    photoId: 'galaxy-hero',
    primaryLabel: 'Go to the space camera',
    notes: { say: '“A galaxy is a huge family of stars. We live in a galaxy called the Milky Way.”', key: 'Space', response: 'Photo holds.' },
  },
  {
    id: 'E01',
    chapter: 'camera',
    scene: 'camera-placeholder',
    music: true,
    travelIn: true,
    title: 'Space Camera',
    placeholder: true,
    primaryLabel: 'Fly home (camera activity arrives in Task C)',
    notes: { say: 'Space Camera is a Task C placeholder.', key: 'Space / Right', response: 'Placeholder scene.' },
  },
  {
    id: 'F01',
    chapter: 'finale',
    scene: 'finale',
    music: true,
    travelIn: true,
    title: 'Official Space Explorers!',
    primaryLabel: 'Hold (end of show)',
    notes: {
      say: '“Let’s fly back home to school.” … “We’re back! We found the Moon, a comet, a space cloud and a galaxy. Which was your favorite?” End with “You are official Space Explorers!”',
      key: 'Nothing — hold for questions',
      response: 'Rocket parked back beside the school; discovered destinations light up.',
    },
  },
];

export const CHAPTER_ORDER: ChapterId[] = ['welcome', 'moon', 'comet', 'nebula', 'galaxy', 'camera', 'finale'];

export const CHAPTER_LABEL: Record<ChapterId, string> = {
  welcome: 'School',
  moon: 'Moon',
  comet: 'Comet',
  nebula: 'Space Cloud',
  galaxy: 'Galaxy',
  camera: 'Camera',
  finale: 'Back to School',
};

export function firstBeatOf(chapter: ChapterId): number {
  return BEATS.findIndex((b) => b.chapter === chapter);
}

export function heroPhotoBeatOf(chapter: ChapterId): number {
  return BEATS.findIndex((b) => b.chapter === chapter && b.scene === 'photo');
}
