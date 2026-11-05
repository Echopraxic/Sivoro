// Renders the deck HTML to PDF (and per-slide PNGs) for one theme.
//
//   node deck-src/render.mjs <deck-dir> <out.pdf> <theme: dark|light> [screenshot-dir]
//
// Run it twice to produce both files the site serves:
//   node deck-src/render.mjs deck-src public/documents/sivoro-pitch-deck.pdf dark
//   node deck-src/render.mjs deck-src public/documents/sivoro-pitch-deck-light.pdf light
//
// Needs playwright (npm i -D playwright && npx playwright install chromium).
// Optional: axe-core, for a contrast audit of the slides (npm i -D axe-core).
import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const [ROOT, PDF_OUT, THEME = 'dark', SHOT_DIR] = process.argv.slice(2);
if (!ROOT || !PDF_OUT || !['dark', 'light'].includes(THEME)) {
  console.error('usage: node render.mjs <deck-dir> <out.pdf> <dark|light> [screenshot-dir]');
  process.exit(2);
}

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!path.extname(f)) f = path.join(f, 'index.html');
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); return res.end('nf'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(d);
  });
});
await new Promise((r) => server.listen(4400, r));

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1440, height: 810 } });
await pg.goto('http://localhost:4400/index.html?theme=' + THEME, { waitUntil: 'networkidle' });
await pg.evaluate(() => document.fonts.ready);
await pg.waitForTimeout(1500);

const applied = await pg.evaluate(() => document.documentElement.getAttribute('data-theme'));
if (applied !== THEME) { console.error('theme not applied: got ' + applied); process.exit(1); }

// 1. Layout: content past a slide edge is silently cropped in the PDF.
const overflow = await pg.evaluate(() => {
  const out = [];
  document.querySelectorAll('.slide').forEach((s, i) => {
    if (s.scrollHeight > s.clientHeight + 1) out.push('slide ' + (i + 1) + ': vertical overflow ' + (s.scrollHeight - s.clientHeight) + 'px');
    if (s.scrollWidth > s.clientWidth + 1) out.push('slide ' + (i + 1) + ': horizontal overflow ' + (s.scrollWidth - s.clientWidth) + 'px');
  });
  return out;
});
// 1b. Content must stay inside the slide's padding box. Running into the bottom margin
//     collides with the slide number and wordmark even though nothing leaves the slide.
const margin = await pg.evaluate(() => {
  const out = [];
  const furniture = (el) => { if (el.closest('.slide-no, .wordmark, .stamp, .deck-toggle')) return true; const sv = el.closest('svg'); return !!(sv && sv.style.position === 'absolute'); };
  document.querySelectorAll('.slide').forEach((slide, i) => {
    const box = slide.getBoundingClientRect();
    const limit = box.bottom - 66;          // padding-bottom is 72px; allow 6px of slack
    let worst = 0;
    let culprit = '';
    slide.querySelectorAll('*').forEach((el) => {
      if (furniture(el)) return;
      const r = el.getBoundingClientRect();
      if (r.height === 0 || r.width === 0) return;
      const over = r.bottom - limit;
      if (over > worst) { worst = over; culprit = el.tagName.toLowerCase() + '.' + String(el.getAttribute('class') || '').split(' ')[0]; }
    });
    if (worst > 0) out.push('slide ' + (i + 1) + ': content runs ' + Math.round(worst) + 'px into the footer margin (' + culprit + ')');
  });
  return out;
});
overflow.push(...margin);
console.log('[' + THEME + '] ' + (overflow.length ? overflow.join('\n') : 'LAYOUT OK: no slide overflows'));

// 2. Contrast audit (skipped if axe-core is not installed).
try {
  const require = createRequire(import.meta.url);
  const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  await pg.addScriptTag({ content: axeSrc });
  const res = await pg.evaluate(() => axe.run(document, { runOnly: ['wcag2aa'], rules: { 'color-contrast': { enabled: true } } }));
  const bad = res.violations.filter((v) => v.id === 'color-contrast');
  if (bad.length) {
    for (const v of bad) {
      for (const n of v.nodes.slice(0, 6)) {
        const d = n.any[0] && n.any[0].data ? n.any[0].data : {};
        console.log('[' + THEME + '] CONTRAST ' + n.target.join(' ').slice(0, 50) + ' fg=' + d.fgColor + ' bg=' + d.bgColor + ' ' + d.contrastRatio);
      }
    }
  } else {
    console.log('[' + THEME + '] CONTRAST OK: WCAG AA text contrast passes on every slide');
  }
} catch (e) {
  console.log('[' + THEME + '] (axe-core not installed; contrast audit skipped)');
}

const n = await pg.evaluate(() => document.querySelectorAll('.slide').length);
await pg.addStyleTag({ content: '.deck-toggle{display:none !important}' });   // the viewer button is not slide content
if (SHOT_DIR) {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  for (let i = 0; i < n; i++) {
    const el = (await pg.$$('.slide'))[i];
    await el.screenshot({ path: path.join(SHOT_DIR, THEME + '-slide-' + String(i + 1).padStart(2, '0') + '.png') });
  }
}

await pg.pdf({
  path: PDF_OUT,
  width: '1440px',
  height: '810px',
  printBackground: true,
  margin: { top: '0', right: '0', bottom: '0', left: '0' },
  pageRanges: '1-' + n,
});
console.log('[' + THEME + '] wrote ' + PDF_OUT + ' (' + n + ' slides)');

await b.close();
server.close();
if (overflow.length) process.exit(1);
