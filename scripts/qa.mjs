#!/usr/bin/env node
/* ==========================================================================
   Automated QA — Awadh Hospital Pharmacy public record
   --------------------------------------------------------------------------
   Local:       NODE_PATH=/tmp/tools/node_modules node scripts/qa.mjs
   Production:  NODE_PATH=/tmp/tools/node_modules node scripts/qa.mjs \
                  --url https://subham460.github.io/design9

   Covers: overflow at 10 widths on every page, console/page/request errors,
   single h1, header child overlap, content/count assertions, above-the-fold
   licence details at 1440x900 and 390x844, root redirect, mobile menu,
   stock/price search + status filters + empty state + reset, hash-preserving
   language switch, print buttons, reduced motion, no-JS readability,
   internal link/anchor/asset integrity, fonts, no third-party requests,
   and axe-core WCAG 2 A/AA + best-practice at 1440 and 390.
   ========================================================================== */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import en from '../src/i18n/en.mjs';
import hi from '../src/i18n/hi.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const axePath = require.resolve('axe-core/axe.min.js');
const data = require('../assets/js/data.js');

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const RAW_URL = argv.includes('--url') ? argv[argv.indexOf('--url') + 1] : null;
const LIVE = Boolean(RAW_URL);
const BASE = (RAW_URL || 'http://127.0.0.1:4173').replace(/\/+$/, '');
const ORIGIN = new URL(BASE).origin;
const EXPECTED_QR = data.site.canonicalRecordUrl;
const D = { en, hi };

const WIDTHS = [1440, 1280, 1024, 961, 820, 768, 600, 390, 360, 320];
const PAGES = [
  { path: 'pharmacy/', key: 'record-en', lang: 'en-IN', kind: 'record', dict: en },
  { path: 'hi/pharmacy/', key: 'record-hi', lang: 'hi', kind: 'record', dict: hi },
  { path: 'poster/', key: 'poster-en', lang: 'en-IN', kind: 'poster', dict: en },
  { path: 'hi/poster/', key: 'poster-hi', lang: 'hi', kind: 'poster', dict: hi },
  { path: 'order/', key: 'order-en', lang: 'en-IN', kind: 'order', dict: en },
  { path: 'hi/order/', key: 'order-hi', lang: 'hi', kind: 'order', dict: hi }
];
const URL_FOR = (path) => `${BASE}/${path}`;

/* ------------------------------------------------------------- reporting */
let checks = 0;
const failures = [];
const warnings = [];
function check(cond, msg) {
  checks += 1;
  if (!cond) failures.push(msg);
  return Boolean(cond);
}
function eq(actual, expected, msg) {
  return check(actual === expected, `${msg} (expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)})`);
}
function warn(cond, msg) { if (!cond) warnings.push(msg); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function probe(url) {
  return new Promise((resolveProbe) => {
    const mod = url.startsWith('https:') ? https : http;
    const req = mod.get(url, (res) => {
      res.resume();
      resolveProbe(res.statusCode === 200);
    });
    req.on('error', () => resolveProbe(false));
    req.setTimeout(3000, () => { req.destroy(); resolveProbe(false); });
  });
}
async function waitForServer() {
  for (let i = 0; i < 80; i++) {
    if (await probe(`${BASE}/pharmacy/`)) return;
    await sleep(150);
  }
  throw new Error(`Server not reachable at ${BASE}`);
}

const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();

/* --------------------------------------------------------------- browser */
let server = null;
let browser = null;

async function newPage(viewport = { width: 1440, height: 900 }, opts = {}) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    reducedMotion: opts.reducedMotion || 'no-preference',
    javaScriptEnabled: opts.javaScriptEnabled !== false
  });
  const page = await context.newPage();
  return { context, page };
}

async function loadImages(page) {
  await page.evaluate(async () => {
    document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
    await Promise.all(Array.from(document.images).map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise((res) => {
        img.addEventListener('load', res, { once: true });
        img.addEventListener('error', res, { once: true });
        setTimeout(res, 2500);
      });
    }));
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
  });
}

async function gotoReady(page, url) {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.evaluate(() => (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()));
}

function attachDiagnostics(page, bucket) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') bucket.console.push(msg.text());
  });
  page.on('pageerror', (err) => bucket.pageerrors.push(String(err)));
  page.on('requestfailed', (req) => bucket.failed.push(`${req.method()} ${req.url()} :: ${req.failure() ? req.failure().errorText : 'failed'}`));
  page.on('response', (res) => {
    if (res.status() >= 400) bucket.http.push(`${res.status()} ${res.url()}`);
    try {
      if (new URL(res.url()).origin !== ORIGIN) bucket.thirdParty.push(res.url());
    } catch (_) { /* ignore */ }
  });
  page.on('request', (req) => {
    try {
      const u = new URL(req.url());
      if (u.protocol.startsWith('http') && u.origin !== ORIGIN) bucket.thirdParty.push(req.url());
    } catch (_) { /* ignore */ }
  });
}

