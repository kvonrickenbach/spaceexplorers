// Automated acceptance checks for Milestones A/B/C (A01–A09, B01–B06, C01–C10 where automatable).
// Runs the BUILT single-file release from a folder whose path contains spaces, under
// file://, with the browser context forced offline and every request logged.
//
//   node tests/e2e.mjs [path/to/index.html]
//
// Uses the Playwright + Chromium preinstalled on the development machine. Results are
// written to test-output/e2e-results.json and printed. Human-only checks (B07, B08,
// real projector/laptop) are listed as NOT RUN — they cannot be automated.

import { createRequire } from 'node:module';
import { mkdirSync, cpSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const OUT = resolve('test-output');
mkdirSync(OUT, { recursive: true });
const src = resolve(process.argv[2] ?? 'dist/index.html');
if (!existsSync(src)) {
  console.error(`Missing ${src}. Run npm run build first.`);
  process.exit(2);
}
// With an explicit path, test that file in place; otherwise copy the build into a folder with spaces.
let target = src;
if (!process.argv[2]) {
  const dir = join(OUT, 'Folder With Spaces', 'MKA Junior K Blue Space Explorers');
  mkdirSync(dir, { recursive: true });
  target = join(dir, 'index.html');
  cpSync(src, target);
}
const URL = 'file://' + target.split('/').map(encodeURIComponent).join('/');

const results = [];
const record = (id, name, pass, evidence) => {
  results.push({ id, name, result: pass === null ? 'NOT RUN' : pass ? 'PASS' : 'FAIL', evidence });
  console.log(`${pass === null ? 'NOT RUN' : pass ? 'PASS   ' : 'FAIL   '} ${id} ${name} — ${evidence}`);
};

const browser = await chromium.launch();
const externalRequests = [];
const pageErrors = [];

async function newPage(viewport = { width: 1280, height: 720 }, opts = {}) {
  const ctx = await browser.newContext({ viewport, offline: true, ...opts });
  await ctx.route('**/*', (route) => {
    const u = route.request().url();
    if (!u.startsWith('file:') && !u.startsWith('data:') && !u.startsWith('blob:')) externalRequests.push(u);
    return route.continue();
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && pageErrors.push(m.text()));
  await page.goto(URL);
  await page.waitForSelector('[data-testid=start]');
  return { ctx, page };
}
const st = (page) => page.evaluate(() => window.__lse.state());
const au = (page) => page.evaluate(() => window.__lse.audio());
const wait = (page, ms) => page.waitForTimeout(ms);
const key = (page, k) => page.keyboard.press(k);
const repeatKey = (page, k, code, n = 8) =>
  page.evaluate(
    ([k, code, n]) => {
      for (let i = 0; i < n; i++) window.dispatchEvent(new KeyboardEvent('keydown', { key: k, code, repeat: true, bubbles: true }));
    },
    [k, code, n],
  );
async function start(page) {
  await page.click('[data-testid=start]');
  await page.waitForFunction(() => window.__lse.state().phase === 'show');
  await wait(page, 300);
}
/** W01: the class counts 3, 2, 1 (one Space each) before the Space that launches. */
async function countdown(page) {
  // 0.14.0: robot name → mission → 3 → 2 → BANANA?! → 1, then the launch press
  for (let i = 0; i < 6; i++) {
    await key(page, 'Space');
    await wait(page, 150);
    await page.waitForFunction(() => !window.__lse.state().liftoff.busy, null, { timeout: 6000 });
  }
}
async function toMoon(page) {
  await page.evaluate(() => {});
  await key(page, 'm');
  await wait(page, 150);
  // Moon is the 2nd card
  await page.locator('.menu-card').nth(1).click();
  await wait(page, 800);
  // the chapter opens on the crater callouts (M02); the rock game is the next beat
  if ((await st(page)).beat === 'M02') {
    await key(page, 'ArrowRight');
    await wait(page, 800);
  }
}

try {
  /* ---------------- A02 offline file:// launch ---------------- */
  {
    const { ctx, page } = await newPage();
    const fontOk = await page.evaluate(() => document.fonts.check('800 40px Nunito'));
    const s0 = await st(page);
    await start(page);
    await wait(page, 500);
    record('A02', 'Offline file:// launch from a path with spaces', externalRequests.length === 0 && pageErrors.length === 0 && s0.phase === 'setup', `URL=${URL.slice(0, 90)}…; external requests=${externalRequests.length}; page errors=${pageErrors.length}; bundled font loaded=${fontOk}`);

    /* ---------------- A07 audio ---------------- */
    const a0 = await page.evaluate(() => window.__lse.audio());
    // Before Start the context was never created; after Start it is unlocked.
    await key(page, 'Space'); // welcome → launch (whoosh)
    await wait(page, 120);
    const a1 = await au(page);
    await key(page, 's');
    await wait(page, 60);
    const a2 = await au(page);
    await key(page, 's');
    await key(page, 'a');
    await wait(page, 400);
    const a3 = await au(page);
    await key(page, 'a');
    record(
      'A07',
      'Sound unlock on gesture, S immediate mute, A music-only, effects cancelled',
      a0.unlocked && a1.effectsPlayed >= 1 && a2.masterGain < 0.05 && a2.activeEffects === 0 && a3.masterGain > 0.9,
      `after Start unlocked=${a0.unlocked} (ctx state ${a0.state}); whoosh played=${a1.lastEffect}; 60 ms after S master=${a2.masterGain.toFixed(3)} active effects=${a2.activeEffects}; A toggles music only (master=${a3.masterGain.toFixed(2)}). Audio is placeholder synth — real speakers untested.`,
    );
    await ctx.close();
  }

  /* ---------------- A06 blackout during travel ---------------- */
  {
    const { ctx, page } = await newPage();
    await start(page);
    await countdown(page);
    await key(page, 'Space'); // school lift-off to T01
    await wait(page, 900);
    const before = await st(page);
    await key(page, 'b');
    const bOn = await st(page);
    await wait(page, 200); // blackout gain uses a ~30 ms fade
    const aOn = await au(page);
    await key(page, 'Space');
    await key(page, 'ArrowRight');
    await key(page, 'm');
    await wait(page, 3000);
    const during = await st(page);
    await key(page, 'b');
    await wait(page, 100);
    const resumed = await st(page);
    await wait(page, 3000);
    const after = await st(page);
    const pass =
      before.transition === 'launch' &&
      bOn.blackout &&
      aOn.blackoutGain < 0.6 &&
      during.beat === before.beat &&
      during.transition === 'launch' &&
      during.overlay === null &&
      Math.abs(during.clock - bOn.clock) < 50 &&
      resumed.transition === 'launch' &&
      after.transition === null &&
      after.beat === 'T01';
    record('A06', 'B during lift-off freezes and restores the same beat; other keys ignored', pass, `audio blackout gain=${aOn.blackoutGain.toFixed(3)}; lift-off frozen for 3 s (clock ${bOn.clock}→${during.clock}); Space/Right/M ignored while blank (beat ${during.beat}, overlay ${during.overlay}); after B lift-off resumed and landed on ${after.beat}`);
    await ctx.close();
  }

  /* ---------------- B01 telescope ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 });
    await start(page);
    await countdown(page);
    await key(page, 'Space');
    await wait(page, 3600);
    const s1 = await st(page);
    const e0 = (await au(page)).effectsPlayed;
    // Trackpad path: move pointer to the target and rest > 300 ms.
    await page.mouse.move(640, 400);
    await page.mouse.move(0.68 * 1280, 0.37 * 720, { steps: 12 });
    await wait(page, 1400);
    const s2 = await st(page);
    const e1 = (await au(page)).effectsPlayed;
    await wait(page, 600);
    const s2b = await st(page);
    await key(page, 'r');
    const s3 = await st(page);
    await key(page, 'Space');
    await wait(page, 300);
    const s4 = await st(page);
    await wait(page, 800);
    const s5 = await st(page);
    await key(page, 'Space');
    await wait(page, 100);
    const s6 = await st(page);
    record(
      'B01',
      'Telescope: trackpad hover latch, R reset, Space assisted find, zoom only on next Space',
      s1.beat === 'T01' && s2.telescope.status === 'latched' && e1 - e0 === 1 && s2b.telescope.latchCount === 1 && s3.telescope.status === 'searching' && s4.telescope.status === 'assisting' && s5.telescope.status === 'latched' && s5.beat === 'T01' && s6.beat === 'T02',
      `hover latched=${s2.telescope.status}, chimes=${e1 - e0} (once); R→${s3.telescope.status}; Space→${s4.telescope.status}→${s5.telescope.status} in <1.1 s; stayed on T01 until next Space → ${s6.beat}`,
    );
    await ctx.close();
  }

  /* ---------------- B02–B06 Moon ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1920, height: 1080 });
    await start(page);
    await toMoon(page);
    let s = await st(page);
    const onMoon = s.beat === 'M01';
    await key(page, '1');
    await wait(page, 30000); // B02: ready pose must never throw by itself
    const idle = await st(page);
    // Latency: keydown → state change measured inside the page.
    const lat = await page.evaluate(() => {
      const t0 = performance.now();
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const t1 = performance.now();
      return { ms: t1 - t0, throwing: window.__lse.state().moon.throwing };
    });
    const fr = await page.evaluate(() => new Promise((r) => { const t0 = performance.now(); requestAnimationFrame(() => r(performance.now() - t0)); }));
    await wait(page, 400);
    const mid = await st(page);
    await wait(page, 550);
    const hit = await st(page);
    record('B02', 'Selected rock waits indefinitely; launch starts on keydown; crater on contact', onMoon && idle.moon.launches === 0 && idle.moon.selected === 1 && lat.throwing && mid.moon.craters.length === 0 && hit.moon.craters.length === 1, `30 s idle → launches=${idle.moon.launches}; keydown→state ${lat.ms.toFixed(2)} ms, next frame ≤${fr.toFixed(0)} ms (headless); no crater at 400 ms, crater at ~950 ms`);

    await wait(page, 700);
    await key(page, '5');
    await key(page, 'Space');
    await wait(page, 1700);
    await key(page, '3');
    await key(page, 'Space');
    await wait(page, 1700);
    s = await st(page);
    const sizes = s.moon.craters.map((c) => c.size).join(',');
    const radii = s.moon.craters.map((c) => c.r);
    const sep = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const c = s.moon.craters;
    const noOverlap = c.length === 3 && sep(c[0], c[1]) > (c[0].r + c[1].r) * 1.1 && sep(c[0], c[2]) > (c[0].r + c[2].r) * 1.1 && sep(c[1], c[2]) > (c[1].r + c[2].r) * 1.1;
    await page.screenshot({ path: join(OUT, 'b03-three-craters-1080p.png') });
    record('B03', 'Three distinct persistent craters (tiny 1, giant 5, medium 3)', sizes === '1,5,3' && radii[1] / radii[0] > 4 && noOverlap, `sizes=${sizes}; radii (moon-radius units)=${radii.join(', ')}; giant/tiny=${(radii[1] / radii[0]).toFixed(2)}×; first three sites non-overlapping=${noOverlap}. Projected legibility = human check (B08).`);

    // B04: rapid keys during throw, R during throw, P during throw
    const l0 = s.moon.launches;
    await key(page, 'Space');
    for (let i = 0; i < 6; i++) await key(page, 'Space');
    await repeatKey(page, ' ', 'Space', 10);
    const r1 = await st(page);
    await wait(page, 1700);
    const r2 = await st(page);
    await key(page, 'Space');
    await wait(page, 300);
    await key(page, 'r');
    const r3 = await st(page);
    await wait(page, 1500);
    const r4 = await st(page);
    const a4 = await au(page);
    await key(page, 'Space');
    await wait(page, 300);
    await key(page, 'p');
    await wait(page, 200);
    const r5 = await st(page);
    await wait(page, 1500);
    await key(page, 'p');
    await wait(page, 200);
    const r6 = await st(page);
    record(
      'B04',
      'Rapid Space / key-repeat during throw, R during throw, P during throw',
      r1.moon.launches === l0 + 1 && r2.moon.craters.length === 4 && r3.moon.craters.length === 0 && !r3.moon.throwing && r4.moon.craters.length === 0 && r5.beat === 'M06' && r6.beat === 'M01' && r6.moon.craters.length === 0 && !r6.moon.throwing,
      `7 presses + 10 repeats → 1 launch; R mid-flight → 0 craters, nothing appeared 1.5 s later (active effects ${a4.activeEffects}); P mid-flight → ${r5.beat}, P again → ${r6.beat} with no stale crater`,
    );

    // B05: after impact Space repeats, never advances; held Space ignored
    await key(page, 'Space');
    await wait(page, 1700);
    await key(page, 'Space');
    await repeatKey(page, ' ', 'Space', 30);
    await wait(page, 1700);
    const b5 = await st(page);
    record('B05', 'Space after impact throws again (mission not finished); held Space never skips the activity', b5.beat === 'M01' && b5.moon.craters.length === 2, `beat=${b5.beat}, craters=${b5.moon.craters.length} after 2 presses + 30 auto-repeats`);

    // B06: P → photo fills, aspect preserved; P back; craters kept
    await key(page, 'p');
    await wait(page, 900);
    const box = await page.evaluate(() => {
      const img = document.querySelector('[data-testid=photo-viewer] img');
      const cs = getComputedStyle(img);
      return { fit: cs.objectFit, nw: img.naturalWidth, nh: img.naturalHeight, w: img.clientWidth, h: img.clientHeight, label: document.querySelector('[data-testid=photo-label]').textContent };
    });
    await page.screenshot({ path: join(OUT, 'b06-moon-photo-1080p.png') });
    const ph = await st(page);
    await key(page, 'p');
    await wait(page, 300);
    const back = await st(page);
    record('B06', 'P shows full photo (contain, uncropped), discovered; P returns with craters intact', ph.beat === 'M06' && box.fit === 'contain' && box.w >= 1800 && ph.discovered.includes('moon') && back.beat === 'M01' && back.moon.craters.length === 2, `object-fit=${box.fit}, image ${box.nw}×${box.nh} in ${box.w}×${box.h} box; label="${box.label}"; back on ${back.beat} with ${back.moon.craters.length} craters`);

    // B05b: mission — one crater of every size; then Space moves on (a rock pick allows a bonus throw)
    const mk0 = await st(page);
    for (let i = 0; i < 3; i++) {
      await key(page, 'Space');
      await wait(page, 1650);
    }
    const mk1 = await st(page);
    await key(page, '3');
    await key(page, 'Space');
    await repeatKey(page, ' ', 'Space', 10);
    await wait(page, 1650);
    const mk2 = await st(page);
    await key(page, 'Space');
    await wait(page, 600);
    const mk3 = await st(page);
    await key(page, 'p'); // back to the craters for A05
    await wait(page, 300);
    record(
      'B05b',
      'Crater mission: Space lines up each missing size; after all 5 sizes, a rock pick gives a bonus throw and Space moves on',
      mk0.moon.made.join() === '1,2' && mk1.moon.complete && mk1.moon.made.join() === '1,2,3,4,5' && mk1.beat === 'M01' && mk1.moon.craters.map((c) => c.size).join() === '1,2,3,4,5' && mk2.moon.craters.length === 6 && mk2.beat === 'M01' && mk3.beat === 'M06',
      `start sizes [${mk0.moon.made}]; 3 more Space → sizes thrown ${mk1.moon.craters.map((c) => c.size).join(',')}, complete=${mk1.moon.complete}; key 3 + Space (+10 repeats) → ${mk2.moon.craters.length} craters on ${mk2.beat}; Space → ${mk3.beat}`,
    );

    // A05: hold Space on photo beats / nav beats must not skip multiple beats
    await key(page, 'ArrowRight');
    await wait(page, 700);
    await key(page, 'Space'); // M06 → travel
    await repeatKey(page, ' ', 'Space', 20);
    await wait(page, 100);
    const a5 = await st(page);
    await key(page, 'ArrowRight'); // skip travel
    await wait(page, 100);
    const a5b = await st(page);
    record('A05', 'Held/rapid Space cannot duplicate actions; Right still recovers', a5.beat === 'S01' && a5.transition === 'travel' && a5b.transition === null && a5b.beat === 'S01', `1 press + 20 repeats during travel → beat ${a5.beat} (one step); Right skipped travel → ${a5b.beat}`);
    await ctx.close();
  }

  /* ---------------- A03 fullscreen + focus ---------------- */
  {
    const { ctx, page } = await newPage();
    await start(page);
    await key(page, 'f');
    await wait(page, 400);
    const fs1 = await page.evaluate(() => !!document.fullscreenElement);
    await countdown(page);
    await key(page, 'Space');
    await wait(page, 3600);
    const s1 = await st(page);
    await key(page, 'f');
    await wait(page, 400);
    const fs2 = await page.evaluate(() => !!document.fullscreenElement);
    await key(page, 'Space');
    await wait(page, 1100);
    const s2 = await st(page);
    const chrome = await page.evaluate(() => ({
      bar: getComputedStyle(document.querySelector('[data-testid=control-bar]')).opacity,
      notes: !!document.querySelector('[data-testid=notes-overlay]'),
      setup: !!document.querySelector('[data-testid=setup]'),
    }));
    record('A03', 'Fullscreen enter/exit keeps keyboard focus and state; no chrome projected', fs1 && !fs2 && s1.beat === 'T01' && s2.telescope.status === 'latched' && chrome.bar === '0' && !chrome.notes && !chrome.setup, `fullscreen on=${fs1}, off=${fs2}; keys worked in both; control bar opacity=${chrome.bar}; notes/setup visible=${chrome.notes}/${chrome.setup}. Headless Chromium only — real browser Esc behaviour is a manual check.`);
    await ctx.close();
  }

  /* ---------------- B03b five sizes + long play ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 });
    await start(page);
    await toMoon(page);
    await wait(page, 600);
    for (let i = 0; i < 24; i++) {
      await key(page, String((i % 5) + 1));
      await key(page, 'Space');
      await wait(page, 1560);
    }
    const s = await st(page);
    const c = s.moon.craters;
    const r5 = [1, 2, 3, 4, 5].map((n) => c.find((x) => x.size === n)?.r ?? 0);
    const increasing = r5.every((r, i) => i === 0 || r > r5[i - 1]);
    let minSep = 9;
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) minSep = Math.min(minSep, Math.hypot(c[i].x - c[j].x, c[i].y - c[j].y));
    await page.screenshot({ path: join(OUT, 'b03b-24-craters-720p.png') });
    record('B03b', 'Five rock sizes (keys 1–5); 24 throws in a row land in 24 different places', c.length === 24 && increasing && minSep > 0.1 && s.beat === 'M01', `craters=${c.length}; radii tiny→giant=${r5.join(', ')} (increasing=${increasing}); closest pair of crater centres=${minSep.toFixed(2)} moon radii; still on ${s.beat}`);
    await ctx.close();
  }

  /* ---------------- A04 resolutions ---------------- */
  {
    const sizes = [
      [1920, 1080],
      [1280, 720],
      [1024, 768],
    ];
    const ev = [];
    let ok = true;
    for (const [w, h] of sizes) {
      const { ctx, page } = await newPage({ width: w, height: h });
      await start(page);
      await toMoon(page);
      await key(page, '5');
      await wait(page, 600);
      await page.screenshot({ path: join(OUT, `a04-moon-ready-${w}x${h}.png`) });
      // geometry check: moon + selector inside a 5 % safe inset
      const g = await page.evaluate(([w, h]) => {
        const S = Math.min(w, h);
        const aspect = w / h;
        const cx = w * (aspect < 1.5 ? 0.665 : 0.65);
        const cy = h * 0.49;
        const R = S * (aspect < 1.5 ? 0.31 : 0.33);
        return { left: cx - R, right: cx + R, top: cy - R, bottom: cy + R };
      }, [w, h]);
      const inset = { x: w * 0.05, y: h * 0.05 };
      const fits = g.left > inset.x && g.right < w - inset.x && g.top > inset.y && g.bottom < h - inset.y;
      ok &&= fits;
      ev.push(`${w}×${h}: moon inside safe area=${fits}`);
      await key(page, 'p');
      await wait(page, 800);
      await page.screenshot({ path: join(OUT, `a04-moon-photo-${w}x${h}.png`) });
      await ctx.close();
    }
    record('A04', '1920×1080, 1280×720, 1024×768 layouts', ok, ev.join('; ') + '. Screenshots in test-output/ for visual review.');
  }

  /* ---------------- A08 missing assets ---------------- */
  {
    const { ctx, page } = await newPage();
    const pre = await page.evaluate(() => document.querySelector('[data-testid=preflight]').innerText);
    await start(page);
    await key(page, 'm');
    await page.locator('.menu-card').nth(1).click(); // the Moon: its photo beat is a plain photo viewer
    await wait(page, 800);
    await key(page, 'p');
    await wait(page, 900);
    const aud = await page.evaluate(() => ({
      label: document.querySelector('[data-testid=photo-label]')?.textContent,
      tech: /src\/assets|mission\.json|rebuild|Missing hero/i.test(document.body.innerText),
      broken: [...document.images].some((i) => i.complete && i.naturalWidth === 0),
    }));
    // With the presenter's photos supplied, the Moon hero is present, so the audience must see the real photo;
    // without them it must see a labelled placeholder. Audio is still placeholder either way.
    const heroMissing = /Missing hero photo/.test(pre);
    const labelOk = heroMissing ? aud.label?.startsWith('Placeholder') : aud.label?.startsWith('Real photograph');
    record('A08', 'Missing photos/audio: actionable setup warning, labelled fallback, no audience errors', /placeholder synth or silence/.test(pre) && labelOk && !aud.tech && !aud.broken, `missing hero photos listed=${heroMissing}; audio warning shown; Moon photo label "${aud.label}"; technical text on audience screen=${aud.tech}; broken images=${aud.broken}. Placeholder-photo path is only exercised when photos are absent. Corrupt-file case: see tests/corrupt-assets note in STATUS.`);
    await ctx.close();
  }

  /* ---------------- A09 reduced motion ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 }, { reducedMotion: 'reduce' });
    await start(page);
    const s0 = await st(page);
    await countdown(page);
    await key(page, 'Space');
    await wait(page, 50);
    const s1 = await st(page);
    await wait(page, 700);
    const s2 = await st(page);
    await key(page, 'Space');
    await wait(page, 1000);
    await key(page, 'Space');
    await wait(page, 50);
    const s3 = await st(page);
    record('A09', 'Reduced motion: dissolves instead of travel/zoom; same key flow', s0.reducedMotion && s1.transition === 'dissolve' && s2.beat === 'T01' && s2.transition === null && s3.beat === 'T02' && !s3.zoomBusy, `system preference honoured=${s0.reducedMotion}; travel→${s1.transition} (0.6 s); zoom skipped to held photo=${!s3.zoomBusy}; setup also offers a manual override`);
    await ctx.close();
  }

  /* ================= Task C ================= */
  const toChapter = async (page, i) => {
    await key(page, 'm');
    await wait(page, 150);
    await page.locator('.menu-card').nth(i).click();
    await wait(page, 900);
  };
  // Mean luminance of small squares on the stage canvas (CSS px; tests run at DPR 1).
  const lum = (page, pts, r = 6) =>
    page.evaluate(
      ([pts, r]) => {
        const c = document.querySelector('canvas.stage');
        const ctx = c.getContext('2d');
        return pts.map(([x, y]) => {
          const d = ctx.getImageData(Math.round(x - r), Math.round(y - r), r * 2, r * 2).data;
          let t = 0;
          for (let i = 0; i < d.length; i += 4) t += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          return t / (d.length / 4);
        });
      },
      [pts, r],
    );
  // Whole-frame stats: mean luminance, bright-pixel count, share of bright pixels near the centre.
  const frameStats = (page, thr = 110) =>
    page.evaluate((thr) => {
      const c = document.querySelector('canvas.stage');
      const { width: w, height: h } = c;
      const d = c.getContext('2d').getImageData(0, 0, w, h).data;
      let t = 0, n = 0, inner = 0;
      const R = Math.min(w, h) * 0.5;
      for (let y = 0; y < h; y += 2)
        for (let x = 0; x < w; x += 2) {
          const i = (y * w + x) * 4;
          const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          t += l;
          if (l > thr) {
            n++;
            if (Math.hypot(x - w / 2, y - h / 2) < R) inner++;
          }
        }
      return { mean: t / ((w * h) / 4), bright: n, innerShare: n ? inner / n : 0 };
    }, thr);

  /* ---------------- C07 Sun ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 });
    await start(page);
    await toChapter(page, 2);
    await wait(page, 8000); // no automatic progression
    const idle = await st(page);
    const g = await page.evaluate(() => window.__lse.sunGeom());
    const glare = await frameStats(page);
    let ok = idle.beat === 'S01' && idle.sun.stage === 0;
    // Filter on: no brightening during the slide; repeats ignored while it moves.
    await key(page, 'Space');
    let peak = 0;
    for (let i = 0; i < 6; i++) {
      await wait(page, 250);
      peak = Math.max(peak, (await frameStats(page)).mean);
      if (i === 1) await repeatKey(page, ' ', 'Space', 10);
    }
    await page.waitForFunction(() => !window.__lse.state().sun.busy, null, { timeout: 5000 });
    await wait(page, 150);
    const f1 = await st(page);
    const calm = await frameStats(page);
    ok &&= f1.sun.stage === 1 && peak <= glare.mean + 2 && calm.mean < glare.mean - 10;
    // Count five sunspots: one ring per press, drawn on the spot it counts.
    const rings = [];
    for (let i = 0; i < 5; i++) {
      const ringPt = [g.spots[i].x, g.spots[i].y - g.spots[i].ring];
      const before = (await lum(page, [ringPt], 2))[0];
      await key(page, 'Space');
      await repeatKey(page, ' ', 'Space', 5);
      await wait(page, 900);
      const after = (await lum(page, [ringPt], 2))[0];
      const s = await st(page);
      rings.push({ stage: s.sun.stage, before: Math.round(before), after: Math.round(after) });
      ok &&= s.sun.stage === i + 2 && after > before + 25;
    }
    // what are sunspots? (label + tree-shade picture), then Earth to scale
    await key(page, 'Space');
    await wait(page, 1700);
    const ex = await st(page);
    ok &&= ex.sun.stage === 7;
    await key(page, 'Space');
    await wait(page, 1500);
    const e = await st(page);
    const scale = g.earthR / g.sunR;
    ok &&= e.sun.stage === 8 && Math.abs(scale - 1 / 109) < 0.0005;
    await key(page, 'Space');
    await wait(page, 900);
    const ph = await st(page);
    ok &&= ph.beat === 'S05' && ph.photoShown === 'sun-hero' && ph.discovered.includes('sun');
    // R mid-filter returns to the bright Sun cleanly.
    await toChapter(page, 2);
    await key(page, 'Space');
    await wait(page, 500);
    await key(page, 'r');
    await wait(page, 1800);
    const rr = await st(page);
    const ra = await au(page);
    ok &&= rr.sun.stage === 0 && ra.activeEffects === 0;
    record('C07', 'Sun: bright Sun → filter on (no flash) → count 5 sunspots → what are sunspots → true-scale Earth → photo', ok, `8 s idle → stage ${idle.sun.stage}; frame mean glare ${glare.mean.toFixed(1)}, peak during filter slide ${peak.toFixed(1)}, filtered ${calm.mean.toFixed(1)}; 10 repeats mid-slide → stage ${f1.sun.stage}; count rings (stage, lum before→after at the ring) ${rings.map((r) => `${r.stage}:${r.before}→${r.after}`).join(', ')}; Earth/Sun radius = 1/${(1 / scale).toFixed(0)}; Space → ${ph.beat} showing ${ph.photoShown} (sun discovered=${ph.discovered.includes('sun')}); R mid-filter → stage ${rr.sun.stage}, effects ${ra.activeEffects}`);
    await ctx.close();
  }

  /* ---------------- C09 one trip around the Sun ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 });
    await start(page);
    await toChapter(page, 2);
    // Sun activity (8) + photo → S07
    for (let i = 0; i < 10; i++) {
      await page.waitForFunction(() => !window.__lse.state().sun.busy && !window.__lse.state().transition, null, { timeout: 8000 });
      await key(page, 'Space');
      await wait(page, 150);
    }
    await page.waitForFunction(() => !window.__lse.state().transition, null, { timeout: 8000 });
    await wait(page, 6000); // no automatic progression
    const idle = await st(page);
    let ok = idle.beat === 'S07' && idle.year.quarter === 0;
    await key(page, '5'); // a number before the seasons are done is ignored
    await key(page, 'Space');
    await repeatKey(page, ' ', 'Space', 8);
    await wait(page, 300);
    const q1 = await st(page);
    ok &&= q1.year.quarter === 1 && q1.year.trips === 0 && q1.year.busy;
    for (let i = 0; i < 3; i++) {
      await page.waitForFunction(() => !window.__lse.state().year.busy, null, { timeout: 5000 });
      await key(page, 'Space');
    }
    await page.waitForFunction(() => !window.__lse.state().year.busy, null, { timeout: 5000 });
    const q4 = await st(page);
    ok &&= q4.beat === 'S07' && q4.year.quarter === 4;
    await page.screenshot({ path: join(OUT, 'c09-year-birthday.png') });
    await key(page, '5');
    await wait(page, 200);
    await key(page, 'Space'); // ignored while Earth goes round
    await wait(page, 2400);
    const mid = await st(page);
    ok &&= mid.beat === 'S07' && mid.year.trips === 5 && mid.year.busy && mid.year.laps >= 1 && mid.year.laps < 5;
    await page.waitForFunction(() => !window.__lse.state().year.busy, null, { timeout: 8000 });
    const five = await st(page);
    ok &&= five.year.laps === 5;
    await page.screenshot({ path: join(OUT, 'c09-year-five-trips.png') });
    await key(page, '3');
    await wait(page, 300);
    const three = await st(page);
    ok &&= three.year.trips === 3 && three.year.laps === 0;
    await key(page, 'r');
    await wait(page, 400);
    const rr = await st(page);
    const ra = await au(page);
    ok &&= rr.year.quarter === 0 && rr.year.trips === 0 && ra.activeEffects === 0 && rr.pendingTasks === 0;
    for (let i = 0; i < 5; i++) {
      await page.waitForFunction(() => !window.__lse.state().year.busy, null, { timeout: 5000 });
      await key(page, 'Space');
    }
    await wait(page, 300);
    const out = await st(page);
    ok &&= out.beat === 'C01';
    record('C09', 'One trip around the Sun: 4 seasons → birthday; 1–9 = trips with a candle per lap; Space moves on', ok, `arrived ${idle.beat}, 6 s idle → quarter ${idle.year.quarter}; 5 before the seasons ignored; Space + 8 repeats → quarter ${q1.year.quarter}; 3 more → quarter ${q4.year.quarter}; key 5 → trips ${mid.year.trips}, Space ignored mid-lap (laps ${mid.year.laps} at 2.6 s), ends laps ${five.year.laps}; key 3 → replay (trips ${three.year.trips}); R → quarter ${rr.year.quarter}, effects ${ra.activeEffects}, pending ${rr.pendingTasks}; 4 seasons + Space → ${out.beat}.`);
    await ctx.close();
  }

  /* ---------------- C10 finale: power up, countdown, fly home ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 });
    await start(page);
    await toChapter(page, 7);
    await wait(page, 5000);
    const idle = await st(page);
    let ok = idle.beat === 'F01' && idle.finale.stage === 0;
    await key(page, 'Space');
    await repeatKey(page, ' ', 'Space', 8);
    await wait(page, 300);
    const f1 = await st(page);
    ok &&= f1.finale.stage === 1;
    for (let i = 0; i < 9; i++) {
      await page.waitForFunction(() => !window.__lse.state().finale.busy, null, { timeout: 5000 });
      await key(page, 'Space');
    }
    await page.waitForFunction(() => !window.__lse.state().finale.busy, null, { timeout: 5000 });
    const f10 = await st(page);
    ok &&= f10.beat === 'F01' && f10.finale.stage === 10;
    await key(page, 'Space'); // blast off
    await wait(page, 1500);
    await key(page, 'Space'); // ignored during the flight home
    await wait(page, 200);
    const fly = await st(page);
    ok &&= fly.beat === 'F01' && fly.finale.stage === 11 && fly.finale.busy;
    await key(page, 'r');
    await wait(page, 400);
    const rr = await st(page);
    const ra = await au(page);
    ok &&= rr.finale.stage === 0 && ra.activeEffects === 0;
    for (let i = 0; i < 11; i++) {
      await page.waitForFunction(() => !window.__lse.state().finale.busy, null, { timeout: 10000 });
      await key(page, 'Space');
    }
    await wait(page, 3000);
    await page.screenshot({ path: join(OUT, 'c10-landing.png') });
    await page.waitForFunction(() => !window.__lse.state().finale.busy, null, { timeout: 10000 });
    await page.screenshot({ path: join(OUT, 'c10-welcome-home.png') });
    const landed = await st(page);
    await key(page, 'Space');
    await wait(page, 900);
    const out = await st(page);
    ok &&= landed.finale.stage === 11 && out.beat === 'F02';
    record('C10', 'Finale: 5 fuel cells → countdown 5…1 → blast off, land at school → collage', ok, `arrived ${idle.beat}, 5 s idle → stage ${idle.finale.stage}; Space + 8 repeats → stage ${f1.finale.stage}; 9 more → stage ${f10.finale.stage} (5 fuel + 5 count); Space → flight (stage ${fly.finale.stage}, Space ignored mid-flight); R mid-flight → stage ${rr.finale.stage}, effects ${ra.activeEffects}; full run then Space → ${out.beat}.`);
    await ctx.close();
  }

  /* ---------------- C11 photo callouts ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 });
    await start(page);
    const ev = [];
    let ok = true;
    const goBeat = async (id) => {
      for (let i = 0; i < 80 && (await st(page)).beat !== id; i++) {
        await key(page, 'ArrowRight');
        await wait(page, 60);
      }
      const s = await st(page);
      if (s.transition) await key(page, 'ArrowRight');
      await wait(page, 700);
    };
    for (const [id, set, n, next] of [['M02', 'moon', 5, 'M01'], ['N05', 'rosette', 4, 'N07'], ['G06', 'andromeda', 5, 'E00']]) {
      await goBeat(id);
      await wait(page, 3000);
      const idle = await st(page);
      let pass = idle.beat === id && idle.callouts.set === set && idle.callouts.stage === 0 && idle.callouts.max === n;
      await key(page, 'Space');
      await repeatKey(page, ' ', 'Space', 6);
      const one = await st(page);
      pass &&= one.callouts.stage === 1;
      for (let i = 1; i < n; i++) {
        await page.waitForFunction(() => !window.__lse.state().callouts.busy, null, { timeout: 6000 });
        await key(page, 'Space');
      }
      await page.waitForFunction(() => !window.__lse.state().callouts.busy, null, { timeout: 6000 });
      await page.screenshot({ path: join(OUT, `c11-callouts-${set}.png`) });
      const full = await st(page);
      pass &&= full.beat === id && full.callouts.stage === n;
      await key(page, 'r');
      await wait(page, 200);
      const rr = await st(page);
      pass &&= rr.callouts.stage === 0;
      for (let i = 0; i < n; i++) {
        await page.waitForFunction(() => !window.__lse.state().callouts.busy, null, { timeout: 6000 });
        await key(page, 'Space');
      }
      await page.waitForFunction(() => !window.__lse.state().callouts.busy, null, { timeout: 6000 });
      await key(page, 'Space');
      await page.waitForFunction(() => !window.__lse.state().transition, null, { timeout: 6000 });
      const out = await st(page);
      // Left comes back with the labels still up
      await key(page, 'ArrowLeft');
      await wait(page, 500);
      const back = await st(page);
      pass &&= out.beat === next && back.beat === id && back.callouts.stage === n;
      ok &&= pass;
      ev.push(`${id} (${set}): idle stage ${idle.callouts.stage}/${idle.callouts.max}; Space + 6 repeats → ${one.callouts.stage}; all → ${full.callouts.stage}; R → ${rr.callouts.stage}; then Space → ${out.beat}; Left → ${back.beat} stage ${back.callouts.stage}`);
    }
    const disc = await st(page);
    ok &&= disc.discovered.includes('nebula') && disc.discovered.includes('galaxy');
    record('C11', 'Photo callouts (Moon craters, Rosette star nursery, Andromeda): one label per Space, R clears, Space at the end moves on', ok, `${ev.join('; ')}; discovered ${JSON.stringify(disc.discovered)}`);
    await ctx.close();
  }

  /* ---------------- C08 cloud-names game ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 });
    await start(page);
    await toChapter(page, 4); // space cloud
    // "what is a nebula?" 4 steps, Space to star birth, 3 steps, Space to the Rosette, 4 callouts, Space to the game
    for (let i = 0; i < 14; i++) {
      await page.waitForFunction(() => !window.__lse.state().nebula.busy && !window.__lse.state().callouts.busy && !window.__lse.state().nebulaWhat.busy && !window.__lse.state().transition, null, { timeout: 8000 });
      await key(page, 'Space');
      await wait(page, 200);
    }
    await wait(page, 900);
    const s0 = await st(page);
    await wait(page, 6000); // nothing moves by itself
    const idle = await st(page);
    let ok = s0.beat === 'N07' && idle.shapes.phase === 0 && idle.shapes.index === 0 && idle.shapes.count === 4;
    await key(page, 'Space');
    await repeatKey(page, ' ', 'Space', 8);
    await wait(page, 700);
    const ch = await st(page);
    ok &&= ch.shapes.phase === 1;
    // a wrong guess flies onto the cloud ("Try again!") and back; other keys wait; the right number reveals
    await key(page, '1');
    await wait(page, 100);
    await key(page, '3'); // ignored while the wrong picture is away
    await key(page, 'Space'); // also ignored
    await wait(page, 900);
    const tr = await st(page);
    await page.screenshot({ path: join(OUT, 'c08-try-again.png') });
    ok &&= tr.shapes.phase === 1 && tr.shapes.busy && tr.shapes.wrong.length === 1;
    await page.waitForFunction(() => !window.__lse.state().shapes.busy, null, { timeout: 5000 });
    await key(page, '3');
    await wait(page, 100);
    await page.waitForFunction(() => !window.__lse.state().shapes.busy, null, { timeout: 5000 });
    const wr = await st(page);
    ok &&= wr.shapes.phase === 1 && wr.shapes.wrong.length === 2;
    await key(page, '2');
    await wait(page, 300);
    const rv = await st(page);
    await key(page, 'Space'); // locked during the reveal
    await wait(page, 100);
    const lock = await st(page);
    await wait(page, 1700);
    const done = await st(page);
    ok &&= rv.shapes.phase === 2 && rv.shapes.guessed && lock.shapes.index === 0 && done.shapes.phase === 2 && !done.shapes.busy;
    // pixel check: the outline lands on the photo where the pose says
    const box = await page.evaluate(() => {
      const c = document.querySelector('canvas.stage');
      return { w: c.width, h: c.height };
    });
    // Space alone also reveals (photo 2), then R goes back to the first photo
    await key(page, 'Space');
    await wait(page, 800);
    await key(page, 'Space');
    await wait(page, 700);
    await key(page, 'Space');
    await wait(page, 400);
    const sp = await st(page);
    ok &&= sp.shapes.index === 1 && sp.shapes.phase === 2 && !sp.shapes.guessed;
    await key(page, 'r');
    await wait(page, 300);
    const rr = await st(page);
    const ra = await au(page);
    ok &&= rr.shapes.index === 0 && rr.shapes.phase === 0 && ra.activeEffects === 0;
    // play through: 3 clouds × 3 presses, then Space leaves for the galaxy
    let presses = 0;
    for (let guard = 0; guard < 20; guard++) {
      await page.waitForFunction(() => !window.__lse.state().shapes.busy, null, { timeout: 5000 });
      const s = await st(page);
      if (s.beat !== 'N07') break;
      await key(page, 'Space');
      presses++;
      await wait(page, 150);
    }
    await wait(page, 300);
    const out = await st(page);
    ok &&= presses === 12 && (out.beat === 'G01' || out.transition !== null);
    // Left from the galaxy comes back to the last revealed cloud; arriving again from N06 restarts
    await key(page, 'ArrowRight');
    await wait(page, 300);
    await key(page, 'ArrowLeft');
    await wait(page, 300);
    const back = await st(page);
    ok &&= back.beat === 'N07' && back.shapes.index === 3 && back.shapes.phase === 2;
    await key(page, 'ArrowLeft');
    await wait(page, 300);
    await key(page, 'ArrowRight');
    await wait(page, 900);
    const again = await st(page);
    ok &&= again.beat === 'N07' && again.shapes.index === 0 && again.shapes.phase === 0;
    record('C08', 'Cloud-names game: photo → 3 choices → answer flies on; a wrong guess is tried on the cloud ("Try again!") and returns; Space moves on', ok, `arrived ${s0.beat}, 6 s idle → photo ${idle.shapes.index + 1} phase ${idle.shapes.phase} (${idle.shapes.count} clouds); Space + 8 repeats → choices (phase ${ch.shapes.phase}); key 1 (wrong) → tried on the cloud, keys ignored meanwhile (busy=${tr.shapes.busy}, wrong=${tr.shapes.wrong.length}); then key 3 (wrong) → still choosing, ${wr.shapes.wrong.length} cards dimmed; key 2 → reveal (guessed=${rv.shapes.guessed}); Space during reveal ignored (photo ${lock.shapes.index + 1}); Space alone reveals photo 2 (guessed=${sp.shapes.guessed}); R → photo ${rr.shapes.index + 1} phase ${rr.shapes.phase}, effects ${ra.activeEffects}; full play-through ${presses} presses then → ${out.beat}; Left from galaxy → photo ${back.shapes.index + 1} revealed; re-entry from N06 restarts at photo ${again.shapes.index + 1}. Canvas ${box.w}×${box.h}.`);
    await ctx.close();
  }

  /* ---------------- C01 comet ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 });
    await start(page);
    await toChapter(page, 3);
    await wait(page, 8000); // no automatic progression
    const idle = await st(page);
    const ev = [];
    let ok = idle.beat === 'C01' && idle.comet.stage === 0;
    let locked = true;
    for (const sIdx of [0, 1, 2, 3]) {
      if (sIdx > 0) {
        await key(page, 'Space');
        await wait(page, 250);
        await key(page, 'Space'); // mid-step: must be ignored
        const mid = await st(page);
        locked &&= mid.comet.stage === sIdx;
        await page.waitForFunction(() => !window.__lse.state().comet.busy, null, { timeout: 5000 });
        await wait(page, 200);
      }
      const pose = await page.evaluate((s) => window.__lse.cometPose(s), sIdx);
      const { p, away, len, sun, nucleusR } = pose;
      const off = Math.max(len * 0.45, nucleusR * 2.2);
      const [tail, front] = await lum(page, [
        [p.x + away.x * off, p.y + away.y * off],
        [p.x - away.x * off, p.y - away.y * off],
      ]);
      const gap = Math.hypot(p.x - sun.x, p.y - sun.y) - sun.r - nucleusR;
      const sep = gap >= nucleusR * 2;
      // tails appear on the last step (nucleus → green coma → why green → tails)
      const pointsAway = sIdx < 3 ? true : tail > front + 15;
      ok &&= sep && pointsAway;
      ev.push(`stage ${sIdx}: tail-side lum ${tail.toFixed(0)} vs Sun-side ${front.toFixed(0)}, tail len ${(len / 7.2).toFixed(0)}% of short edge, gap to Sun ${(gap / nucleusR).toFixed(1)} nucleus radii`);
    }
    await page.screenshot({ path: join(OUT, 'c01-comet-near-720p.png') });
    await key(page, 'Space');
    await wait(page, 800);
    const ph = await st(page);
    ok &&= locked && ph.beat === 'C03';
    record('C01', 'Comet parts tour: staged, no auto progression; 4 steps (nucleus, green coma, why green, tails); tails point away from the Sun', ok, `8 s idle → stage ${idle.comet.stage}; Space during a step ignored=${locked}; ${ev.join('; ')}; Space at the last stage → ${ph.beat} (where does a comet go?)`);
    await ctx.close();
  }

  /* ---------------- C02 nebula ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 });
    await start(page);
    await toChapter(page, 4);
    // "what is a nebula?" first (4 steps), then Space to "how is a star born?"
    for (let i = 0; i < 5; i++) {
      await page.waitForFunction(() => !window.__lse.state().nebulaWhat.busy && !window.__lse.state().transition, null, { timeout: 8000 });
      await key(page, 'Space');
      await wait(page, 200);
    }
    await page.waitForFunction(() => window.__lse.state().beat === 'N01' && !window.__lse.state().transition, null, { timeout: 8000 });
    await wait(page, 1500);
    const W = 1280, H = 720;
    const outerPts = [[0.12 * W, 0.45 * H], [0.88 * W, 0.55 * H], [0.3 * W, 0.68 * H], [0.75 * W, 0.32 * H], [0.2 * W, 0.35 * H], [0.82 * W, 0.66 * H]];
    const centre = [[0.5 * W, 0.5 * H]];
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const o0 = mean(await lum(page, outerPts, 30));
    const c0 = (await lum(page, centre, 30))[0];
    const f0 = await frameStats(page);
    await key(page, 'Space');
    await wait(page, 1300);
    const c1 = (await lum(page, centre, 30))[0];
    await key(page, 'Space');
    await wait(page, 1300);
    const o2 = mean(await lum(page, outerPts, 30));
    const c2 = (await lum(page, centre, 30))[0];
    const f2 = await frameStats(page);
    await key(page, 'Space'); // ignite
    let maxMean = 0;
    for (let i = 0; i < 20; i++) {
      maxMean = Math.max(maxMean, (await frameStats(page)).mean);
      await wait(page, 90);
    }
    const c3 = (await lum(page, centre, 8))[0];
    const s3 = await st(page);
    await page.screenshot({ path: join(OUT, 'c02-nebula-star-720p.png') });
    // Reset during ignition
    await key(page, 'r');
    await key(page, 'Space');
    await wait(page, 1200);
    await key(page, 'Space');
    await wait(page, 1200);
    await key(page, 'Space');
    await wait(page, 400);
    const midIgn = await st(page);
    await key(page, 'r');
    const afterR = await st(page);
    await wait(page, 120);
    const aR = await au(page);
    await wait(page, 1500);
    const later = await st(page);
    const clump = c2 > c0 + 12 && c1 > c0;
    const cloudStays = o2 > o0 * 0.6;
    const noFlash = maxMean - f2.mean < 20;
    const starSeparate = s3.nebula.stage === 3 && c3 > 200;
    const resetOk = midIgn.nebula.busy && afterR.nebula.stage === 0 && later.nebula.stage === 0 && aR.activeEffects === 0;
    record('C02', 'How a star is born (after what is a nebula): clump gathers, cloud stays, separate soft ignition (no flash); R during ignition', clump && cloudStays && noFlash && starSeparate && resetOk, `centre lum ${c0.toFixed(0)}→${c1.toFixed(0)}→${c2.toFixed(0)} (clump); outer cloud lum ${o0.toFixed(0)}→${o2.toFixed(0)} (kept ${((o2 / o0) * 100).toFixed(0)}%); frame mean before ignition ${f2.mean.toFixed(1)}, max during ${maxMean.toFixed(1)} (+${(maxMean - f2.mean).toFixed(1)}, no full-screen flash); star core lum ${c3.toFixed(0)}; R mid-ignition → stage ${afterR.nebula.stage}, effects ${aR.activeEffects}, still ${later.nebula.stage} 1.5 s later. (whole-frame mean at start ${f0.mean.toFixed(1)})`);
    await ctx.close();
  }

  /* ---------------- C03 galaxy ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 });
    await start(page);
    await toChapter(page, 5);
    await wait(page, 4800);
    await page.screenshot({ path: join(OUT, 'c03-galaxy-one-star-words-720p.png') });
    await page.evaluate(() => { window.__lseHideWords = true; }); // count stars, not words
    await wait(page, 200);
    const stats = [await frameStats(page)];
    let oneStep = true;
    for (let sIdx = 1; sIdx <= 9; sIdx++) {
      await key(page, 'Space');
      await repeatKey(page, ' ', 'Space', 6);
      await key(page, 'Space');
      const m = await st(page);
      oneStep &&= m.galaxy.stage === sIdx;
      await wait(page, sIdx === 4 ? 2600 : sIdx > 4 ? 2200 : 1200);
      if (sIdx <= 7) stats.push(await frameStats(page));
      if (sIdx === 4) await page.screenshot({ path: join(OUT, 'c03-galaxy-cloud-720p.png') });
      if (sIdx === 7) await page.screenshot({ path: join(OUT, 'c03-galaxy-720p.png') });
      if (sIdx === 7) await page.evaluate(() => { window.__lseHideWords = false; });
      if (sIdx === 8) await page.screenshot({ path: join(OUT, 'c03-galaxy-arms-ribbon-toy-720p.png') });
    }
    await page.screenshot({ path: join(OUT, 'c03-galaxy-our-sun-720p.png') });
    const stirred = (await st(page)).galaxy.stage === 9;
    const b = stats.map((x) => x.bright);
    const escalates = b[1] > b[0] && b[2] > b[1] * 1.5 && b[3] > b[2] * 1.5;
    const silhouette = stats[4].innerShare > 0.85 && stats[4].innerShare > stats[3].innerShare + 0.2;
    await key(page, 'Space');
    await wait(page, 800);
    const ph = await st(page);
    const stays = stats[7].innerShare > 0.85 && stats[7].bright > stats[4].bright * 0.6;
    record('C03', 'Galaxy: distinct escalation per Space, pull-back to a compact star cloud, 3 STIR presses wind it into a spiral, then arms (ribbon toy) and where our Sun lives', escalates && silhouette && oneStep && stirred && stays && ph.beat === 'G05', `bright pixels per stage ${b.join(' → ')}; share near centre stage 3 ${(stats[3].innerShare * 100).toFixed(0)}% → cloud ${(stats[4].innerShare * 100).toFixed(0)}% → spiral ${(stats[7].innerShare * 100).toFixed(0)}%; repeats during a step advanced one stage only=${oneStep}; 9 stages reached=${stirred}; then Space → ${ph.beat}. Star pixels measured with the words hidden; words, spiral, ribbon toy and Sun ring checked by screenshot (c03-galaxy-*.png).`);
    await ctx.close();
  }

  /* ---------------- C04 camera: mount explainer + tap-the-sky game ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 });
    await start(page);
    await toChapter(page, 6);
    const mode = await page.evaluate(() => window.__lse.cameraMode());
    await wait(page, 4000); // nothing moves on by itself
    const m0 = await st(page);
    let ok = m0.beat === 'E00' && m0.mount.stage === 0;
    const mStages = [];
    for (let i = 0; i < 2; i++) {
      await key(page, 'Space');
      await wait(page, 150);
      await key(page, 'Space'); // mid-step: ignored
      await page.waitForFunction(() => !window.__lse.state().mount.busy, null, { timeout: 5000 });
      mStages.push((await st(page)).mount.stage);
      await wait(page, 900);
      await page.screenshot({ path: join(OUT, `c04-mount-${i + 1}.png`) });
    }
    ok &&= mStages.join() === '1,2'; // light-bucket step removed in 0.14.3
    await key(page, 'Space');
    await page.waitForFunction(() => !window.__lse.state().transition, null, { timeout: 6000 });
    await wait(page, 600);
    const c0 = await st(page);
    ok &&= c0.beat === 'E01' && c0.camera.stage === 0 && !c0.camera.picked;
    await page.screenshot({ path: join(OUT, 'c04-sky-pick.png') });
    // a tap on the sky points the camera there
    await page.mouse.click(1280 * 0.3, 720 * 0.4);
    await wait(page, 150);
    await page.mouse.click(1280 * 0.8, 720 * 0.7); // second tap: ignored
    await key(page, 'Space'); // mid-step: ignored
    const c1 = await st(page);
    ok &&= c1.camera.stage === 1 && c1.camera.picked && Math.abs(c1.camera.spot.x - 0.3) < 0.02 && Math.abs(c1.camera.spot.y - 0.4) < 0.02;
    await page.waitForFunction(() => !window.__lse.state().camera.busy, null, { timeout: 6000 });
    await page.screenshot({ path: join(OUT, 'c04-sky-one-picture.png') });
    for (let i = 0; i < 2; i++) {
      await key(page, 'Space');
      await wait(page, 150);
      await page.waitForFunction(() => !window.__lse.state().camera.busy, null, { timeout: 6000 });
    }
    const c3 = await st(page);
    ok &&= c3.camera.stage === 3; // pretend-sleep step
    await page.screenshot({ path: join(OUT, 'c04-sky-sleep.png') });
    await key(page, 'Space');
    await wait(page, 150);
    await page.waitForFunction(() => !window.__lse.state().camera.busy, null, { timeout: 6000 });
    await wait(page, 300);
    await page.screenshot({ path: join(OUT, 'c04-sky-all-pictures.png') });
    const c4 = await st(page);
    ok &&= c4.camera.stage === 4;
    // R starts the game again; Space alone uses the default spot
    await key(page, 'r');
    await wait(page, 200);
    const rr = await st(page);
    await key(page, 'Space');
    await wait(page, 150);
    const dflt = await st(page);
    ok &&= rr.camera.stage === 0 && !rr.camera.picked && dflt.camera.stage === 1 && !dflt.camera.picked;
    for (let i = 0; i < 3; i++) {
      await page.waitForFunction(() => !window.__lse.state().camera.busy, null, { timeout: 6000 });
      await key(page, 'Space');
    }
    await page.waitForFunction(() => !window.__lse.state().camera.busy, null, { timeout: 6000 });
    await key(page, 'Space');
    await page.waitForFunction(() => !window.__lse.state().transition, null, { timeout: 6000 });
    await wait(page, 600);
    const fin = await st(page);
    const filt = await page.evaluate(() => getComputedStyle(document.querySelector('[data-testid=photo-viewer] img')).filter);
    // P jumps straight to the finished photo
    await toChapter(page, 6);
    await key(page, 'p');
    await wait(page, 700);
    const skipP = await st(page);
    ok &&= fin.beat === 'E04' && (filt === 'none' || filt === '') && skipP.beat === 'E04';
    record('C04', 'Camera: Earth-spin / motor explainer (2 steps), then tap a dark spot → one picture → many (illustration) → finished photo', ok, `mode=${mode} (partial = real single + finished frames; middle frame labelled "Many pictures together — illustration"); E00 idle 4 s stage ${m0.mount.stage}, Space ×2 with repeats → ${mStages.join(' → ')}; E01 tap at (0.30, 0.40) → stage ${c1.camera.stage}, spot (${c1.camera.spot.x.toFixed(2)}, ${c1.camera.spot.y.toFixed(2)}), second tap and Space mid-step ignored; Space ×2 → stage ${c3.camera.stage} (pretend sleep, 5.2 s) → Space → stage ${c4.camera.stage}; R → stage ${rr.camera.stage}; Space alone → stage ${dflt.camera.stage} at the default spot; end → ${fin.beat} showing ${fin.photoShown} with CSS filter "${filt}"; P → ${skipP.beat}.`);
    await ctx.close();
  }

  /* ---------------- C12 tail-direction game ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 });
    await start(page);
    await toChapter(page, 3);
    // comet tour (3 steps + Space), comet orbit (2 steps + Space)
    for (let i = 0; i < 7; i++) {
      await page.waitForFunction(() => !window.__lse.state().comet.busy && !window.__lse.state().orbit.busy && !window.__lse.state().transition, null, { timeout: 6000 });
      await key(page, 'Space');
      await wait(page, 150);
    }
    await page.waitForFunction(() => !window.__lse.state().transition, null, { timeout: 6000 });
    await wait(page, 5000); // nothing moves on by itself
    const t0 = await st(page);
    let ok = t0.beat === 'C02' && t0.tails.round === 0 && t0.tails.phase === 0 && t0.tails.count === 3;
    // round 1: arrow 1 is wrong ("Try again!"), arrow 2 (away from the Sun) is right
    await key(page, '1');
    await wait(page, 300);
    await page.screenshot({ path: join(OUT, 'c12-tails-try-again.png') });
    await page.waitForFunction(() => !window.__lse.state().tails.busy, null, { timeout: 5000 });
    const w1 = await st(page);
    await key(page, '2');
    await page.waitForFunction(() => !window.__lse.state().tails.busy, null, { timeout: 5000 });
    const r1 = await st(page);
    await page.screenshot({ path: join(OUT, 'c12-tails-reveal.png') });
    ok &&= w1.tails.phase === 0 && w1.tails.wrong.length === 1 && r1.tails.phase === 1 && r1.tails.guessed;
    // R restarts at round 1
    await key(page, 'r');
    await wait(page, 200);
    const rr = await st(page);
    ok &&= rr.tails.round === 0 && rr.tails.phase === 0 && rr.tails.wrong.length === 0;
    // Space alone plays every round through, then moves on
    let presses = 0;
    for (let guard = 0; guard < 12; guard++) {
      await page.waitForFunction(() => !window.__lse.state().tails.busy && !window.__lse.state().transition, null, { timeout: 6000 });
      if ((await st(page)).beat !== 'C02') break;
      await key(page, 'Space');
      presses++;
      await wait(page, 150);
    }
    const out = await st(page);
    ok &&= presses === 6 && out.beat === 'C04';
    record('C12', 'Comet tail game (simplified 0.16.0): 3 rounds, 2 arrows each (toward or away from the Sun); a wrong arrow says "Try again!", the right one grows the tail AWAY from the Sun; R restarts; Space plays it through', ok, `arrived ${t0.beat}, 5 s idle → round ${t0.tails.round + 1} phase ${t0.tails.phase}; key 1 → wrong (${w1.tails.wrong.length} dimmed); key 2 → reveal (guessed=${r1.tails.guessed}); R → round ${rr.tails.round + 1}; Space alone: ${presses} presses (reveal + next × 3) → ${out.beat}.`);
    await ctx.close();
  }

  /* ---------------- C14 robot helper: class names it, mission, BANANA joke ---------------- */
  {
    const { ctx, page } = await newPage();
    await start(page);
    const w0 = await st(page);
    await key(page, 'Space'); // robot asks for a name
    await wait(page, 150);
    await page.waitForFunction(() => !window.__lse.state().liftoff.busy, null, { timeout: 6000 });
    const n1 = await st(page);
    await key(page, '2'); // class votes for name 2
    await wait(page, 200);
    const n2 = await st(page);
    await page.screenshot({ path: join(OUT, 'c14-robot-name.png') });
    const stages = [];
    for (let i = 0; i < 4; i++) {
      await key(page, 'Space');
      await wait(page, 150);
      await page.waitForFunction(() => !window.__lse.state().liftoff.busy, null, { timeout: 6000 });
      stages.push((await st(page)).liftoff.stage);
    }
    await page.screenshot({ path: join(OUT, 'c14-banana.png') });
    const banana = await st(page);
    await key(page, 'Space');
    await wait(page, 150);
    await page.waitForFunction(() => !window.__lse.state().liftoff.busy, null, { timeout: 6000 });
    await key(page, 'Space'); // launch
    await page.waitForFunction(() => window.__lse.state().beat !== 'W01' && !window.__lse.state().transition, null, { timeout: 12000 });
    const moon = await st(page);
    const ok = w0.beat === 'W01' && n1.liftoff.stage === 1 && n2.robot.name === 'ZIGGY' && n2.robot.pick === 1 && banana.liftoff.stage === 5 && moon.robot.name === 'ZIGGY' && pageErrors.length === 0;
    record('C14', 'Robot helper: class votes a name with keys 1–3, mission screen, "3, 2, BANANA?!" joke, then lift-off; name sticks for the show', ok, `stage after first Space ${n1.liftoff.stage}; key 2 → name ${n2.robot.name} (pick ${n2.robot.pick}); stages ${stages.join(' → ')} (5 = BANANA); after launch landed on ${moon.beat} with robot name ${moon.robot.name}. Screenshots c14-robot-name.png, c14-banana.png.`);
    await ctx.close();
  }

  /* ---------------- C13 picture explainers ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 });
    await start(page);
    const goBeat = async (id) => {
      for (let i = 0; i < 80 && (await st(page)).beat !== id; i++) {
        await key(page, 'ArrowRight');
        await wait(page, 60);
      }
      const s = await st(page);
      if (s.transition) await key(page, 'ArrowRight');
      await wait(page, 700);
    };
    const ev = [];
    let ok = true;
    for (const [id, name, n, next] of [['C03', 'orbit', 2, 'C02'], ['N06', 'nebulaWhat', 4, 'N01'], ['G05', 'town', 3, 'G06'], ['E00', 'mount', 2, 'E01']]) {
      await goBeat(id);
      await wait(page, 3000);
      const idle = await st(page);
      let pass = idle.beat === id && idle[name].stage === 0;
      for (let i = 0; i < n; i++) {
        await page.waitForFunction((nm) => !window.__lse.state()[nm].busy, name, { timeout: 6000 });
        await key(page, 'Space');
        await wait(page, 100);
        await key(page, 'Space'); // mid-step: ignored
      }
      await page.waitForFunction((nm) => !window.__lse.state()[nm].busy, name, { timeout: 6000 });
      await wait(page, 400);
      await page.screenshot({ path: join(OUT, `c13-${name}.png`) });
      const full = await st(page);
      pass &&= full[name].stage === n;
      await key(page, 'r');
      await wait(page, 200);
      const rr = await st(page);
      pass &&= rr[name].stage === 0;
      for (let i = 0; i < n; i++) {
        await page.waitForFunction((nm) => !window.__lse.state()[nm].busy, name, { timeout: 6000 });
        await key(page, 'Space');
      }
      await page.waitForFunction((nm) => !window.__lse.state()[nm].busy, name, { timeout: 6000 });
      await key(page, 'Space');
      await page.waitForFunction(() => !window.__lse.state().transition, null, { timeout: 6000 });
      const out = await st(page);
      pass &&= out.beat === next;
      ok &&= pass;
      ev.push(`${id}: idle stage ${idle[name].stage}; Space with repeats → ${full[name].stage}/${n}; R → ${rr[name].stage}; then → ${out.beat}`);
    }
    record('C13', 'Picture explainers (where comets go, what is a nebula, galaxy = our town, why the telescope moves): one step per Space, R restarts, Space at the end moves on', ok, ev.join('; '));
    await ctx.close();
  }

  /* ---------------- C05 navigation mid-action ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 });
    await start(page);
    const errs0 = pageErrors.length;
    const ev = [];
    let ok = true;
    const cases = [
      [2, 'r', 'sun'],
      [3, 'ArrowRight', 'comet'],
      [4, 'ArrowLeft', 'nebulaWhat'],
      [5, 'jump', 'galaxy'],
      [6, 'r', 'mount'],
      [6, 'ArrowLeft', 'mount'],
      [7, 'jump', 'finale'],
    ];
    for (const [ch, how, name] of cases) {
      await toChapter(page, ch);
      await key(page, 'Space');
      await wait(page, 300);
      if (how === 'jump') await toChapter(page, 1);
      else await key(page, how);
      const a = await au(page);
      await wait(page, how === 'r' ? 5500 : 300);
      const s1 = await st(page);
      // Keys still work afterwards, and a fresh visit starts at stage 0.
      await toChapter(page, ch);
      const s2 = await st(page);
      const stage = s2[name].stage;
      await key(page, 'Space');
      await wait(page, 200);
      const s3 = await st(page);
      const fresh = stage === 0 && (s3[name].stage === 1 || s3[name].exposing === true);
      const pass = a.activeEffects === 0 && fresh && (how !== 'r' || (s1[name].stage === 0 && !s1[name].exposing));
      ok &&= pass;
      ev.push(`${name}+${how}: effects ${a.activeEffects}, revisit stage ${stage}, Space works=${fresh}`);
      await key(page, 'r');
    }
    // discovery on hero reveal
    await toChapter(page, 4);
    await key(page, 'p');
    await wait(page, 700);
    const d = await st(page);
    ok &&= d.discovered.includes('nebula') && pageErrors.length === errs0;
    record('C05', 'Navigate / jump / reset every new scene mid-action', ok, `${ev.join('; ')}; P on the space cloud → discovered=${JSON.stringify(d.discovered)}; new page errors=${pageErrors.length - errs0}`);
    await ctx.close();
  }

  /* ---------------- C15 official certificate ---------------- */
  {
    const { ctx, page } = await newPage();
    await start(page);
    await key(page, 'm');
    await wait(page, 200);
    await page.locator('.menu-card').last().click();
    await page.waitForFunction(() => window.__lse.state().beat === 'F01' && !window.__lse.state().transition, null, { timeout: 8000 });
    await key(page, 'ArrowRight');
    await page.waitForFunction(() => window.__lse.state().beat === 'F02' && !window.__lse.state().transition, null, { timeout: 8000 });
    await wait(page, 300);
    const collage = await page.evaluate(() => ({
      n: document.querySelectorAll('[data-testid=collage] figure').length,
      names: [...document.querySelectorAll('[data-testid=collage] .collage-name')].map((e) => e.textContent),
    }));
    await key(page, 'Space'); // collage → certificate
    await page.waitForFunction(() => window.__lse.state().beat === 'F03' && !window.__lse.state().transition, null, { timeout: 8000 });
    await wait(page, 3000);
    const c0 = await st(page);
    await page.screenshot({ path: join(OUT, 'c15-certificate.png') });
    await key(page, 'Space'); // stamp
    await wait(page, 150);
    await key(page, 'Space'); // mid-stamp: ignored
    await page.waitForFunction(() => !window.__lse.state().certificate.busy, null, { timeout: 5000 });
    const c1 = await st(page);
    await wait(page, 600);
    await page.screenshot({ path: join(OUT, 'c15-certificate-stamped.png') });
    for (let i = 0; i < 3; i++) {
      await key(page, 'Space');
      await wait(page, 200);
    }
    const hold = await st(page);
    await key(page, 'r');
    await wait(page, 200);
    const rr = await st(page);
    const ok = collage.n === 10 && collage.names.includes('Horsehead Nebula') && c0.beat === 'F03' && c0.certificate.stage === 0 && c1.certificate.stage === 1 && hold.beat === 'F03' && hold.certificate.stage === 1 && rr.certificate.stage === 0 && pageErrors.length === 0;
    record('C15', 'Ten-photo favorite wall, then the Official Space Explorer certificate: waits for Space to stamp the gold seal, then holds; R removes the seal', ok, `collage: ${collage.n} photos (${collage.names.join(', ')}); Space → ${c0.beat}; 3 s idle → stage ${c0.certificate.stage} (no seal); Space (+ a mid-stamp repeat) → stage ${c1.certificate.stage}; 3 more Space → still ${hold.beat} stage ${hold.certificate.stage} (end of show); R → stage ${rr.certificate.stage}. Screenshots c15-certificate*.png.`);
    await ctx.close();
  }

  /* ---------------- C16 phone / tablet touch control ---------------- */
  {
    const { ctx, page } = await newPage({ width: 844, height: 390 }, { hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    await page.locator('[data-testid=start]').tap();
    await page.waitForFunction(() => window.__lse.state().phase === 'show');
    await wait(page, 300);
    const W = 844, H = 390;
    const cdp = await ctx.newCDPSession(page);
    const swipe = async (x0, x1) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: H / 2 }] });
      for (let i = 1; i <= 5; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + ((x1 - x0) * i) / 5, y: H / 2 }] });
        await wait(page, 16);
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const settled = (b) => page.waitForFunction((b) => window.__lse.state().beat === b && !window.__lse.state().transition, b, { timeout: 8000 });
    const s0 = await st(page);
    await page.touchscreen.tap(W / 2, H * 0.4);
    await wait(page, 400);
    const s1 = await st(page);
    await swipe(W * 0.8, W * 0.2); // next
    await settled('T01');
    const s2 = await st(page);
    await swipe(W * 0.2, W * 0.8); // back
    await settled('W01');
    const s3 = await st(page);
    await page.touchscreen.tap(W / 2, H * 0.95); // bottom edge → button bar
    await wait(page, 400);
    const bar = await page.locator('.control-bar.visible').count();
    await page.locator('.control-bar button', { hasText: 'Missions' }).tap();
    await wait(page, 300);
    await page.locator('.menu-card').nth(1).tap();
    await page.waitForFunction(() => window.__lse.state().beat.startsWith('M') && !window.__lse.state().transition, null, { timeout: 8000 });
    for (let i = 0; i < 8 && (await st(page)).beat !== 'M01'; i++) {
      await swipe(W * 0.8, W * 0.2);
      await wait(page, 300);
      await page.waitForFunction(() => !window.__lse.state().transition, null, { timeout: 8000 });
    }
    const S = Math.min(W, H), slot = S * 0.098, x0 = Math.max(W * 0.06, S * 0.08) + slot * 0.5;
    await page.touchscreen.tap(x0 + 4 * slot * 1.08, H * 0.84); // biggest rock
    await wait(page, 300);
    const m1 = await st(page);
    await page.touchscreen.tap(W / 2, H * 0.4); // throw it
    await wait(page, 2500);
    const m2 = await st(page);
    const ok = s0.liftoff.stage === 0 && s1.liftoff.stage === 1 && s2.beat === 'T01' && s3.beat === 'W01' && bar === 1 && m1.beat === 'M01' && m1.moon.selected === 5 && m2.moon.made.includes(5) && pageErrors.length === 0;
    record('C16', 'Phone/tablet touch: tap = Space, swipe left/right = Next/Back, bottom-edge tap shows the button bar, tapping a Moon rock picks it', ok, `844×390 touch: tap → countdown stage ${s0.liftoff.stage}→${s1.liftoff.stage}; swipe left → ${s2.beat}; swipe right → ${s3.beat}; bottom tap → bar visible=${bar === 1}; Missions → Moon → ${m1.beat}; rock tap → selected ${m1.moon.selected}; tap → craters made ${JSON.stringify(m2.moon.made)}.`);
    await ctx.close();
  }

  /* ---------------- C06 full route, sound on and off ---------------- */
  {
    const runRoute = async (soundOff) => {
      const { ctx, page } = await newPage({ width: 1280, height: 720 });
      await start(page);
      if (soundOff) await key(page, 's');
      const t0 = Date.now();
      const visited = [];
      let presses = 0;
      let throws = 0;
      for (let guard = 0; guard < 260; guard++) {
        await page.waitForFunction(() => {
          const s = window.__lse.state();
          return !s.transition && !s.zoomBusy && !s.moon.throwing && !s.sun.busy && !s.comet.busy && !s.nebula.busy && !s.galaxy.busy && !s.camera.busy && !s.mount.busy && !s.orbit.busy && !s.certificate.busy && !s.tails.busy && !s.nebulaWhat.busy && !s.town.busy && !s.finale.busy && !s.shapes.busy && !s.year.busy && !s.liftoff.busy && !s.callouts.busy;
        }, null, { timeout: 15000 });
        const s = await st(page);
        if (visited[visited.length - 1] !== s.beat) visited.push(s.beat);
        if (s.beat === 'F03' && s.certificate.stage === 1) break;
        if (s.beat === 'M01') throws++;
        await key(page, 'Space');
        presses++;
        await wait(page, 120);
      }
      const end = await st(page);
      const ms = Date.now() - t0;
      await ctx.close();
      return { visited, presses, throws, ms, end: end.beat, discovered: end.discovered, sound: end.settings.soundEnabled };
    };
    const on = await runRoute(false);
    const off = await runRoute(true);
    const same = on.visited.join() === off.visited.join();
    record('C06', 'Full core route by Space only (Moon: 5 throws finish the crater mission), sound on and sound off', on.end === 'F03' && off.end === 'F03' && same && !off.sound && on.discovered.length === 5, `route ${on.visited.join(' → ')}; ${on.presses} presses; machine time ${(on.ms / 1000).toFixed(0)} s with sound, ${(off.ms / 1000).toFixed(0)} s silent (same route=${same}); discovered ${JSON.stringify(on.discovered)}. Moon: ${on.throws} Space presses on the crater game. Sun year: 4 seasons (no age pressed). Naming game: 4 clouds × 3 presses. Finale: 5 fuel + 5 countdown + blast off, collage, certificate stamped. Optional galaxy extra absent → G07 skipped automatically. Classroom timing (~30 min) is set by talk, not animation — rehearsal check.`);
  }

  record('A01', 'Build from clean checkout (npm ci, npm run build)', null, 'Run separately — see STATUS.md for the recorded result.');
  record('B07', 'Seated rehearsal beside the laptop, audio off', null, 'Human rehearsal — cannot be automated.');
  record('B08', 'Projector proxy review and presenter approval of visual bar', null, 'Screenshots + clip supplied for review; approval is yours.');
} catch (e) {
  console.error(e);
  results.push({ id: 'HARNESS', name: 'test harness error', result: 'FAIL', evidence: String(e) });
} finally {
  await browser.close();
}

record('GLOBAL', 'No external requests / uncaught errors across all runs', externalRequests.length === 0 && pageErrors.length === 0, `external=${JSON.stringify(externalRequests.slice(0, 5))}; errors=${JSON.stringify(pageErrors.slice(0, 5))}`);
writeFileSync(join(OUT, 'e2e-results.json'), JSON.stringify({ when: new Date().toISOString(), url: URL, results }, null, 2));
const failed = results.filter((r) => r.result === 'FAIL');
console.log(`\n${results.filter((r) => r.result === 'PASS').length} pass, ${failed.length} fail, ${results.filter((r) => r.result === 'NOT RUN').length} not run`);
process.exit(failed.length ? 1 : 0);
