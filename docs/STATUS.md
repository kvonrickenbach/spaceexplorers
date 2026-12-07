# Status note

**Milestone:** Task A/B (shell + Moon vertical slice) — built and self-tested. Presenter reviewed 0.3.0: keep the rocket outside the school; Moon game "looks good", asked for more rocks to stretch it to a couple of minutes (done in 0.4.0). **Task C not started — awaiting the go-ahead.**

**Build:** 0.4.0-draft ("MKA Junior K Blue Space Explorers") · single self-contained HTML (~340 KB without photos/audio).

## What exists
- Offline single-file build (`npm run build` → `dist/index.html`), portable ZIP (`npm run release`).
- Setup screen (pre-projection): Start (audio unlock), music/effects levels, sound tests, placeholder-sound toggle, photo projector adjustment (CSS filter, reset), reduced-motion override, asset preflight (missing + undecodable files), cue-sheet print/preview.
- Show: linear beats W01 → T01 → T02 → M01 → M06 → (C, N, G, E placeholders) → F01. Full key map from PRD §3.2; hidden auto-hiding control bar; idle cursor hiding; mission menu; help/notes overlays; blackout that freezes the scene clock and silences audio.
- Telescope Detective: seeded target at 68 %/37 %, trackpad reticle with 300 ms hover latch, Space assisted find (0.85 s), one chime, zoom on next Space (1.8 s + 0.7 s dissolve to photo), R reset.
- Moon Crater Makers (0.4.0): five rocks — tiny, small, medium, big, giant — on keys 1–5 (or click), default medium; crater counter top-right; 24 pre-spread impact sites so a long turn-taking round keeps landing in fresh places (after 24, craters start overlapping old ones); rock waits indefinitely, launch on keydown, contact at 800 ms, crater + dust, ready again at 1500 ms; deterministic sites (first three never overlap, any size order); craters persist until R; Space never leaves; P/Right to photo; P returns with craters intact.
- **School opening (0.3.0):** welcome is the Montclair Kimberley Academy primary building at dusk (simplified drawing from the presenter's reference photos: grey panelled upper storey, brick + glass under a flat canopy, name above the canopy, two-storey brick wing, coloured bollards, trees behind) with a K-Blue rocket on a launch pad beside it; the first Space plays a 3.4 s lift-off (school and pad sink away, smoke, rocket climbs into the stars, telescope scene fades in). The finale returns to the school at night, rocket parked, with the progress strip. The rocket also flies through every travel transition. All drawn in code; no text on the rocket.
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
12. Moon has five rock sizes (PRD had three) and a crater counter, at the presenter's request to stretch the activity.

## Tests actually run (headless Chromium 1243 on Linux, offline context, file://)
`node tests/e2e.mjs ".../MKA Junior K Blue Space Explorers/MKA Junior K Blue Space Explorers.html"` — run against the HTML **extracted from the release ZIP**, in place, in a path containing spaces:

| ID | Result | Evidence (abridged) |
|---|---|---|
| A01 | PASS | Fresh `git clone` → `npm ci` → `npm run build` succeeded on 0.2.0 (byte-identical to working build); not re-run since (no dependency changes; lockfile regenerated for the rename/version only). |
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
| B07 | NOT RUN | Human seated rehearsal. |
| B08 | NOT RUN | Presenter visual approval — evidence in `docs/review/`. |

## Not verified (do not claim)
- Any real teacher laptop, Windows/macOS file:// policy, Safari/Edge/Firefox, projector, speakers, touch input.
- Readability from the back of a lit room; audio levels; the synth placeholders' character.
- Real photos (none supplied) — every photo shown is a generated placeholder, labelled as such.

## Known issues / rough edges
- Mid-lift-off the bottom of the frame passes through a slightly muddy grey-brown band as the dusk glow fades (about half a second).
- Finale is minimal (no photo collage yet — Task C).
- The tiny rock in the five-rock selector is ~3 % of the short edge (the ready rock it throws is bigger); check from the back of the room.
- Cue-sheet timings still say Moon is 5–10 min; with long turn-taking it will run over — later sections' times are not adjusted.
- Moving the pointer to the bottom edge during the telescope search also summons the control bar.
- With four real photos inlined the HTML will grow to roughly 1.33 × their total size (e.g. ~12–16 MB). Expected to be fine; must be checked on the teacher's laptop.

## Next approval
Presenter reviews `docs/review/` (screenshots + `moon-sequence.mp4`) or the release ZIP, answers the review questions, then: B-fix (if needed) → Task C.