/* ------------------------------------------------------ content assertions */
const REQUIRED = {
  'record-en': [
    en.identity.label, en.identity.nameLabel, en.identity.holder, en.identity.licences, en.identity.premises,
    'Demonstration record',
    en.pharmacists.title, en.pharmacists.regLabel, 'Dr. Ananya Tripathi', 'Rohan Srivastava',
    'UP/SPC/2014/04821', 'UP/SPC/2018/11276', 'Consent recorded 14 Aug 2026', 'Consent recorded 02 Sep 2026',
    en.stock.title, 'Last updated', 'Next refresh', 'Every Monday',
    'indicative — please call to confirm', 'In stock', 'Low stock', 'Out of stock',
    'Demonstration data — sample stock, not a real inventory',
    en.price.title, 'Manufacturer name', 'Brand name', 'Generic drug name',
    'PTR: Price to Retail (Hospital)', 'PTC: Price to Consumer',
    'PTR — Price to Retail (Hospital)', 'PTC — Price to Consumer',
    'The rate at which the hospital pharmacy purchases medicines from the manufacturer/marketer.',
    'The price fixed by the hospital pharmacy for sale to the patient.',
    'Fictional sample data — this list is not an offer.',
    en.posterSec.title, en.corrections.title, '+91 90000 00000', 'Demo placeholder',
    'The public record,', 'in the open.'
  ],
  'record-hi': [
    hi.identity.label, hi.identity.nameLabel, hi.identity.holder, hi.identity.licences, hi.identity.premises,
    'प्रदर्शन रिकॉर्ड',
    hi.pharmacists.title, hi.pharmacists.regLabel, 'Dr. Ananya Tripathi', 'Rohan Srivastava',
    'UP/SPC/2014/04821', 'UP/SPC/2018/11276', 'सहमति दर्ज: 14 अगस्त 2026', 'सहमति दर्ज: 2 सितंबर 2026',
    hi.stock.title, 'अंतिम बार अपडेट', 'अगला अपडेट', 'हर सोमवार',
    'सांकेतिक है — पुष्टि के लिए कृपया फोन करें', 'स्टॉक में उपलब्ध', 'सीमित स्टॉक', 'स्टॉक में नहीं',
    'प्रदर्शन डेटा — नमूना स्टॉक, वास्तविक इन्वेंटरी नहीं',
    hi.price.title, 'निर्माता का नाम', 'ब्रांड का नाम', 'जेनेरिक दवा का नाम',
    'PTR: खुदरा विक्रेता मूल्य (अस्पताल)', 'PTC: उपभोक्ता मूल्य',
    'PTR — खुदरा विक्रेता मूल्य (अस्पताल)', 'PTC — उपभोक्ता मूल्य',
    'वह दर जिस पर अस्पताल फार्मेसी निर्माता/विपणक से दवाइयाँ खरीदती है।',
    'वह मूल्य जो अस्पताल फार्मेसी रोगी को बिक्री के लिए तय करती है।',
    'काल्पनिक नमूना डेटा — यह सूची कोई विक्रय प्रस्ताव नहीं है।',
    hi.posterSec.title, hi.corrections.title, '+91 90000 00000', 'प्लेसहोल्डर',
    'सार्वजनिक रिकॉर्ड,', 'सबके सामने।'
  ]
};

async function verifyPage(page, spec) {
  // textContent, not innerText: CSS text-transform makes innerText return uppercase
  // labels, while the DOM text (what screen readers and search engines read) keeps
  // the authored label.
  const bodyText = norm(await page.locator('body').textContent());
  const info = await page.evaluate(() => {
    const de = document.documentElement;
    const visible = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    };
    const overlaps = [];
    for (const sel of ['.header-inner', '.topbar-inner']) {
      const row = document.querySelector(sel);
      if (!row) continue;
      const kids = Array.from(row.children).filter(visible);
      for (let i = 0; i < kids.length; i++) {
        for (let j = i + 1; j < kids.length; j++) {
          const a = kids[i].getBoundingClientRect();
          const b = kids[j].getBoundingClientRect();
          const hit = a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
          if (hit) overlaps.push(`${sel}: ${kids[i].className} × ${kids[j].className}`);
        }
      }
    }
    const brokenImgs = Array.from(document.images)
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.currentSrc || img.src);
    const fonts = Array.from(document.fonts).filter((f) => f.status === 'loaded').map((f) => f.family);
    return {
      lang: de.lang,
      title: document.title,
      scrollWidth: de.scrollWidth,
      clientWidth: de.clientWidth,
      h1: document.querySelectorAll('h1').length,
      overlaps,
      brokenImgs,
      fonts,
      main: document.querySelectorAll('main').length,
      canonical: (document.querySelector('link[rel="canonical"]') || {}).href || '',
      alternates: Array.from(document.querySelectorAll('link[rel="alternate"][hreflang]')).map((l) => [l.hreflang, l.href])
    };
  });
  return { bodyText, info };
}

