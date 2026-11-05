import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';

const ROOT = process.argv[2];
const PDF_OUT = process.argv[3];
const SHOT_DIR = process.argv[4];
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
await pg.goto('http://localhost:4400/index.html', { waitUntil: 'networkidle' });
await pg.evaluate(() => document.fonts.ready);
await pg.waitForTimeout(1500);

// Overflow check: does any slide's content exceed its box?
const problems = await pg.evaluate(() => {
  const out = [];
  document.querySelectorAll('.slide').forEach((s, i) => {
    if (s.scrollHeight > s.clientHeight + 1) out.push(`slide ${i + 1}: vertical overflow ${s.scrollHeight - s.clientHeight}px`);
    if (s.scrollWidth > s.clientWidth + 1) out.push(`slide ${i + 1}: horizontal overflow ${s.scrollWidth - s.clientWidth}px`);
  });
  return out;
});
console.log(problems.length ? problems.join('\n') : 'LAYOUT OK: no slide overflows');

const n = await pg.evaluate(() => document.querySelectorAll('.slide').length);
console.log('slides:', n);

// Per-slide screenshots
for (let i = 0; i < n; i++) {
  const el = (await pg.$$('.slide'))[i];
  await el.screenshot({ path: path.join(SHOT_DIR, 'slide-' + String(i + 1).padStart(2, '0') + '.png') });
}
console.log('screenshots written');

await pg.pdf({
  path: PDF_OUT,
  width: '1440px',
  height: '810px',
  printBackground: true,
  margin: { top: '0', right: '0', bottom: '0', left: '0' },
  pageRanges: '1-' + n,
});
console.log('pdf written');

await b.close();
server.close();
