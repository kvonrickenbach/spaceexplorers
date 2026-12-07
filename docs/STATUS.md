# Status note

**Milestone (0.8.0):** the presenter's photos are in (11 of 12 used; files kept local, not yet committed — see Next approval), the guessing game now uses Horsehead, Jellyfish, Eagle and Christmas Tree with outlines placed on the real photos, and a wrong guess is tried on the cloud with "Try again!". Before that: Task C (complete route) + the Sun as its own stop + the cloud-names game — built and self-tested (0.7.0). Presenter approved the Moon slice (0.4.0), said "go ahead, just keep going", then asked for "the sun [as] its own activity" using their Dwarf telescope Sun photo, then for "a guessing game like which of these 3 animals is this nebula named after" using their many nebula photos. **Next: presenter look at the Sun and the other destinations, then Task D (real photos + audio) — blocked on the presenter's files.**

History: A/B shell + Moon (0.2.0) → MKA rename, school + rocket opening (0.3.0) → real MKA building, five rocks + crater counter (0.4.0) → comet, space cloud, galaxy, camera, finale recap + collage (0.5.0) → the Sun as its own stop between the Moon and the comet (0.6.0) → cloud-names guessing game after the space-cloud photo (0.7.0) → presenter's photos, game rounds rebuilt, wrong guesses tried on the cloud, camera 'partial' mode (0.8.0).

