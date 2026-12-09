/**
 * Press-by-press callouts on the presenter's own photos.
 * Coordinates are fractions of the photo (0..1 across, 0..1 down); label
 * positions may sit outside 0..1 so they land in the dark margin beside it.
 * Only features that were checked against the actual photo are named.
 */

export type CalloutMarker =
  | { kind: 'ring'; x: number; y: number; r: number }
  | { kind: 'rays'; x: number; y: number; r: number; len: number }
  | { kind: 'twinkle'; x: number; y: number; r: number }
  | { kind: 'blow'; x: number; y: number; r: number }
  | { kind: 'path'; pts: [number, number][] }
  | { kind: 'blackhole'; x: number; y: number; r: number }
  | { kind: 'petals'; x: number; y: number; r: number; n: number }
  | { kind: 'question' };

export interface CalloutStep {
  markers: CalloutMarker[];
  /** Short label (the presenter reads it; kids see the marker). */
  label: string;
  /** Label anchor in photo fractions (may be outside the photo). */
  lx: number;
  ly: number;
  /** Line from the label to this point only (default: a line to every ring). */
  to?: [number, number];
  /** No connector line from the label (e.g. many rings at once). */
  noLine?: boolean;
  /** Step animation time; defaults to CALLOUT_STEP_MS. */
  ms?: number;
}

export interface CalloutSet {
  photoId: string;
  heading: string;
  /** Show only this band of the photo's height (fractions, top..bottom), to zoom in.
   *  Marker and label coordinates stay in whole-photo fractions. */
  cropY?: [number, number];
  steps: CalloutStep[];
}

export type CalloutSetId = 'moon' | 'comet' | 'rosette' | 'andromeda';

export const CALLOUT_STEP_MS = 1300;
export const CALLOUT_BLOW_MS = 2800;