/* ------------------------------------------------------- per-page, per-width */
async function widthSweep() {
  console.log(`\n[1/9] Width sweep — ${PAGES.length} pages × ${WIDTHS.length} widths …`);
  for (const width of WIDTHS) {
    const { context } = await newPage({ width, height: 900 });
    for (const spec of PAGES) {
      const page = await context.newPage();
      const diag = { console: [], pageerrors: [], failed: [], http: [], thirdParty: [] };
      attachDiagnostics(page, diag);
      const tag = `${spec.key} @${width}`;
      try {
        const resp = await page.goto(URL_FOR(spec.path), { waitUntil: 'load' });
        check(resp && resp.status() === 200, `${tag}: status 200 (got ${resp ? resp.status() : 'no response'})`);
        await page.waitForLoadState('networkidle').catch(() => {});
        await loadImages(page);
        const { bodyText, info } = await verifyPage(page, spec);

        check(info.scrollWidth <= info.clientWidth + 1, `${tag}: horizontal overflow (${info.scrollWidth} > ${info.clientWidth})`);
        eq(info.h1, 1, `${tag}: exactly one h1`);
        eq(info.lang, spec.lang, `${tag}: html lang`);
        eq(info.main, 1, `${tag}: one main landmark`);
        eq(info.overlaps.length, 0, `${tag}: header/topbar children do not overlap (${info.overlaps.join('; ')})`);
        eq(info.brokenImgs.length, 0, `${tag}: no broken images (${info.brokenImgs.join('; ')})`);
        eq(diag.console.length, 0, `${tag}: no console errors (${diag.console.join(' | ')})`);
        eq(diag.pageerrors.length, 0, `${tag}: no page errors (${diag.pageerrors.join(' | ')})`);
        eq(diag.failed.length, 0, `${tag}: no failed requests (${diag.failed.join(' | ')})`);
        eq(diag.http.length, 0, `${tag}: no HTTP >=400 responses (${diag.http.join(' | ')})`);
        eq(diag.thirdParty.length, 0, `${tag}: no third-party requests (${diag.thirdParty.join(' | ')})`);
        check(info.fonts.length > 0, `${tag}: web fonts loaded`);

        if (spec.kind === 'record') {
          eq(await page.locator('[data-filter-root="stock"] [data-row]:visible').count(), data.stock.items.length, `${tag}: ${data.stock.items.length} visible stock rows`);
          eq(await page.locator('[data-filter-root="price"] [data-row]:visible').count(), data.prices.items.length, `${tag}: ${data.prices.items.length} visible price rows`);
          eq(await page.locator('.pharm-card').count(), data.pharmacists.length, `${tag}: ${data.pharmacists.length} pharmacist cards`);
          for (const s of REQUIRED[spec.key]) {
            check(bodyText.includes(norm(s)), `${tag}: required text missing: ${JSON.stringify(s)}`);
          }
          for (const name of data.pharmacists.map((p) => p.name)) {
            check(bodyText.includes(name), `${tag}: pharmacist name ${name}`);
          }
          for (const lic of data.pharmacy.licences) {
            check(bodyText.includes(lic.number), `${tag}: licence number ${lic.number}`);
          }
          check(bodyText.includes(data.pharmacy.address.full), `${tag}: full licensed address`);
          // Every value has a real DOM label (not a ::before pseudo-element).
          const labels = await page.evaluate(() => {
            const collect = (rootSel, cellSel) => Array.from(document.querySelectorAll(`${rootSel} tbody tr`)).map((tr) =>
              Array.from(tr.querySelectorAll('td')).map((td) => {
                const label = td.querySelector('.cell-label');
                const before = getComputedStyle(td, '::before').content;
                return {
                  label: label ? label.textContent.trim() : '',
                  before,
                  inDom: Boolean(label)
                };
              })
            );
            return { stock: collect('.stock-table'), price: collect('.price-table') };
          });
          const stockCells = labels.stock.flat();
          const priceCells = labels.price.flat();
          eq(stockCells.length, data.stock.items.length * 3, `${tag}: stock card cells have DOM labels`);
          eq(priceCells.length, data.prices.items.length * 5, `${tag}: price card cells have 5 labels each`);
          check(stockCells.every((c) => c.inDom && c.label.length > 0 && c.before === 'none'), `${tag}: stock labels are DOM text, no ::before labels`);
          check(priceCells.every((c) => c.inDom && c.label.length > 0 && c.before === 'none'), `${tag}: price labels are DOM text, no ::before labels`);
          // Price formatting: INR + 2 decimals, exact strings from the data.
          if (spec.lang === 'en-IN') {
            for (const p of data.prices.items) {
              const s = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(p.ptr);
              check(bodyText.includes(s), `${tag}: formatted PTR ${s}`);
            }
          }
        }

        if (spec.kind === 'poster') {
          check(await page.locator('.poster').count() === 1, `${tag}: poster sheet present`);
          check(await page.locator('.poster .p-qr').count() === 1, `${tag}: poster QR present`);
          const urlText = norm(await page.locator('.poster .p-url-lines').innerText()).replace(/\s+/g, '');
          eq(urlText, EXPECTED_QR, `${tag}: poster URL text equals canonical URL`);
          for (const lic of data.pharmacy.licences) check(bodyText.includes(lic.number), `${tag}: poster licence ${lic.number}`);
          check(bodyText.includes(data.pharmacy.address.full), `${tag}: poster full address`);
          check(bodyText.includes(data.contact.phoneDisplay), `${tag}: poster phone`);
        }

        if (spec.kind === 'order') {
          check(await page.locator('#dpco-25').count() === 1, `${tag}: order paragraph anchor #dpco-25`);
          eq(await page.locator('[id^="direction-"]').count(), 4, `${tag}: four direction anchors`);
          check(await page.locator('#copy-forwarded').count() === 1, `${tag}: copy-forwarded anchor`);
          eq(await page.locator('#copy-forwarded > li').count(), 9, `${tag}: 9 copy-forwarded entries`);
          eq(await page.locator('.transcript').getAttribute('lang'), 'en', `${tag}: transcript stays English`);
          for (const phrase of [
            'Paragraph 25 of the Drug Price Control Order (DPCO), 2013 provides that:',
            'It shall be mandatory for every pharmacy (Retail) to set up a public website',
            'PTR: Price to Retail (Hospital)', 'PTC: Price to Consumer',
            'UPFSDA is issuing the above directions in the wider public interest',
            'All Chemist & Drugist Associations, U.P.',
            'Guard file.'
          ]) {
            check(bodyText.includes(norm(phrase)), `${tag}: transcript phrase missing: ${JSON.stringify(phrase)}`);
          }
        }
      } catch (err) {
        failures.push(`${tag}: exception ${err && err.message ? err.message : err}`);
      }
      await page.close();
    }
    await context.close();
    console.log(`  width ${width}px checked`);
  }
}

