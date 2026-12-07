# MKA Junior K Blue Space Explorers

Presenter-led, 30-minute space expedition for a Pre-K classroom: a teacher laptop mirrored
to a projector, keyboard-first, fully offline. Spec: PRD v0.3 + pre-production supplement 1.0
(not in this repo — supplied by the presenter).

**Current milestone:** Task C — complete route (all destinations, camera, finale) built and self-tested with placeholder photos. Next: Task D (real photos/audio).
See [`docs/STATUS.md`](docs/STATUS.md) before doing anything else.

## Commands (development machine only)

```bash
npm ci              # install exact locked dependencies
npm run dev         # live dev server (http://localhost:5173)
npm run build       # typecheck + single-file offline build → dist/index.html
npm run release     # build + portable ZIP → release/mka-junior-k-blue-space-explorers-<version>-draft.zip
npm run test:e2e    # automated A/B/C acceptance checks against the build (needs Playwright + Chromium installed)
node scripts/capture-review.mjs   # regenerate docs/review screenshots (all scenes), Moon clip and cue-sheet PDF
```

The teacher's laptop needs **none** of this: unzip the release and double-click
`MKA Junior K Blue Space Explorers.html`. Everything (code, font, photos, audio) is inlined in that one file.

## Adding the real photos and sounds

1. Put photos in `src/assets/photos/` using the names in `src/content/mission.json`
   (`moon.jpg`, `sun.jpg` — taken through a solar filter; also used as the Sun in the comet
   scene — `comet.jpg`, `nebula-1.jpg`, `galaxy-1.jpg`, optional extras
   `galaxy-2.jpg`; for the cloud-names game `horsehead.jpg`, `jellyfish.jpg`,
   `eagle.jpg`, `christmas-tree.jpg` — after adding them, the outline's position on each photo is set by
   `game.pose` in `mission.json`; and for the Space Camera the matched set
   `exposure-single.jpg`, `exposure-stack.jpg`, `exposure-final.jpg` of the same target and crop; with only
   single + final, the middle frame is a labelled illustration). Optimised copies
   ~2000–4000 px long edge; keep the originals elsewhere.
2. Fill in `objectName`, `credit` and set `verified: true` in `mission.json` only after checking.
3. Put approved audio in `src/assets/audio/` (`exploration-loop.mp3`, `rocket-whoosh.wav`, …;
   names in `src/content/audio-manifest.json`) and record source/licence there.
4. `npm run release`. The setup screen's asset check lists anything missing or undecodable.

## Layout

```
src/app/        controller (beats, keys, blackout), setup/overlays, cue sheet, settings
src/chapters/   activity state machines (telescope, zoom, Moon, staged comet/cloud/galaxy/finale, camera)
src/visuals/    canvas scenes (scenes.ts, expedition.ts, school.ts), procedural art, travel, photo viewer
src/content/    mission.json (photos), audio-manifest.json, asset resolution + preflight
src/audio/      Web Audio engine (music + effects buses), placeholder synth
scripts/        single-file inliner, release packager, review capture
tests/e2e.mjs   automated acceptance checks
docs/           STATUS, presenter guide, cue-sheet PDF, review evidence
```
