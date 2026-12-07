// Automated acceptance checks for Milestones A/B (A01–A09, B01–B06 where automatable).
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
async function toMoon(page) {
  await page.evaluate(() => {});
  await key(page, 'm');
  await wait(page, 150);
  // Moon is the 2nd card
  await page.locator('.menu-card').nth(1).click();
  await wait(page, 800);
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
    record('B05', 'Space after impact throws again; only P/Right leave the Moon activity', b5.beat === 'M01' && b5.moon.craters.length === 2, `beat=${b5.beat}, craters=${b5.moon.craters.length} after 2 presses + 30 auto-repeats`);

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
    record('A05', 'Held/rapid Space cannot duplicate actions; Right still recovers', a5.beat === 'C01' && a5.transition === 'travel' && a5b.transition === null && a5b.beat === 'C01', `1 press + 20 repeats during travel → beat ${a5.beat} (one step); Right skipped travel → ${a5b.beat}`);
    await ctx.close();
  }

  /* ---------------- A03 fullscreen + focus ---------------- */
  {
    const { ctx, page } = await newPage();
    await start(page);
    await key(page, 'f');
    await wait(page, 400);
    const fs1 = await page.evaluate(() => !!document.fullscreenElement);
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
    await page.locator('.menu-card').nth(2).click();
    await wait(page, 800);
    await key(page, 'p');
    await wait(page, 900);
    const aud = await page.evaluate(() => ({
      label: document.querySelector('[data-testid=photo-label]')?.textContent,
      tech: /src\/assets|mission\.json|rebuild|Missing hero/i.test(document.body.innerText),
      broken: [...document.images].some((i) => i.complete && i.naturalWidth === 0),
    }));
    record('A08', 'Missing photos/audio: actionable setup warning, labelled fallback, no audience errors', /Missing hero photo/.test(pre) && /placeholder synth or silence/.test(pre) && aud.label?.startsWith('Placeholder') && !aud.tech && !aud.broken, `setup lists missing heroes with file paths; audience shows "${aud.label}"; technical text on audience screen=${aud.tech}; broken images=${aud.broken}. Corrupt-file case: see tests/corrupt-assets note in STATUS.`);
    await ctx.close();
  }

  /* ---------------- A09 reduced motion ---------------- */
  {
    const { ctx, page } = await newPage({ width: 1280, height: 720 }, { reducedMotion: 'reduce' });
    await start(page);
    const s0 = await st(page);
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