export const CALLOUTS: Record<CalloutSetId, CalloutSet> = {
  moon: {
    photoId: 'moon-hero',
    heading: 'Look closer at the Moon',
    steps: [
      {
        // first just the circles, no names: "What do you notice?"
        markers: [
          { kind: 'ring', x: 0.42, y: 0.3, r: 0.03 },
          { kind: 'ring', x: 0.638, y: 0.585, r: 0.032 },
          { kind: 'ring', x: 0.663, y: 0.84, r: 0.028 },
          { kind: 'ring', x: 0.805, y: 0.6, r: 0.018 },
          { kind: 'ring', x: 0.835, y: 0.42, r: 0.016 },
          { kind: 'ring', x: 0.194, y: 0.603, r: 0.014 },
          { kind: 'ring', x: 0.202, y: 0.635, r: 0.014 },
          { kind: 'ring', x: 0.555, y: 0.335, r: 0.014 },
        ],
        label: 'What do you notice? Circles everywhere — big ones and little ones!',
        lx: -0.12,
        ly: 0.5,
        noLine: true,
      },
      {
        markers: [
          { kind: 'ring', x: 0.42, y: 0.3, r: 0.035 },
          { kind: 'rays', x: 0.42, y: 0.3, r: 0.04, len: 0.09 },
        ],
        label: 'Tycho — see its splash lines?',
        lx: -0.12,
        ly: 0.16,
      },
      {
        markers: [
          { kind: 'ring', x: 0.638, y: 0.585, r: 0.04 },
          { kind: 'rays', x: 0.638, y: 0.585, r: 0.045, len: 0.08 },
        ],
        label: 'Copernicus',
        lx: 1.1,
        ly: 0.3,
      },
      {
        markers: [
          { kind: 'ring', x: 0.47, y: 0.76, r: 0.1 },
          { kind: 'ring', x: 0.6, y: 0.42, r: 0.08 },
        ],
        label: 'Dark “seas” — no water, just old flat rock',
        lx: -0.12,
        ly: 0.86,
      },
      {
        markers: [{ kind: 'question' }],
        label: 'What do you think made all these holes?',
        lx: 1.1,
        ly: 0.78,
      },
    ],
  },
  comet: {
    photoId: 'comet-hero',
    heading: 'A real comet',
    steps: [
      {
        markers: [{ kind: 'ring', x: 0.505, y: 0.425, r: 0.07 }],
        label: 'The glowing GREEN head — the coma',
        lx: -0.1,
        ly: 0.3,
      },
      {
        markers: [
          {
            kind: 'path',
            pts: [
              [0.54, 0.43],
              [0.58, 0.45],
              [0.62, 0.47],
            ],
          },
        ],
        label: 'A very faint, short tail',
        lx: 1.1,
        ly: 0.6,
        to: [0.6, 0.46],
      },
      {
        markers: [
          { kind: 'ring', x: 0.732, y: 0.397, r: 0.025 },
          { kind: 'ring', x: 0.93, y: 0.128, r: 0.02 },
        ],
        label: 'These dots are stars, far, far behind the comet',
        lx: 1.1,
        ly: 0.2,
      },
    ],
  },
  rosette: {
    photoId: 'nebula-hero',
    heading: 'Where stars are born',
    steps: [
      {
        markers: [{ kind: 'twinkle', x: 0.545, y: 0.485, r: 0.07 }],
        label: 'Baby stars!',
        lx: 1.08,
        ly: 0.3,
      },
      {
        markers: [{ kind: 'blow', x: 0.545, y: 0.49, r: 0.15 }],
        label: 'Their starlight blew a hole in the cloud — BLOW!',
        lx: 1.08,
        ly: 0.62,
        ms: CALLOUT_BLOW_MS,
      },
      {
        markers: [
          { kind: 'ring', x: 0.585, y: 0.325, r: 0.035 },
          { kind: 'ring', x: 0.69, y: 0.41, r: 0.035 },
          { kind: 'ring', x: 0.33, y: 0.55, r: 0.035 },
        ],
        label: 'Dark lumps — new stars may grow here',
        lx: -0.1,
        ly: 0.2,
        to: [0.33, 0.55],
      },
      {
        markers: [{ kind: 'petals', x: 0.54, y: 0.47, r: 0.31, n: 6 }],
        label: 'Rosette means “little rose”',
        lx: -0.1,
        ly: 0.85,
      },
    ],
  },
  andromeda: {
    photoId: 'galaxy-hero',
    heading: 'Inside a galaxy',
    // the portrait photo has lots of empty sky above and below: zoom on the galaxy
    cropY: [0.19, 0.81],
    steps: [
      {
        markers: [{ kind: 'blackhole', x: 0.5, y: 0.487, r: 0.03 }],
        label: 'A giant black hole hides in the middle (too dark to see!)',
        lx: 1.2,
        ly: 0.33,
      },
      {
        markers: [
          { kind: 'ring', x: 0.08, y: 0.45, r: 0.05 },
          { kind: 'ring', x: 0.91, y: 0.53, r: 0.05 },
        ],
        label: 'Blue arms: baby stars and nebulae',
        lx: -0.22,
        ly: 0.57,
        to: [0.08, 0.45],
      },
      {
        markers: [
          {
            kind: 'path',
            pts: [
              [0.2, 0.53],
              [0.35, 0.555],
              [0.5, 0.56],
              [0.65, 0.55],
              [0.8, 0.53],
            ],
          },
        ],
        label: 'Dark dust lanes',
        lx: 1.2,
        ly: 0.62,
        to: [0.8, 0.53],
      },
      {
        markers: [
          { kind: 'ring', x: 0.333, y: 0.409, r: 0.03 },
          { kind: 'ring', x: 0.53, y: 0.722, r: 0.045 },
        ],
        label: 'Two little galaxies, its neighbors',
        lx: -0.22,
        ly: 0.76,
      },
      {
        markers: [
          // both inside the cropped view (the old top-right star at y 0.09 is cropped off)
          { kind: 'ring', x: 0.523, y: 0.224, r: 0.02 },
          { kind: 'ring', x: 0.379, y: 0.269, r: 0.02 },
        ],
        label: 'These stars are in OUR galaxy, much closer',
        lx: -0.22,
        ly: 0.25,
      },
    ],
  },
};

export function calloutStepMs(set: CalloutSetId, toStage: number): number {
  return CALLOUTS[set].steps[toStage - 1]?.ms ?? CALLOUT_STEP_MS;
}
