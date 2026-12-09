// Renders docs/presenter-script.html to docs/presenter-script.pdf (US Letter) with the bundled Playwright Chromium.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const src = resolve('docs/presenter-script.html');
const out = resolve('docs/presenter-script.pdf');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(src).href);
await page.pdf({ path: out, format: 'Letter', printBackground: true, preferCSSPageSize: true });
await browser.close();
console.log(`presenter script written to ${out}`);
