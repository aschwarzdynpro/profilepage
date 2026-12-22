// Screenshots (Desktop 1400px, Mobil 390px) plus zwei Zusicherungen:
// 1. Kein Request an einen Drittanbieter-Host (DSGVO, selbst gehostete Fonts).
// 2. Manrope und IBM Plex Sans sind tatsaechlich geladen, nicht nur deklariert.
// Serviert ueber HTTP, weil Chromium @font-face ueber file:// blockiert.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { serve } from './server.mjs';

const PORT = 8123;
const server = await serve(PORT);

mkdirSync('shots', { recursive: true });
const browser = await chromium.launch();
const foreign = new Set();
let failed = false;

const PAGES = [['start', '/'], ['health-check', '/health-check/'], ['konsole', '/solution-admin-console.html'], ['studio', '/translation-studio.html'], ['boards', '/schedule-board-manager.html'], ['trail', '/service-trail.html'], ['blog', '/blog/'], ['blog-1', '/blog/admin-console-1-working-solutions/'], ['blog-2', '/blog/admin-console-2-vor-dem-import/'], ['blog-3', '/blog/admin-console-3-betrieb/'], ['blog-4', '/blog/admin-console-4-datentransfer/'], ['blog-5', '/blog/admin-console-5-release-planning/'], ['blog-ai', '/blog/automatisierungsarchitektur/'], ['blog-lu', '/blog/schnell-nach-test/'], ['blog-ts', '/blog/translation-studio/'], ['blog-ts-designer', '/blog/translation-studio-designer/'], ['blog-sb-1', '/blog/schedule-board-1-kopie-und-filter/'], ['blog-sb-2', '/blog/schedule-board-2-vorschau-und-transfer/'], ['blog-st', '/blog/service-trail/'], ['impressum', '/impressum.html'], ['datenschutz', '/datenschutz.html'], ['en-start', '/en/'], ['en-health-check', '/en/health-check/'], ['en-konsole', '/en/solution-admin-console.html'], ['en-studio', '/en/translation-studio.html'], ['en-boards', '/en/schedule-board-manager.html'], ['en-trail', '/en/service-trail.html'], ['en-blog', '/en/blog/'], ['en-blog-1', '/en/blog/admin-console-1-working-solutions/'], ['en-blog-2', '/en/blog/admin-console-2-vor-dem-import/'], ['en-blog-3', '/en/blog/admin-console-3-betrieb/'], ['en-blog-4', '/en/blog/admin-console-4-datentransfer/'], ['en-blog-5', '/en/blog/admin-console-5-release-planning/'], ['en-blog-ai', '/en/blog/automatisierungsarchitektur/'], ['en-blog-lu', '/en/blog/schnell-nach-test/'], ['en-blog-ts', '/en/blog/translation-studio/'], ['en-blog-ts-designer', '/en/blog/translation-studio-designer/'], ['en-blog-sb-1', '/en/blog/schedule-board-1-kopie-und-filter/'], ['en-blog-sb-2', '/en/blog/schedule-board-2-vorschau-und-transfer/'], ['en-blog-st', '/en/blog/service-trail/'], ['en-impressum', '/en/impressum.html'], ['en-datenschutz', '/en/datenschutz.html']];
const VIEWPORTS = [['desktop', 1400, 900], ['mobile', 390, 844]];
const written = [];

for (const [slug, path] of PAGES) {
  for (const [view, width, height] of VIEWPORTS) {
    const page = await browser.newPage({ viewport: { width, height } });
    page.on('request', r => {
      const host = new URL(r.url()).host;
      if (host && host !== `localhost:${PORT}`) foreign.add(host);
    });
    const res = await page.goto(`http://localhost:${PORT}${path}`, { waitUntil: 'networkidle' });
    if (res.status() !== 200) { console.error(`FEHLER ${path}: HTTP ${res.status()}`); failed = true; }
    await page.evaluate(() => document.fonts.ready);

    const missing = await page.evaluate(() =>
      ['Manrope', 'IBM Plex Sans'].filter(f => !document.fonts.check(`700 17px "${f}"`)));
    if (missing.length) { console.error(`FEHLER ${slug}/${view}: Schrift nicht geladen: ${missing.join(', ')}`); failed = true; }

    // Lazy geladene Bilder anstossen, damit sie auf dem Screenshot stehen
    // und ein kaputter Pfad oder Content-Type hier auffaellt.
    await page.evaluate(async () => {
      document.querySelectorAll('img[loading="lazy"]').forEach(i => i.loading = 'eager');
      await Promise.all([...document.images].map(i => i.complete ? null : i.decode().catch(() => null)));
    });
    await page.waitForTimeout(400);
    const broken = await page.evaluate(() =>
      [...document.images].filter(i => !i.complete || i.naturalWidth === 0).map(i => i.getAttribute('src')));
    if (broken.length) { console.error(`FEHLER ${slug}/${view}: Bild laedt nicht: ${broken.join(', ')}`); failed = true; }

    // Platzhalter-Links duerfen nicht live gehen. Die .invalid-Domain ist
    // reserviert und loest nie auf, ein vergessener Platzhalter faellt hier auf.
    const placeholders = await page.evaluate(() =>
      [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => h.includes('.invalid')));
    if (placeholders.length) { console.error(`FEHLER ${slug}/${view}: Platzhalter-Link: ${[...new Set(placeholders)].join(', ')}`); failed = true; }

    const file = `shots/${slug}-${view}.png`;
    await page.screenshot({ path: file, fullPage: true });
    written.push(file);
    await page.close();
  }
}

await browser.close();
server.close();

if (foreign.size) { console.error(`FEHLER: Request an Drittanbieter: ${[...foreign].join(', ')}`); failed = true; }
if (failed) process.exit(1);
console.log(`${written.length} Screenshots  ·  keine Fremd-Requests, Schriften geladen`);
console.log(written.join('\n'));
