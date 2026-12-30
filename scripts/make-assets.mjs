#!/usr/bin/env node
/* ==========================================================================
   Build the derived poster assets from the generated poster pages:
     assets/downloads/awadh-counter-poster-a4-en.pdf
     assets/downloads/awadh-counter-poster-a4-hi.pdf
     assets/img/poster-preview-en.webp
     assets/img/poster-preview-hi.webp

   Usage:  NODE_PATH=/tmp/tools/node_modules node scripts/make-assets.mjs
           (or `npm install` once, then `node scripts/make-assets.mjs`)

   Requires Playwright + Chromium (PDF / screenshots) and Python Pillow
   (calls scripts/encode_previews.py to resize and encode WebP previews).
   ========================================================================== */
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, existsSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4173;
const BASE = `http://127.0.0.1:${PORT}`;
const TMP = '/tmp/awadh-poster-shots';
const LANGS = [
  { code: 'en', path: '/poster/' },
  { code: 'hi', path: '/hi/poster/' }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`${BASE}/poster/`);
      if (res.ok) return;
    } catch (_) { /* not up yet */ }
    await sleep(150);
  }
  throw new Error(`Local server did not start on ${BASE}`);
}

async function main() {
  mkdirSync(join(ROOT, 'assets/downloads'), { recursive: true });
  mkdirSync(join(ROOT, 'assets/img'), { recursive: true });
  mkdirSync(TMP, { recursive: true });

  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {
    cwd: ROOT,
    stdio: 'ignore'
  });
  const stop = () => { try { server.kill('SIGTERM'); } catch (_) {} };
  process.on('exit', stop);

  let browser;
  try {
    await waitForServer();
    browser = await chromium.launch();

    for (const { code, path } of LANGS) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 2 });
      await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);

      /* --- preview screenshot of the poster itself (screen media) --- */
      const shot = join(TMP, `poster-${code}.png`);
      await page.locator('#poster-sheet').screenshot({ path: shot });
      console.log(`  shot  ${shot}`);

      /* --- 1-page A4 PDF (print media, CSS @page size A4, margin 0) --- */
      await page.emulateMedia({ media: 'print' });
      await page.waitForTimeout(120);
      const pdf = join(ROOT, 'assets/downloads', `awadh-counter-poster-a4-${code}.pdf`);
      await page.pdf({
        path: pdf,
        printBackground: true,
        preferCSSPageSize: true,
        margin: { top: '0', right: '0', bottom: '0', left: '0' }
      });
      console.log(`  pdf   ${pdf} (${(statSync(pdf).size / 1024).toFixed(0)} kB)`);
      await page.close();
    }

    /* --- QA-only print proofs of the order transcript (not shipped) --- */
    for (const { code, path } of [{ code: 'en', path: '/order/' }, { code: 'hi', path: '/hi/order/' }]) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.emulateMedia({ media: 'print' });
      await page.waitForTimeout(150);
      const pdf = join(TMP, `order-print-${code}.pdf`);
      await page.pdf({ path: pdf, format: 'A4', printBackground: true, preferCSSPageSize: true });
      console.log(`  proof ${pdf} (${(statSync(pdf).size / 1024).toFixed(0)} kB)`);
      await page.close();
    }
  } finally {
    if (browser) await browser.close();
    stop();
  }

  /* --- resize / encode previews to WebP via Pillow --- */
  const py = spawnSync('python3', [join(ROOT, 'scripts/encode_previews.py'), TMP], { stdio: 'inherit' });
  if (py.status !== 0) throw new Error('encode_previews.py failed');
  if (!existsSync(join(ROOT, 'assets/img/poster-preview-en.webp'))) throw new Error('preview missing');
  console.log('Done.');
}

main().catch((err) => { console.error(err); process.exit(1); });