**Build:** 0.8.0-draft ("MKA Junior K Blue Space Explorers") · single self-contained HTML (~5 MB with the presenter's photos, ~0.4 MB without).

## What exists
- Offline single-file build (`npm run build` → `dist/index.html`), portable ZIP (`npm run release`).
- Setup screen (pre-projection): Start (audio unlock), music/effects levels, sound tests, placeholder-sound toggle, photo projector adjustment (CSS filter, reset), reduced-motion override, asset preflight (missing + undecodable files), cue-sheet print/preview.
- Show: linear beats W01 → T01 → T02 → M01 → M06 → S01 → S05 → C01 → C04 → N01 → N05 → N07 → G01 → G06 → (G07) → E01 → E04 → F01 → F02. Optional extra-photo beat (G07) are skipped automatically when their file is absent. Full key map from PRD §3.2; hidden auto-hiding control bar; idle cursor hiding; mission menu; help/notes overlays; blackout that freezes the scene clock and silences audio.
- Telescope Detective: seeded target at 68 %/37 %, trackpad reticle with 300 ms hover latch, Space assisted find (0.85 s), one chime, zoom on next Space (1.8 s + 0.7 s dissolve to photo), R reset.
- Moon Crater Makers (0.4.0): five rocks — tiny, small, medium, big, giant — on keys 1–5 (or click), default medium; crater counter top-right; 24 pre-spread impact sites so a long turn-taking round keeps landing in fresh places (after 24, craters start overlapping old ones); rock waits indefinitely, launch on keydown, contact at 800 ms, crater + dust, ready again at 1500 ms; deterministic sites (first three never overlap, any size order); craters persist until R; Space never leaves; P/Right to photo; P returns with craters intact.
- **School opening (0.3.0):** welcome is the Montclair Kimberley Academy primary building at dusk (simplified drawing from the presenter's reference photos: grey panelled upper storey, brick + glass under a flat canopy, name above the canopy, two-storey brick wing, coloured bollards, trees behind) with a K-Blue rocket on a launch pad beside it; the first Space plays a 3.4 s lift-off (school and pad sink away, smoke, rocket climbs into the stars, telescope scene fades in). The finale returns to the school at night, rocket parked, with the progress strip. The rocket also flies through every travel transition. All drawn in code; no text on the rocket.
- **Sun (S01):** stage 0 a very bright Sun (soft glare + slow rays, constant brightness — no flashing) while the presenter says never look at the Sun; Space slides a dark solar filter over it (1.6 s) revealing a calm orange disc with five drawn sunspots; Space ×5 rings and numbers each sunspot 1–5 (0.65 s each, rising chime); Space shows a true-scale Earth (1/109 of the Sun's width) below the biggest sunspot, with a magnified, labelled Earth beside the Sun. Next Space → the presenter's Sun photo (S05, `sun.jpg`, placeholder until supplied). R → filter off. The drawn disc is used for counting so the rings always land on real spots; the photo is for free counting afterwards. If `sun.jpg` exists the comet scene's Sun is clipped from it (disc found automatically).
- **Comet (C01):** icy faceted nucleus, Sun at right; 2 Space steps (1.2 s each) along a visible dotted curve; dust + ion tails built from soft puffs, always computed away from the Sun; drifting specks; ≥9 nucleus radii from the Sun at the nearest stage. Third Space → comet photo. R → far and cold.
- **Space cloud (N01):** seeded 1,300-particle cloud + haze; Space ×2 gathers the middle (outer cloud stays) into a warm clump; third Space ignites a soft star (1.8 s bloom, chime, no flash). Fourth Space → photo.
- **Cloud names (N07):** for each of four nebula photos (Horsehead — a crop around the horse from the presenter's Horsehead/Flame photo; Jellyfish IC 443; Eagle M16; Christmas Tree Cluster — the presenter's photo turned 180° so the Cone is the tree's tip): photo alone → Space slides up three picture cards (numbered) → a child's guess on 1/2/3 (wrong: that picture flies onto the cloud as a warm-gold outline, "Try again!" shows, it flies back and its card dims — 2.4 s, keys wait meanwhile; no buzzer) or Space reveals: the right picture flies from its card onto the cloud (1.8 s), becomes one glowing outline, and the name appears. Space → next cloud; after the last, Space → galaxy. R → first cloud. Shapes are drawn once as single silhouettes (no seams). The outline's place on each photo is a per-photo `pose` in `mission.json`, tuned by eye on the real photos (0.8.0). New silhouettes: jellyfish, eagle.
- **Galaxy (G01):** 1 → 10 → 100 → 1,000 stars bloom in (0.9 s each, staggered); fourth Space pulls back (2.2 s) to a ~4,200-star two-armed tilted spiral with a bright core. No numbers drawn. Fifth Space → photo.
- **Space Camera (E01):** Space starts an exactly 5 s exposure (amber bar, three pips), click at the end; three exposures, then the finished photo beat (E04). Matched frames (exposure-single/stack/final) when all three exist; **partial** (current: presenter's Orion Nebula single frame + finished photo, no stack) shows the real single frame, then the finished photo dimmed + grain labelled "Many pictures together — illustration", then the finished photo; otherwise the **pretend fallback**: the finished photo shown with display-level brightness + grain only, labelled "Pretend exposure — illustration" on screen. Finished photo = exposure-final, else galaxy hero, else nebula hero, shown unchanged. → or P skip to it; R starts again.
- **Finale (F01 → F02):** back at MKA at night; Space ×5 pops in the five destination icons (lit if their photo was shown), then "Official Space Explorers!"; Space → collage of the five hero photos (three above, two below), each uncropped. Holds.
- Shared travel transition (2.5 s, dissolve in reduced motion); photo viewer (object-fit contain, near-black matte, "Real photograph"/"Placeholder" label).
- Audio: Web Audio music + effects buses, S/A/blackout, ~0.7 s fades on photo holds, no restart per action, cancellation on navigation/reset. **All sounds are local placeholder synth** until approved exports arrive.

## Decisions that differ from the PRD / supplement (all reversible)
1. Photos/audio live in `src/assets/` (not `public/assets/`) so they are inlined into the single HTML file. Manifest is `src/content/mission.json` as suggested.
2. Moon is marked *discovered* on the Moon photo beat (M06), not on the telescope zoom (T02).
3. P, R or navigation during a throw **cancels** the in-flight rock (no crater) rather than completing it.
4. Photo pan/zoom (1.5–2.5×) not implemented yet — needs real photo resolution; PRD lists enhanced zoom as P1.
5. Placeholder synth sounds are on by default (setup toggle switches to silence for missing files).
6. Progress strip only on the finale (never competes with activities).
7. Mission-menu jumps use a dissolve (no travel) and restart that chapter's activity.
8. Help/notes overlays stay open while show keys keep working; H/N/Esc close them.
9. No `@vitejs/plugin-react`: Vite 8's built-in JSX transform (no hot module refresh in dev; full reload).
10. Tests use the Playwright/Chromium already on the dev machine rather than a devDependency.
11. The school drawing is simplified from three reference photos; the flagpole, signage other than the name, and the car-park are left out.
13. Activities (comet, cloud, galaxy, camera, finale recap) are one beat each with internal stages rather than one beat per script line; script line IDs map to stages. Arriving at an activity from another chapter starts it fresh; Left back from its photo keeps its state.
14. The finale is the school (not Earth) — follows the presenter's school/rocket story. Recap icons appear one per Space as the PRD's optional recap.
15. Camera music is off (quiet for counting); the camera's 'discovery' is not one of the five.
12. Moon has five rock sizes (PRD had three) and a crater counter, at the presenter's request to stretch the activity.
16. North America Nebula photo (NGC 7000, Cygnus Wall) was offered and the presenter chose to skip it: not the main space-cloud photo (Rosette suggested) and not a naming-game round.

## Tests actually run (headless Chromium 1243 on Linux, offline context, file://)
`node tests/e2e.mjs ".../MKA Junior K Blue Space Explorers/MKA Junior K Blue Space Explorers.html"` — run against the HTML **extracted from the release ZIP**, in place, in a path containing spaces:

| ID | Result | Evidence (abridged) |
|---|---|---|
| A01 | PASS | Fresh `git clone` of the 0.5.0 commit (not re-run for 0.6.0: no dependency changes) → `npm ci` → `npm run build`: `dist/index.html` byte-identical to the working build. |
| A02 | PASS | 0 external requests, 0 page errors, bundled font loaded. |
| A03 | PASS* | F enters/exits fullscreen, keys keep working, no chrome visible. *Headless only.* |
| A04 | PASS | 1920×1080, 1280×720, 1024×768: Moon inside 5 % safe inset; screenshots reviewed. |
| A05 | PASS | 1 press + 20 auto-repeats during travel → one step; Right recovers. |
| A06 | PASS | B mid-lift-off froze the scene clock for 3 s, ignored Space/Right/M, resumed and landed correctly; audio blackout gain → 0. |
| A07 | PASS* | Audio context created only on Start; S → master 0 within 60 ms, effects stopped; A music-only. *Placeholder synth; no real speakers.* |
| A08 | PASS | Missing heroes listed with file paths in setup only; labelled placeholders; no broken images. Corrupt photo + corrupt music file (separate throwaway build) → setup warning, placeholder photo, placeholder music, no errors. |
| A09 | PASS | OS reduced-motion → dissolves, zoom skipped to held photo, same keys. |
| B01 | PASS | Hover latch once (1 chime), R resets, Space assist latches < 1.1 s, zoom only on next Space. |
| B02 | PASS | 30 s idle → no launch; keydown → state change ~2.5 ms; crater at contact (~800 ms), not on keypress. |
| B03 | PASS | Craters tiny, giant, medium persist; giant/tiny radius 5×; first three non-overlapping. |
| B03b | PASS | Five sizes on keys 1–5, radii strictly increasing; 24 throws in a row → 24 craters, closest centres 0.20 Moon radii apart; never left the Moon. |
| B04 | PASS | 7 presses + 10 repeats → 1 launch; R/P mid-flight leave no stale crater/audio. |
| B05 | PASS | Space after impact throws again; 30 repeats never advance. |
| B06 | PASS | P → photo contain/uncropped, Moon discovered; P back → craters intact. |
| C01 | PASS | Comet: 2 steps, Space locked mid-move, tail pixels on the far side of the Sun brighter than the Sun side at every stage; third Space → comet photo; R → far. |
| C02 | PASS | Space cloud: particles clump each step, outer wisps kept, no full-screen flash at ignition; R mid-ignition cancels cleanly. |
| C03 | PASS | Galaxy: bright-pixel count rises at each of 1/10/100/1000; pull-back to spiral; R returns to one star. |
| C04 | PASS | Camera: each exposure takes 5 s and ignores extra presses; 3 exposures → final photo uncropped and unfiltered; mode=partial (real single + final, middle frame labelled illustration); optional G07 skipped when absent. |
| C05 | PASS | Arrow/menu navigation mid-animation in every new chapter leaves no stale state or sound. |
| C06 | PASS | Full route W01→F02 (now via S01/S05 and N07) in 59 presses (~78 s machine time) with sound on and off; all five destinations discovered; collage shows five uncropped placeholders. |
| C08 | PASS | Cloud-names game: arrives on photo 1 of 4; 6 s idle → no change; Space + 8 repeats → choices only; key 1 (wrong) → tried on the cloud, other keys and Space ignored meanwhile; key 3 (wrong) → still choosing, 2 cards dimmed; key 2 → reveal; Space during the reveal ignored; Space alone also reveals; R → photo 1; play-through 12 presses then → galaxy; Left from galaxy → last cloud still revealed; re-entry from the photo restarts at cloud 1. |
| C07 | PASS | Sun: 8 s idle → no progress; filter slide never brightens the frame (glare mean 126.9 → peak 126.9 → filtered 67.8); 10 repeats mid-slide → one step; each of 5 presses draws a ring on its sunspot (ring lum ~182 → ~227); Earth/Sun radius = 1/109; Space → S05 sun photo, Sun discovered; R mid-filter → stage 0, no stray sound. Separately (manual, sample `sun.jpg` not committed): the photo shows on S05 and becomes the comet scene's Sun. |
| B07 | NOT RUN | Human seated rehearsal. |
| B08 | NOT RUN | Presenter visual approval — evidence in `docs/review/`. |

## Not verified (do not claim)
- Any real teacher laptop, Windows/macOS file:// policy, Safari/Edge/Firefox, projector, speakers, touch input.
- Readability from the back of a lit room; audio levels; the synth placeholders' character.
- Object identities set `verified: true` by visual identification (Moon, Sun, Rosette, Andromeda, Horsehead, Jellyfish, Eagle, Christmas Tree, Orion) — presenter to confirm. Comet name unknown, left unverified (setup screen therefore still says rehearsal build). Who took each photo (credit) not yet stated.

## Known issues / rough edges
- Naming game outlines are hand-placed: Horsehead and Christmas Tree match closely; the Jellyfish bell fits the shell with tentacles laid along the faint streamers (tilted); the Eagle is a spread-wing figure over the pillars — a reading, not a precise match. The Horsehead crop is ~2× enlarged and a little grainy.
- Comet photo shows a green coma with almost no visible tail; the photo prompt was changed to "Can you see its fuzzy green glow?". The drawn comet scene still shows a tail.
- Not used: the comet single raw frame (Orion pair chosen for the camera because a 1-frame Orion shows a visible smudge); the Flame Nebula (in the Horsehead photo) could become a 5th round.
- Sun stage 0 (before the filter): the glare over the dark sky reads beige-grey rather than dazzling, and the "THE SUN" title is low-contrast on it for its 4 s. Deliberately not brighter (no flashing for young children); judge on the projector.
- The drawn Sun's sunspots are pretend and fixed; counting on the real photo is free-form (the presenter points).
- Mid-lift-off the bottom of the frame passes through a slightly muddy grey-brown band as the dusk glow fades (about half a second).
- Camera chapter is in **partial mode**: the presenter's Orion single frame is only 200×200 px, so on a projector it is a soft blur (reads as "one quick picture"). The middle frame is an illustration until a stacked frame is supplied.
- Music/effects are placeholder synth.
- The tiny rock in the five-rock selector is ~3 % of the short edge (the ready rock it throws is bigger); check from the back of the room.
- Cue-sheet timings still say Moon is 5–10 min; with long turn-taking it will run over — later sections' times are not adjusted.
- Moving the pointer to the bottom edge during the telescope search also summons the control bar.
- With five real photos inlined the HTML will grow to roughly 1.33 × their total size (e.g. ~12–16 MB). Expected to be fine; must be checked on the teacher's laptop.

## Next approval
Presenter photos are used in the 0.8.0 release ZIP and the private review page but are **not committed**: the GitHub repository is public, so committing would publish them. Presenter to say: commit them (public), or make the repo private first, or keep them out of git. Also: confirm the object names / who took each photo, the comet's name, and choose among the proposed Sun "a year is one trip around the Sun" activity and the "rocket home" finale ideas.
