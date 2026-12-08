// Captures review evidence from the built file: Moon slice screenshots, a short screen
// recording of the full Moon sequence, and the printable cue sheet as PDF.
//   node scripts/capture-review.mjs   (after npm run build)
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = resolve('docs/review');
const VID = resolve('test-output/video');
mkdirSync(OUT, { recursive: true });
rmSync(VID, { recursive: true, force: true });
const URL = 'file://' + resolve('dist/index.html');
const browser = await chromium.launch();
const wait = (p, ms) => p.waitForTimeout(ms);

// Screenshots at 1920×1080 (ready, small impact, small crater, large impact, comparison).
{
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, offline: true });
  const p = await ctx.newPage();
  await p.goto(URL);
  await p.click('[data-testid=start]');
  await wait(p, 400);
  const shot = (n) => p.screenshot({ path: join(OUT, n.replace('.png', '.jpg')), type: 'jpeg', quality: 88 });
  await shot('01-welcome.png');
  const lift = async (ms) => { await p.keyboard.press('Space'); await wait(p, ms); };
  await lift(1200);
  await shot('01a-robot-name.png');
  await p.keyboard.press('2');
  await wait(p, 900);
  await shot('01b-robot-named.png');
  await lift(2400);
  await shot('01c-mission-five.png');
  await lift(900); await lift(900); await lift(1000);
  await shot('01d-banana.png');
  await lift(400);
  await shot('01a-countdown-one.png');
  await wait(p, 600);
  await p.keyboard.press('Space');
  await wait(p, 1300);
  await shot('01b-lift-off.png');
  await wait(p, 2300);
  await shot('02-telescope-search.png');
  await p.keyboard.press('Space');
  await wait(p, 1200);
  await shot('03-telescope-found.png');
  await p.keyboard.press('Space');
  await wait(p, 1100);
  await shot('04-telescope-zoom.png');
  await wait(p, 1800);
  await p.keyboard.press('Space'); // crater callouts
  await wait(p, 1200);
  await p.keyboard.press('Space');
  await wait(p, 1600);
  await shot('04-moon-what-do-you-notice.png');
  await p.keyboard.press('Space');
  await wait(p, 1600);
  await shot('04a-moon-tycho.png');
  for (let i = 0; i < 3; i++) {
    await p.keyboard.press('Space');
    await wait(p, 1600);
  }
  await shot('04b-moon-what-made-these.png');
  await p.keyboard.press('Space');
  await wait(p, 1200);
  await p.keyboard.press('1');
  await wait(p, 600);
  await shot('05-moon-ready-small.png');
  await p.keyboard.press('Space');
  await wait(p, 830);
  await shot('06-moon-small-impact.png');
  await wait(p, 900);
  await shot('07-moon-small-crater.png');
  await p.keyboard.press('5');
  await wait(p, 500);
  await shot('08-moon-ready-giant.png');
  await p.keyboard.press('Space');
  await wait(p, 900);
  await shot('09-moon-giant-impact.png');
  await wait(p, 1200);
  await shot('10-moon-tiny-vs-giant.png');
  for (const k of ['2', '4', '3', '1', '5', '2', '4', '3', '1', '2']) {
    await p.keyboard.press(k);
    await p.keyboard.press('Space');
    await wait(p, 1600);
  }
  await wait(p, 500);
  await shot('11-moon-mission-complete.png');
  await p.keyboard.press('p');
  await wait(p, 1000);
  await shot('12-moon-photo.png');
  await p.keyboard.press('Space'); // fly to the Sun: mission meter lights the Moon
  await wait(p, 1300);
  await shot('12a-travel-1-of-5.png');
  await ctx.close();
}

