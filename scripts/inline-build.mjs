// Post-build: inline the JS and CSS bundles into dist/index.html so the release is ONE
// self-contained file that runs from file:// (no module fetches, no remote anything).
import { readFileSync, writeFileSync, readdirSync, rmSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
let html = readFileSync(join(dist, 'index.html'), 'utf8');

const scriptRe = /<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>/g;
const cssRe = /<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/g;

const jsFiles = [...html.matchAll(scriptRe)].map((m) => m[1]);
const cssFiles = [...html.matchAll(cssRe)].map((m) => m[1]);
if (jsFiles.length !== 1) throw new Error(`Expected exactly one JS bundle, found ${jsFiles.length}`);

html = html.replace(cssRe, (_, f) => `<style>\n${readFileSync(join(dist, f), 'utf8')}\n</style>`); // function replacer: no $-pattern expansion
html = html.replace(scriptRe, '');
const js = readFileSync(join(dist, jsFiles[0]), 'utf8').replace(/<\/script/gi, '<\\/script');
// Module scripts are deferred; place at end of body so #root exists.
// Use a function replacer so '$&' / "$'" sequences inside the bundle are not expanded.
html = html.replace('</body>', () => `<script type="module">\n${js}\n</script>\n</body>`);

// Guard: no absolute/remote URLs or leftover asset references.
const leftovers = html.match(/(src|href)="(\.\/assets|\/assets|https?:)[^"]*"/g);
if (leftovers) throw new Error('Un-inlined references remain: ' + leftovers.join(', '));

writeFileSync(join(dist, 'index.html'), html);
if (existsSync(join(dist, 'assets'))) rmSync(join(dist, 'assets'), { recursive: true });
const size = statSync(join(dist, 'index.html')).size;
console.log(`inline-build: dist/index.html ${(size / 1024).toFixed(0)} KB, files: ${readdirSync(dist).join(', ')}`);