/* ------------------------------------------------------------- root redirect */
async function rootRedirect() {
  console.log('[2/9] Root redirect …');
  const { context, page } = await newPage();
  const resp = await page.goto(`${BASE}/`, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(250);
  eq(new URL(page.url()).pathname, new URL(URL_FOR('pharmacy/')).pathname, 'root redirect target pathname');
  check(resp && resp.status() === 200, `root redirect ends with status 200 (got ${resp ? resp.status() : 'none'})`);
  check(page.url().endsWith('/pharmacy/'), 'root redirect URL ends with /pharmacy/');
  eq(await page.locator('#licence-card').count(), 1, 'root redirect lands on the record');
  await context.close();
}

/* --------------------------------------------------------------- above fold */
async function aboveFold() {
  console.log('[3/9] Licence details above the fold …');
  for (const widthSpec of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    for (const spec of PAGES.filter((p) => p.kind === 'record')) {
      const { context, page } = await newPage(widthSpec);
      await gotoReady(page, URL_FOR(spec.path));
      const r = await page.evaluate(() => {
        const card = document.getElementById('licence-card');
        const rows = ['name', 'holder', 'licences', 'premises'].map((k) => card.querySelectorAll('.identity-row')[{ name: 0, holder: 1, licences: 2, premises: 3 }[k]].getBoundingClientRect());
        const foot = card.querySelector('.identity-foot').getBoundingClientRect();
        return { innerHeight: window.innerHeight, scrollY: window.scrollY, cardBottom: card.getBoundingClientRect().bottom, rowsBottom: Math.max(...rows.map((x) => x.bottom)), footBottom: foot.bottom };
      });
      const tag = `${spec.key} @${widthSpec.width}×${widthSpec.height}`;
      eq(r.scrollY, 0, `${tag}: page is at top`);
      check(r.rowsBottom <= r.innerHeight, `${tag}: all four licence rows end above the fold (${Math.round(r.rowsBottom)} vs ${r.innerHeight})`);
      check(r.footBottom <= r.innerHeight, `${tag}: identity card fully visible above the fold (${Math.round(r.footBottom)} vs ${r.innerHeight})`);
      await context.close();
    }
  }
}

/* --------------------------------------------------------------- interaction */
async function menuTests() {
  console.log('[4/9] Mobile menu …');
  for (const [spec, width, height] of [[PAGES[0], 390, 844], [PAGES[1], 390, 844], [PAGES[0], 1024, 768]]) {
    const { context, page } = await newPage({ width, height });
    await gotoReady(page, URL_FOR(spec.path));
    const tag = `${spec.key} menu @${width}`;
    const toggle = page.locator('[data-menu-toggle]');
    const menu = page.locator('#mobile-menu');
    check(await toggle.isVisible(), `${tag}: toggle visible`);
    eq(await toggle.getAttribute('aria-expanded'), 'false', `${tag}: starts collapsed`);
    check(await menu.isHidden(), `${tag}: menu starts hidden`);
    await toggle.click();
    eq(await toggle.getAttribute('aria-expanded'), 'true', `${tag}: opens (aria-expanded)`);
    check(await menu.isVisible(), `${tag}: menu visible when open`);
    eq(await toggle.getAttribute('aria-label'), spec.dict.common.closeMenu, `${tag}: toggle label switches to Close`);
    await page.keyboard.press('Escape');
    eq(await toggle.getAttribute('aria-expanded'), 'false', `${tag}: Escape closes (aria-expanded)`);
    check(await menu.isHidden(), `${tag}: Escape hides menu`);
    check(await page.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-menu-toggle')), `${tag}: focus returns to toggle after Escape`);
    await toggle.click();
    await menu.locator('a[data-menu-link]').first().click();
    await page.waitForTimeout(120);
    eq(await toggle.getAttribute('aria-expanded'), 'false', `${tag}: link click closes (aria-expanded)`);
    check(await menu.isHidden(), `${tag}: link click hides menu`);
    // Outside click closes.
    await toggle.click();
    await page.mouse.click(width - 8, height - 8);
    await page.waitForTimeout(120);
    check(await menu.isHidden(), `${tag}: outside click closes menu`);
    await context.close();
  }
}

async function filterTests() {
  console.log('[5/9] Stock and price search, filters, empty states, reset …');
  for (const spec of PAGES.filter((p) => p.kind === 'record')) {
    const { context, page } = await newPage({ width: 390, height: 844 });
    await gotoReady(page, URL_FOR(spec.path));
    const tag = spec.key;
    const stock = page.locator('[data-filter-root="stock"]');
    const price = page.locator('[data-filter-root="price"]');
    const stockRows = stock.locator('[data-row]:visible');
    const priceRows = price.locator('[data-row]:visible');
    const stockCount = stock.locator('[data-filter-count]');
    const priceCount = price.locator('[data-filter-count]');
    const sSearch = stock.locator('[data-search]');
    const pSearch = price.locator('[data-search]');
    const sEmpty = stock.locator('[data-empty]');
    const pEmpty = price.locator('[data-empty]');

    eq(await stockRows.count(), 28, `${tag}: stock starts with 28 visible rows`);
    check(norm(await stockCount.innerText()).includes('28'), `${tag}: stock count label starts at 28`);

    // Search
    await sSearch.fill('paracetamol');
    await page.waitForTimeout(60);
    eq(await stockRows.count(), 2, `${tag}: stock search "paracetamol" → 2`);
    check(norm(await stockCount.innerText()).includes('2'), `${tag}: stock count updates to 2`);
    await sSearch.fill('insulin');
    await page.waitForTimeout(60);
    eq(await stockRows.count(), 1, `${tag}: stock search "insulin" → 1 (singular count)`);
    check(/1/.test(norm(await stockCount.innerText())), `${tag}: singular count text shows 1`);
    await sSearch.fill('');
    await page.waitForTimeout(60);
    eq(await stockRows.count(), 28, `${tag}: clearing search restores 28`);

    // Status filters
    for (const [status, expected] of [['low', 6], ['out', 2], ['in', 20], ['all', 28]]) {
      await stock.locator(`[data-filter-btn="${status}"]`).click();
      await page.waitForTimeout(60);
      eq(await stockRows.count(), expected, `${tag}: stock filter "${status}" → ${expected} rows`);
      eq(await stock.locator(`[data-filter-btn="${status}"]`).getAttribute('aria-pressed'), 'true', `${tag}: filter "${status}" pressed`);
    }
    // Combined search + status
    await stock.locator('[data-filter-btn="low"]').click();
    await sSearch.fill('ondansetron');
    await page.waitForTimeout(60);
    eq(await stockRows.count(), 1, `${tag}: search + low filter → 1 row`);
    await stock.locator('[data-filter-btn="all"]').click();
    await sSearch.fill('zzzz-no-such-item');
    await page.waitForTimeout(60);
    eq(await stockRows.count(), 0, `${tag}: stock nonsense search → 0 rows`);
    check(await sEmpty.isVisible(), `${tag}: stock empty state visible`);
    check(norm(await sEmpty.innerText()).length > 10, `${tag}: stock empty state explains itself`);
    check(norm(await stockCount.innerText()).includes('0'), `${tag}: stock count shows 0`);
    await sEmpty.locator('[data-reset]').click();
    await page.waitForTimeout(80);
    eq(await stockRows.count(), 28, `${tag}: stock empty-state reset restores 28`);
    eq(await sSearch.inputValue(), '', `${tag}: stock reset clears search input`);
    check(await sEmpty.isHidden(), `${tag}: stock empty state hidden after reset`);
    check(await stock.locator('.text-btn[data-reset]').isHidden(), `${tag}: stock toolbar reset hidden after reset`);
    await sSearch.fill('metformin');
    await page.waitForTimeout(60);
    await sSearch.press('Escape');
    await page.waitForTimeout(60);
    eq(await stockRows.count(), 28, `${tag}: Escape in stock search clears it`);

    // Price search
    eq(await priceRows.count(), 20, `${tag}: price starts with 20 visible rows`);
    check(norm(await priceCount.innerText()).includes('20'), `${tag}: price count label starts at 20`);
    await pSearch.fill('arogya');
    await page.waitForTimeout(60);
    eq(await priceRows.count(), 3, `${tag}: price search "arogya" → 3`);
    check(norm(await priceCount.innerText()).includes('3'), `${tag}: price count updates to 3`);
    await pSearch.fill('zzzz-no-such-brand');
    await page.waitForTimeout(60);
    eq(await priceRows.count(), 0, `${tag}: price nonsense search → 0`);
    check(await pEmpty.isVisible(), `${tag}: price empty state visible`);
    check(norm(await pEmpty.innerText()).includes('20'), `${tag}: price empty state mentions all 20 rows`);
    await pEmpty.locator('[data-reset]').click();
    await page.waitForTimeout(80);
    eq(await priceRows.count(), 20, `${tag}: price empty-state reset restores 20`);
    eq(await pSearch.inputValue(), '', `${tag}: price reset clears search input`);
    check(await pEmpty.isHidden(), `${tag}: price empty state hidden after reset`);

    // At 390 the card labels are visible and readable (real DOM, not ::before).
    const mobileLabels = await page.evaluate(() => {
      const s = document.querySelector('.stock-table tbody tr td .cell-label');
      const p = document.querySelector('.price-table tbody tr td .cell-label');
      return {
        stock: s ? { text: s.textContent.trim(), display: getComputedStyle(s).display } : null,
        price: p ? { text: p.textContent.trim(), display: getComputedStyle(p).display } : null
      };
    });
    check(mobileLabels.stock && mobileLabels.stock.display !== 'none' && mobileLabels.stock.text.length > 0, `${tag}: stock card label visible at 390`);
    check(mobileLabels.price && mobileLabels.price.display !== 'none' && mobileLabels.price.text.length > 0, `${tag}: price card label visible at 390`);
    await context.close();
  }
}

async function languageTests() {
  console.log('[6/9] Language switch keeps page + anchor …');
  const cases = [
    { from: 'pharmacy/#stock', toPath: '/hi/pharmacy/', hash: '#stock', selector: '.lang-switch a.lang-opt:not(.is-active)', toLang: 'hi' },
    { from: 'hi/pharmacy/#price-list', toPath: '/pharmacy/', hash: '#price-list', selector: '.lang-switch a.lang-opt:not(.is-active)', toLang: 'en-IN' },
    { from: 'poster/#poster-sheet', toPath: '/hi/poster/', hash: '#poster-sheet', selector: 'a.lang-link', toLang: 'hi' },
    { from: 'hi/poster/#poster-sheet', toPath: '/poster/', hash: '#poster-sheet', selector: 'a.lang-link', toLang: 'en-IN' },
    { from: 'order/#dpco-25', toPath: '/hi/order/', hash: '#dpco-25', selector: '.lang-switch a.lang-opt:not(.is-active)', toLang: 'hi' },
    { from: 'hi/order/#dpco-25', toPath: '/order/', hash: '#dpco-25', selector: '.lang-switch a.lang-opt:not(.is-active)', toLang: 'en-IN' }
  ];
  for (const c of cases) {
    const { context, page } = await newPage({ width: 1440, height: 900 });
    await gotoReady(page, URL_FOR(c.from));
    const target = new URL(URL_FOR(c.toPath.replace(/^\//, '')));
    const link = page.locator(c.selector).first();
    await Promise.all([
      page.waitForURL((u) => u.pathname === target.pathname && u.hash === c.hash, { timeout: 10000 }),
      link.click()
    ]);
    await page.waitForLoadState('networkidle').catch(() => {});
    const u = new URL(page.url());
    eq(u.pathname, target.pathname, `${c.from} → switch preserves page (${target.pathname})`);
    eq(u.hash, c.hash, `${c.from} → switch preserves anchor ${c.hash}`);
    eq(await page.locator('html').getAttribute('lang'), c.toLang, `${c.from} → switch lands on ${c.toLang}`);
    check(await page.locator(c.hash).count() >= 1, `${c.from} → anchor target ${c.hash} exists after switch`);
    await context.close();
  }
  // Hreflang/canonical meta on record and order pages.
  const expectations = [
    ['pharmacy/', `${BASE}/pharmacy/`, `${BASE}/hi/pharmacy/`],
    ['hi/pharmacy/', `${BASE}/hi/pharmacy/`, `${BASE}/pharmacy/`],
    ['poster/', `${BASE}/poster/`, `${BASE}/hi/poster/`],
    ['hi/poster/', `${BASE}/hi/poster/`, `${BASE}/poster/`],
    ['order/', `${BASE}/order/`, `${BASE}/hi/order/`],
    ['hi/order/', `${BASE}/hi/order/`, `${BASE}/order/`]
  ];
  // Canonical URLs always point at production, regardless of the QA base.
  const PROD = 'https://subham460.github.io/design9';
  const canonical = [
    ['pharmacy/', `${PROD}/pharmacy/`, `${PROD}/hi/pharmacy/`],
    ['hi/pharmacy/', `${PROD}/hi/pharmacy/`, `${PROD}/pharmacy/`],
    ['poster/', `${PROD}/poster/`, `${PROD}/hi/poster/`],
    ['hi/poster/', `${PROD}/hi/poster/`, `${PROD}/poster/`],
    ['order/', `${PROD}/order/`, `${PROD}/hi/order/`],
    ['hi/order/', `${PROD}/hi/order/`, `${PROD}/order/`]
  ];
  for (const [path, self, alt] of canonical) {
    const { context, page } = await newPage();
    await gotoReady(page, URL_FOR(path));
    const meta = await page.evaluate(() => ({
      canonical: (document.querySelector('link[rel="canonical"]') || {}).href,
      en: (document.querySelector('link[hreflang="en-IN"]') || {}).href,
      hi: (document.querySelector('link[hreflang="hi"]') || {}).href,
      x: (document.querySelector('link[hreflang="x-default"]') || {}).href,
      og: (document.querySelector('meta[property="og:url"]') || {}).content
    }));
    eq(meta.canonical, self, `${path}: canonical`);
    eq(meta.og, self, `${path}: og:url`);
    check([meta.en, meta.hi, meta.x].includes(alt), `${path}: alternate link to ${alt}`);
    check(meta.en === `${PROD}/pharmacy/` || meta.en === `${PROD}/poster/` || meta.en === `${PROD}/order/`, `${path}: en-IN alternate is the English page`);
    check(meta.x === meta.en, `${path}: x-default equals en-IN`);
    await context.close();
  }
}

async function printAndMotionTests() {
  console.log('[7/9] Print buttons, reduced motion, no-JS readability …');
  // Print buttons call window.print()
  for (const spec of [PAGES[2], PAGES[4]]) {
    const { context, page } = await newPage({ width: 390, height: 844 });
    await gotoReady(page, URL_FOR(spec.path));
    await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed += 1; }; });
    const btn = page.locator('[data-print]').first();
    await btn.scrollIntoViewIfNeeded();
    check(await btn.isVisible(), `${spec.key}: print button visible`);
    await btn.click();
    eq(await page.evaluate(() => window.__printed), 1, `${spec.key}: print button calls window.print()`);
    await context.close();
  }
  // Reduced motion
  {
    const { context, page } = await newPage({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
    await gotoReady(page, URL_FOR('pharmacy/'));
    const r = await page.evaluate(() => {
      const reveal = document.querySelector('.reveal');
      const track = document.querySelector('.ticker-track');
      const badge = document.querySelector('.circle-badge-spin');
      return {
        revealOpacity: getComputedStyle(reveal).opacity,
        revealAnim: getComputedStyle(reveal).animationName,
        revealTransform: getComputedStyle(reveal).transform,
        trackAnim: track ? getComputedStyle(track).animationName : 'none',
        badgeAnim: badge ? getComputedStyle(badge).animationName : 'none'
      };
    });
    eq(r.revealOpacity, '1', 'reduced motion: reveal content is visible');
    eq(r.revealAnim, 'none', 'reduced motion: reveal animation disabled');
    eq(r.revealTransform, 'none', 'reduced motion: reveal transform disabled');
    eq(r.trackAnim, 'none', 'reduced motion: ticker animation disabled');
    eq(r.badgeAnim, 'none', 'reduced motion: badge spin disabled');
    await context.close();
  }
  // No-JS readability of static tables
  for (const spec of [PAGES[0], PAGES[1]]) {
    const { context, page } = await newPage({ width: 390, height: 844 }, { javaScriptEnabled: false });
    await page.goto(URL_FOR(spec.path), { waitUntil: 'load' });
    await page.waitForTimeout(200);
    eq(await page.locator('.stock-table tbody tr').count(), 28, `${spec.key}: all 28 stock rows exist without JavaScript`);
    eq(await page.locator('.price-table tbody tr').count(), 20, `${spec.key}: all 20 price rows exist without JavaScript`);
    const vis = await page.evaluate(() => {
      const s = document.querySelector('.stock-table tbody tr');
      const p = document.querySelector('.price-table tbody tr');
      return {
        s: s ? getComputedStyle(s).display : 'none',
        p: p ? getComputedStyle(p).display : 'none',
        overflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
        noscript: document.querySelectorAll('.noscript-note').length
      };
    });
    check(vis.s !== 'none' && vis.p !== 'none', `${spec.key}: tables are visible without JavaScript`);
    check(vis.overflow, `${spec.key}: no overflow without JavaScript`);
    check(vis.noscript >= 2, `${spec.key}: <noscript> notes present`);
    await context.close();
  }
}

/* -------------------------------------------------- links, anchors, assets */
async function linkIntegrity() {
  console.log('[8/9] Link, anchor and asset integrity …');
  const request = await browser.newContext();
  const api = request.request;
  const htmlCache = new Map();
  async function fetchHtml(urlNoHash) {
    if (!htmlCache.has(urlNoHash)) {
      const res = await api.get(urlNoHash);
      htmlCache.set(urlNoHash, { status: res.status(), text: res.ok() ? await res.text() : '' });
    }
    return htmlCache.get(urlNoHash);
  }
  const seen = new Set();
  let linkCount = 0;
  for (const spec of PAGES) {
    const { context, page } = await newPage();
    await gotoReady(page, URL_FOR(spec.path));
    await loadImages(page);
    const refs = await page.evaluate(() => {
      const out = [];
      document.querySelectorAll('a[href]').forEach((a) => out.push({ url: a.href, attr: 'href', tag: 'a' }));
      document.querySelectorAll('link[href]').forEach((l) => out.push({ url: l.href, attr: 'href', tag: 'link' }));
      document.querySelectorAll('script[src]').forEach((s) => out.push({ url: s.src, attr: 'src', tag: 'script' }));
      document.querySelectorAll('img[src]').forEach((i) => out.push({ url: i.src, attr: 'src', tag: 'img' }));
      return out;
    });
    for (const ref of refs) {
      let u;
      try { u = new URL(ref.url); } catch (_) { failures.push(`${spec.key}: unparseable URL ${ref.url}`); checks += 1; continue; }
      if (!/^https?:$/.test(u.protocol)) continue; // tel:, mailto:
      if (u.origin !== ORIGIN) continue; // external WhatsApp link is allowed; same-origin is enforced elsewhere
      linkCount += 1;
      const noHash = u.origin + u.pathname + u.search;
      const key = `${spec.key}|${ref.tag}|${u.pathname}${u.search}${u.hash}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const res = await api.get(noHash);
      check(res.status() === 200, `${spec.key}: ${ref.tag} ${u.pathname}${u.search} returns ${res.status()} (expected 200)`);
      if (u.hash) {
        const frag = decodeURIComponent(u.hash.slice(1));
        const target = await fetchHtml(noHash);
        // The fragment must exist on the target page: either as an id/name attribute or a known redirect target.
        const exists = new RegExp(`(?:id|name)=["']${frag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`).test(target.text);
        check(exists, `${spec.key}: fragment #${frag} exists on ${u.pathname}`);
      }
    }
    await context.close();
  }
  await request.close();
  console.log(`  ${linkCount} internal references checked (${seen.size} unique URLs + anchors)`);
}

/* ------------------------------------------------------------------- axe */
async function axeTests() {
  console.log('[9/9] axe-core WCAG 2 A/AA + best-practice at 1440 and 390 …');
  const axeSource = readFileSync(axePath, 'utf8');
  for (const widthSpec of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    for (const spec of PAGES) {
      const { context, page } = await newPage(widthSpec);
      await gotoReady(page, URL_FOR(spec.path));
      await loadImages(page);
      // Freeze all entrance animations so axe never measures a mid-fade colour.
      await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
      await page.waitForTimeout(150);
      await page.evaluate(axeSource);
      const result = await page.evaluate(async () => {
        return await window.axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
          resultTypes: ['violations']
        });
      });
      const tag = `${spec.key} @${widthSpec.width}`;
      for (const v of result.violations) {
        const nodes = v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ');
        const line = `${tag}: axe [${v.impact}] ${v.id} — ${v.help} (${v.nodes.length} node${v.nodes.length === 1 ? '' : 's'}: ${nodes})`;
        if (v.impact === 'serious' || v.impact === 'critical') failures.push(line);
        else warnings.push(line);
        checks += 1;
      }
      check(result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').length === 0, `${tag}: no serious/critical axe violations`);
      await context.close();
    }
  }
}

/* -------------------------------------------------------------------- main */
async function main() {
  if (!LIVE) {
    server = spawn('python3', ['-m', 'http.server', '4173', '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
    server.on('error', () => {});
  }
  const stop = () => { try { if (server) server.kill('SIGTERM'); } catch (_) {} };
  process.on('exit', stop);

  await waitForServer();
  browser = await chromium.launch();
  console.log(`QA target: ${BASE}${LIVE ? ' (production)' : ' (local)'}`);

  const started = Date.now();
  await widthSweep();
  await rootRedirect();
  await aboveFold();
  await menuTests();
  await filterTests();
  await languageTests();
  await printAndMotionTests();
  await linkIntegrity();
  await axeTests();

  await browser.close();
  browser = null;
  stop();

  const secs = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`\nChecks run: ${checks} · failures: ${failures.length} · warnings: ${warnings.length} · ${secs}s`);
  if (warnings.length) {
    console.log('\nWarnings (non-blocking):');
    warnings.forEach((w) => console.log(`  ! ${w}`));
  }
  if (failures.length) {
    console.log('\nFAILURES:');
    failures.forEach((f, i) => console.log(`  ${String(i + 1).padStart(3, '0')}. ${f}`));
    process.exitCode = 1;
  } else {
    console.log('\nPASS — no failures.');
  }
}

main().catch(async (err) => {
  console.error(err);
  try { if (browser) await browser.close(); } catch (_) {}
  try { if (server) server.kill('SIGTERM'); } catch (_) {}
  process.exit(1);
});