// Task C destinations at 1920×1080.
{
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, offline: true });
  const p = await ctx.newPage();
  await p.goto(URL);
  await p.click('[data-testid=start]');
  await wait(p, 400);
  const shot = (n) => p.screenshot({ path: join(OUT, n), type: 'jpeg', quality: 88 });
  const go = async (i) => {
    await p.keyboard.press('m');
    await wait(p, 200);
    await p.locator('.menu-card').nth(i).click();
    await wait(p, 4800);
  };
  const space = async (ms) => {
    await p.keyboard.press('Space');
    await wait(p, ms);
  };
  await go(2);
  await shot('12a-sun-too-bright.jpg');
  await space(800);
  await shot('12b-sun-filter-sliding.jpg');
  await wait(p, 1200);
  await shot('12c-sun-filtered.jpg');
  for (let i = 0; i < 5; i++) await space(800);
  await shot('12d-sun-five-sunspots.jpg');
  await space(1800);
  await shot('12d2-sun-what-are-sunspots.jpg');
  await space(1500);
  await shot('12e-sun-earth-to-scale.jpg');
  await space(2200); // sun photo
  await space(2900); // one trip around the Sun
  await shot('12f-year-start.jpg');
  for (let i = 0; i < 4; i++) await space(1700);
  await shot('12g-year-birthday.jpg');
  await p.keyboard.press('5');
  await wait(p, 5600);
  await shot('12h-year-five-trips.jpg');
  await go(3);
  await shot('13-comet-nucleus.jpg');
  await space(1800);
  await space(1500);
  await shot('13a-comet-why-green.jpg');
  await space(2200);
  await shot('14-comet-tails.jpg');
  await space(1500); // where does a comet go?
  await shot('14o-comet-loop.jpg');
  await space(5000);
  await shot('14o2-comet-near-sun.jpg');
  await space(2000);
  await shot('14o3-comet-trip-lengths.jpg');
  await space(3000); // tail game
  await shot('14a-tail-game.jpg');
  await p.keyboard.press('3');
  await wait(p, 2200);
  await shot('14b-tail-game-answer.jpg');
  await go(4);
  await shot('17n-nebula-word.jpg');
  await space(1600);
  await space(2000);
  await shot('17n2-nebula-giant.jpg');
  await space(2500);
  await space(2000);
  await shot('17n3-nebula-two-kinds.jpg');
  await space(2000); // how is a star born?
  await shot('15-star-birth-cloud.jpg');
  await space(1300);
  await shot('16-star-birth-gravity.jpg');
  await space(1300);
  await shot('16-cloud-clump.jpg');
  await space(2200);
  await shot('17-cloud-new-star.jpg');
  await space(1500); // Rosette callouts
  await space(1500);
  await space(1200);
  await shot('17-rosette-blow.jpg');
  await wait(p, 1800);
  await space(1500);
  await space(1500);
  await shot('17-rosette-labels.jpg');
  await space(1500); // naming game
  await shot('17a-names-photo.jpg');
  await space(800);
  await shot('17b-names-choices.jpg');
  await p.keyboard.press('2');
  await wait(p, 2200);
  await shot('17c-names-horsehead.jpg');
  await space(900);
  await space(800);
  await space(2200);
  await shot('17d-names-jellyfish.jpg');
  await go(5);
  await shot('18-galaxy-one-star.jpg');
  await space(1200);
  await shot('19-galaxy-ten.jpg');
  await space(1200);
  await space(1200);
  await shot('20-galaxy-thousand.jpg');
  await space(2600);
  await shot('21-galaxy-cloud.jpg');
  await space(800);
  await shot('21a-galaxy-stir.jpg');
  await wait(p, 1300);
  await space(2100);
  await space(2600);
  await shot('21b-galaxy-spiral.jpg');
  await space(3600);
  await shot('21b2-galaxy-arms-ribbon-toy.jpg');
  await space(2300);
  await shot('21b3-galaxy-our-sun.jpg');
  await space(2500); // galaxy = our town
  await shot('21t-town-house.jpg');
  await space(2300);
  await space(2800);
  await shot('21t2-town-galaxy.jpg');
  await space(3300);
  await shot('21t3-town-far-glow.jpg');
  for (let i = 0; i < 6; i++) await space(1600);
  await shot('21c-andromeda-labels.jpg');
  await go(6);
  await space(3200);
  await shot('22a-mount-no-motor.jpg');
  await space(3200);
  await shot('22b-mount-motor-on.jpg');
  await space(2800); // tap-the-sky game
  await shot('22d-pick-a-dark-spot.jpg');
  await p.mouse.click(1920 * 0.3, 1080 * 0.35);
  await wait(p, 2600);
  await shot('22e-one-picture.jpg');
  await space(2700);
  await space(2600);
  await shot('22f-pretend-sleep.jpg');
  await wait(p, 3000);
  await shot('22g-good-morning.jpg');
  await space(2400);
  await shot('22h-all-pictures.jpg');
  await go(7);
  for (let i = 0; i < 5; i++) await space(1000);
  await shot('23a-finale-fuelled.jpg');
  for (let i = 0; i < 3; i++) await space(850);
  await shot('23b-finale-countdown.jpg');
  await space(850);
  await space(850);
  await space(4500);
  await shot('23c-finale-landing.jpg');
  await wait(p, 4000);
  await shot('23d-welcome-home.jpg');
  await space(1500);
  await shot('24-collage.jpg');
  await space(2500);
  await shot('25-certificate.jpg');
  await space(2200);
  await shot('25a-certificate-stamped.jpg');
  await ctx.close();
}

// Screen recording of the Moon sequence at 1280×720.
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, offline: true, recordVideo: { dir: VID, size: { width: 1280, height: 720 } } });
  const p = await ctx.newPage();
  await p.goto(URL);
  await p.click('[data-testid=start]');
  await p.keyboard.press('m');
  await wait(p, 200);
  await p.locator('.menu-card').nth(1).click();
  await wait(p, 1200);
  await p.keyboard.press('ArrowRight'); // past the crater callouts to the rock game
  await wait(p, 1200);
  await p.keyboard.press('1');
  await wait(p, 1500);
  await p.keyboard.press('Space');
  await wait(p, 2200);
  await p.keyboard.press('5');
  await wait(p, 1500);
  await p.keyboard.press('Space');
  await wait(p, 2200);
  for (const k of ['3', '2', '4']) {
    await p.keyboard.press(k);
    await wait(p, 900);
    await p.keyboard.press('Space');
    await wait(p, 1900);
  }
  await wait(p, 600);
  await p.keyboard.press('p');
  await wait(p, 2500);
  await ctx.close();
  const f = readdirSync(VID).find((x) => x.endsWith('.webm'));
  renameSync(join(VID, f), join(OUT, 'moon-sequence.webm'));
  try {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(OUT, 'moon-sequence.webm'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-movflags', '+faststart', join(OUT, 'moon-sequence.mp4')]);
    rmSync(join(OUT, 'moon-sequence.webm'));
  } catch {
    console.log('ffmpeg unavailable — kept .webm');
  }
}

// Cue sheet PDF from the app's print stylesheet.
{
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  await p.goto(URL);
  await wait(p, 500);
  await p.emulateMedia({ media: 'print' });
  await p.pdf({ path: join(OUT, '..', 'presenter-cue-sheet.pdf'), format: 'A4', printBackground: true });
  await ctx.close();
}
await browser.close();
console.log('review evidence written to docs/review and docs/presenter-cue-sheet.pdf');
