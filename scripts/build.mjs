#!/usr/bin/env node
/* ==========================================================================
   Static site generator — Awadh Hospital Pharmacy public record
   --------------------------------------------------------------------------
   Usage:  node scripts/build.mjs
   Reads:  assets/js/data.js  +  src/i18n/{en,hi}.mjs  +  src/order-transcript.mjs
   Writes: index.html, pharmacy/, hi/pharmacy/, poster/, hi/poster/,
           order/, hi/order/, 404.html, .nojekyll
   No runtime build step: the generated files are committed and served as-is.
   ========================================================================== */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import en from '../src/i18n/en.mjs';
import hi from '../src/i18n/hi.mjs';
import transcriptHtml from '../src/order-transcript.mjs';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const data = require(join(ROOT, 'assets/js/data.js'));
const DICT = { en, hi };
const SITE = data.site.origin + data.site.basePath;

/* ---------------------------------------------------------------- helpers */
const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function get(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
function fmt(str, vars = {}) {
  return String(str).replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null ? `{${k}}` : vars[k]));
}

const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर']
};
const WEEKDAYS = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार']
};
function dateParts(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) throw new Error(`Bad ISO date: ${iso}`);
  return { y, m, d, wd: dt.getUTCDay() };
}
function dateFull(iso, lang) {
  const { y, m, d, wd } = dateParts(iso);
  return `${WEEKDAYS[lang][wd]}, ${d} ${MONTHS[lang][m - 1]} ${y}`;
}
function dateShort(iso, lang) {
  const { m, d, y } = dateParts(iso);
  return lang === 'hi' ? `${d} ${MONTHS.hi[m - 1]} ${y}` : `${String(d).padStart(2, '0')} ${MONTHS.en[m - 1].slice(0, 3)} ${y}`;
}
function dateNumeric(iso) {
  const { y, m, d } = dateParts(iso);
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

const moneyFmt = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});
const money = (n) => moneyFmt.format(n);

const ICONS = {
  arrow: '<svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M2.5 8h10.5M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowLeft: '<svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M13.5 8H3M7 3.5 2.5 8 7 12.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  search: '<svg class="icon" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m13.2 13.2 3.8 3.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  print: '<svg class="icon" viewBox="0 0 18 18" width="16" height="16" aria-hidden="true" focusable="false"><path d="M5 6V2.5h8V6M5 13H3.5A1.5 1.5 0 0 1 2 11.5v-4A1.5 1.5 0 0 1 3.5 6h11A1.5 1.5 0 0 1 16 7.5v4a1.5 1.5 0 0 1-1.5 1.5H13M5 10.5h8v5H5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  download: '<svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M8 2.5v8M4.5 7.5 8 11l3.5-3.5M3 13.5h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  asterisk: '<svg class="icon" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false"><path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  check: '<svg class="icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="m2.5 8.5 3.5 3.5 7.5-8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  phone: '<svg class="icon" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false"><path d="M3.2 2.2h2.6l1.1 3-1.6 1.2a8.4 8.4 0 0 0 4.3 4.3l1.2-1.6 3 1.1v2.6c0 .6-.5 1.1-1.1 1.1C7.2 13.9 2.1 8.8 2.1 3.3c0-.6.5-1.1 1.1-1.1Z" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>',
  arrowUp: '<svg class="icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M8 13.5V3M3.5 7 8 2.5 12.5 7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

const versions = JSON.parse(readFileSync(join(ROOT, 'src/asset-versions.json'), 'utf8'));

/* --------------------------------------------------------------- routing */
function links(lang, root, page) {
  const other = lang === 'en' ? 'hi' : 'en';
  const seg = (l, p) => {
    if (p === 'record') return l === 'en' ? 'pharmacy/' : 'hi/pharmacy/';
    if (p === 'order') return l === 'en' ? 'order/' : 'hi/order/';
    if (p === 'poster') return l === 'en' ? 'poster/' : 'hi/poster/';
    return '404.html';
  };
  const canon = (l, p) => {
    if (p === 'notfound') return '';
    return SITE + seg(l, p);
  };
  return {
    other,
    record: root + seg(lang, 'record'),
    recordOther: root + seg(other, 'record'),
    order: root + seg(lang, 'order'),
    orderOther: root + seg(other, 'order'),
    poster: root + seg(lang, 'poster'),
    posterOther: root + seg(other, 'poster'),
    self: root + seg(lang, page),
    selfEn: page === 'notfound' ? '' : root + seg('en', page),
    selfHi: page === 'notfound' ? '' : root + seg('hi', page),
    pdf: (l) => `${root}assets/downloads/awadh-counter-poster-a4-${l}.pdf`,
    asset: (p) => `${root}assets/${p}`,
    canonical: canon(lang, page),
    altEn: canon('en', page),
    altHi: canon('hi', page),
    recordCanonEn: canon('en', 'record'),
    recordCanonHi: canon('hi', 'record')
  };
}

/* ------------------------------------------------------------------ head */
function head({ lang, dict, meta, L, page, extraCss = '' }) {
  const isHi = lang === 'hi';
  const fonts = isHi
    ? ['dmsans-latin.woff2', 'noto-serif-devanagari.woff2', 'noto-sans-devanagari.woff2']
    : ['dmsans-latin.woff2', 'playfair-display-latin.woff2'];
  const preloads = fonts
    .map((f) => `<link rel="preload" href="${L.asset(`fonts/${f}`)}" as="font" type="font/woff2" crossorigin>`)
    .join('\n  ');
  return `<!doctype html>
<html lang="${dict.htmlLang}"${isHi ? ' class="lang-hi"' : ''}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(meta.title)}</title>
  <meta name="description" content="${esc(meta.description)}">
  <meta name="theme-color" content="#111118">
  <meta name="color-scheme" content="light">
  <meta name="format-detection" content="telephone=no">
  ${page === 'notfound' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${L.canonical}">
  <link rel="alternate" hreflang="en-IN" href="${L.altEn}">
  <link rel="alternate" hreflang="hi" href="${L.altHi}">
  <link rel="alternate" hreflang="x-default" href="${L.altEn}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${esc(data.pharmacy.name)}">
  <meta property="og:title" content="${esc(meta.title)}">
  <meta property="og:description" content="${esc(meta.description)}">
  <meta property="og:url" content="${L.canonical}">
  <meta property="og:locale" content="${isHi ? 'hi_IN' : 'en_IN'}">`}
  <link rel="icon" href="${L.asset('img/favicon.svg')}" type="image/svg+xml">
  ${preloads}
  <link rel="stylesheet" href="${L.asset(`css/site.css?v=${versions.css}`)}">
  ${extraCss}
  <script>document.documentElement.classList.add('js');</script>
</head>
<body id="top">`;
}

/* ---------------------------------------------------------------- header */
function topbar(dict, L) {
  return `<aside class="topbar" aria-label="${esc(dict.topbar.record)}">
  <div class="wrap topbar-inner">
    <p class="topbar-left"><span class="topbar-dot" aria-hidden="true"></span><span>${dict.topbar.record}</span><span class="topbar-sep" aria-hidden="true">/</span><span class="topbar-nologin">${dict.topbar.nologin}</span></p>
    <p class="topbar-right"><span class="topbar-order">${dict.topbar.order}</span><a href="${L.order}">${dict.topbar.readOrder} ${ICONS.arrow}</a></p>
  </div>
</aside>`;
}

function header({ lang, dict, otherDict, L, priceHref, anchors = true, page = 'record', inSub = true }) {
  const isEn = lang === 'en';
  const base = anchors ? '' : L.record;
  const navItems = [
    ['licence', dict.nav.licence],
    ['pharmacists', dict.nav.pharmacists],
    ['stock', dict.nav.stock],
    ['price-list', dict.nav.price],
    ['poster', dict.nav.poster],
    ['corrections', dict.nav.corrections]
  ];
  const brandHref = page === 'record' ? './' : L.record;
  const pill = navItems.map(([id, label]) => `<a href="${base}#${id}">${label}</a>`).join('\n        ');
  const mobile = navItems
    .map(([id, label], i) => `<a href="${base}#${id}" data-menu-link><span class="mobile-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span>${label}</span></a>`)
    .join('\n        ');
  const enCls = isEn ? ' is-active' : '';
  const hiCls = isEn ? '' : ' is-active';
  // Inactive switches take their accessible name from the visible language label
  // (lang + hreflang announce the destination); the active one is aria-current.
  const enAria = isEn ? ' aria-current="page"' : ' lang="en-IN" hreflang="en-IN"';
  const hiAria = isEn ? ' lang="hi" hreflang="hi"' : ' aria-current="page"';
  const enTitle = isEn ? '' : ' title="English"';
  const hiTitle = isEn ? ' title="हिंदी"' : '';
  return `<header class="site-header" id="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="${brandHref}">
      <span class="brand-mark" aria-hidden="true">A</span>
      <span class="brand-text"><span class="brand-name">${esc(data.pharmacy.name)}</span><span class="brand-sub">${isEn ? 'Public record · Lucknow' : 'सार्वजनिक रिकॉर्ड · लखनऊ'}</span></span>
    </a>
    <nav class="pill-nav" aria-label="${esc(dict.nav.primary)}">
        ${pill}
    </nav>
    <div class="header-actions">
      <div class="lang-switch" role="group" aria-label="${esc(dict.common.language)}">
        <a class="lang-opt${enCls}" href="${isEn ? './' : L.selfEn}" data-keep-hash${enAria}${enTitle}><span class="lang-long">English</span><span class="lang-short">EN</span></a>
        <a class="lang-opt${hiCls}" href="${isEn ? L.selfHi : './'}" data-keep-hash${hiAria}${hiTitle}><span class="lang-long">हिंदी</span><span class="lang-short">हिं</span></a>
      </div>
      <a class="btn btn-dark btn-sm header-cta" href="${priceHref}">${dict.nav.cta} ${ICONS.arrow}</a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="${esc(dict.common.menu)}" data-label-open="${esc(dict.common.menu)}" data-label-close="${esc(dict.common.closeMenu)}" data-menu-toggle>
        <span class="menu-toggle-lines" aria-hidden="true"><span></span><span></span></span>
      </button>
    </div>
  </div>
  <div class="mobile-menu" id="mobile-menu" hidden>
    <nav class="wrap mobile-nav" aria-label="${esc(dict.nav.mobile)}">
        ${mobile}
      <a href="${base}#corrections" data-menu-link hidden tabindex="-1" aria-hidden="true"></a>
      <div class="mobile-menu-foot">
        <a class="btn btn-dark" href="${priceHref}" data-menu-link>${dict.nav.cta} ${ICONS.arrow}</a>
        <a class="btn btn-ghost" href="${L.order}" data-menu-link>${dict.nav.order}</a>
      </div>
    </nav>
  </div>
</header>`;
}

function footer({ lang, dict, L, anchors = true }) {
  const base = anchors ? '' : L.record;
  const isEn = lang === 'en';
  return `<footer class="site-footer" id="footer">
  <div class="wrap">
    <div class="footer-top">
      <p class="footer-kicker"><span class="footer-kicker-dot" aria-hidden="true"></span>${dict.footer.demoTag}</p>
      <p class="footer-title">${dict.footer.titleA} <span class="mark">${dict.footer.titleMark}</span></p>
    </div>
    <div class="footer-grid">
      <div class="footer-brand">
        <p class="footer-name">${esc(data.pharmacy.name)}</p>
        <p class="footer-blurb">${dict.footer.blurb}</p>
        <p class="footer-addr">${esc(data.pharmacy.address.short)}<br>${dict.footer.nonGov}</p>
      </div>
      <nav class="footer-col" aria-label="${esc(dict.footer.explore)}">
        <h3>${dict.footer.explore}</h3>
        <ul>
          <li><a href="${base}#licence">${dict.nav.licence}</a></li>
          <li><a href="${base}#pharmacists">${dict.nav.pharmacists}</a></li>
          <li><a href="${base}#stock">${dict.nav.stock}</a></li>
          <li><a href="${base}#price-list">${dict.footer.priceLink}</a></li>
          <li><a href="${base}#poster">${dict.footer.posterLink}</a></li>
          <li><a href="${base}#corrections">${dict.nav.corrections}</a></li>
        </ul>
      </nav>
      <nav class="footer-col" aria-label="${esc(dict.footer.elsewhere)}">
        <h3>${dict.footer.elsewhere}</h3>
        <ul>
          <li><a href="${L.order}">${dict.footer.orderLink}</a></li>
          <li><a href="${L.poster}">${dict.footer.posterLink}${isEn ? '' : ' (EN)'}</a></li>
          <li><a href="${L.pdf(lang)}" download>${isEn ? 'Poster PDF (EN)' : 'पोस्टर PDF (HI)'}</a></li>
          <li><a href="${L.recordOther}" data-keep-hash hreflang="${isEn ? 'hi' : 'en-IN'}" lang="${isEn ? 'hi' : 'en-IN'}">${isEn ? dict.footer.hiLink : dict.footer.enLink}</a></li>
          <li><a href="${L.orderOther}" data-keep-hash hreflang="${isEn ? 'hi' : 'en-IN'}">${dict.footer.orderLink} · ${isEn ? dict.footer.hiLink : dict.footer.enLink}</a></li>
        </ul>
      </nav>
      <div class="footer-col">
        <h3>${dict.footer.contact}</h3>
        <ul>
          <li><a href="${data.contact.phoneHref}">${data.contact.phoneDisplay}</a></li>
          <li><a href="mailto:${data.contact.email}">${data.contact.email}</a></li>
          <li class="footer-hours">${esc(data.contact.hoursText[lang])}</li>
        </ul>
      </div>
    </div>
    <p class="footer-wordmark" aria-hidden="true" lang="${isEn ? 'en-IN' : 'hi'}" data-text="${esc(dict.footer.wordmark)}"></p>
    <div class="footer-bottom">
      <p>${dict.footer.legal}</p>
      <a class="footer-top-link" href="#top">${dict.common.backToTop} ${ICONS.arrowUp}</a>
    </div>
  </div>
</footer>`;
}

/* ----------------------------------------------------------- shared bits */
function sectionHead(t, id, titleId) {
  return `<header class="section-head reveal">
        <p class="section-kicker"><span class="section-no">${t.no}</span><span class="eyebrow">${t.eyebrow}</span></p>
        <div class="section-head-row">
          <h2 class="section-title" id="${titleId}">${t.title}</h2>
          <p class="section-note">${t.note}</p>
        </div>
      </header>`;
}

function circleBadge(dict, idSuffix) {
  const t = dict.stats;
  const text = dict.code === 'hi'
    ? `${t.badgeTop} · ${t.badgeBottom} · ${t.badgeTop} · `
    : `${t.badgeTop} · ${t.badgeBottom} · ${t.badgeTop} · ${t.badgeBottom} · `;
  return `<div class="circle-badge" aria-hidden="true">
          <svg viewBox="0 0 150 150" class="circle-badge-svg" focusable="false">
            <defs><path id="badge-path-${idSuffix}" d="M75,75 m-56,0 a56,56 0 1,1 112,0 a56,56 0 1,1 -112,0"/></defs>
            <circle cx="75" cy="75" r="73" fill="none" stroke="currentColor" stroke-width="1"/>
            <g class="circle-badge-spin"><text class="circle-badge-text"><textPath href="#badge-path-${idSuffix}" startOffset="0" textLength="352" lengthAdjust="spacing">${text}</textPath></text></g>
            <g transform="translate(62 62)">${ICONS.asterisk}</g>
          </svg>
        </div>`;
}

/* ----------------------------------------------------------- record page */
function recordPage(lang) {
  const dict = DICT[lang];
  const otherDict = DICT[lang === 'en' ? 'hi' : 'en'];
  const root = lang === 'en' ? '../' : '../../';
  const L = links(lang, root, 'record');
  const isEn = lang === 'en';
  const t = (k) => get(dict, k);
  const ph = data.pharmacy;
  const c = data.contact;
  const updatedFull = dateFull(data.stock.updatedISO, lang);
  const nextFull = dateFull(data.stock.nextISO, lang);
  const effectiveFull = dateFull(data.prices.effectiveISO, lang);
  const reviewedFull = dateFull(data.prices.reviewedISO, lang);
  const verifiedDate = dateFull(ph.address.verifiedISO, lang);
  const total = data.stock.items.length;
  const counts = { in: 0, low: 0, out: 0 };
  data.stock.items.forEach((s) => counts[s.status]++);
  const priceTotal = data.prices.items.length;

  const escAttr = (s) => esc(s).replace(/\n/g, ' ');

  /* ---- stock rows */
  const statusLabel = { in: dict.stock.statusIn, low: dict.stock.statusLow, out: dict.stock.statusOut };
  const statusEn = { in: en.stock.statusIn, low: en.stock.statusLow, out: en.stock.statusOut };
  const stockRows = data.stock.items
    .map((s) => {
      const search = [s.name, s.form[lang], s.form.en, s.category[lang], s.category.en, statusLabel[s.status], statusEn[s.status]]
        .join(' ')
        .toLowerCase();
      return `<tr data-row data-status="${s.status}" data-searchtext="${escAttr(search)}">
                <td class="cell cell-main"><span class="cell-label">${dict.stock.colItem}</span><div class="cell-value"><span class="stock-name">${esc(s.name)}</span><span class="stock-form">${esc(s.form[lang])}</span></div></td>
                <td class="cell cell-cat"><span class="cell-label">${dict.stock.colCategory}</span><div class="cell-value">${esc(s.category[lang])}</div></td>
                <td class="cell cell-status"><span class="cell-label">${dict.stock.colStatus}</span><div class="cell-value"><span class="status status--${s.status}"><span class="status-dot" aria-hidden="true"></span>${statusLabel[s.status]}</span></div></td>
              </tr>`;
    })
    .join('\n              ');

  /* ---- price rows */
  const priceRows = data.prices.items
    .map((p) => {
      const search = [p.manufacturer, p.brand, p.generic].join(' ').toLowerCase();
      return `<tr data-row data-searchtext="${escAttr(search)}">
                <td class="cell cell-manufacturer"><span class="cell-label">${dict.price.colManufacturer}</span><div class="cell-value">${esc(p.manufacturer)}</div></td>
                <td class="cell cell-brand"><span class="cell-label">${dict.price.colBrand}</span><div class="cell-value"><strong>${esc(p.brand)}</strong></div></td>
                <td class="cell cell-generic"><span class="cell-label">${dict.price.colGeneric}</span><div class="cell-value">${esc(p.generic)}</div></td>
                <td class="cell cell-num cell-ptr"><span class="cell-label">${dict.price.colPtr}</span><div class="cell-value"><span class="money">${money(p.ptr)}</span></div></td>
                <td class="cell cell-num cell-ptc"><span class="cell-label">${dict.price.colPtc}</span><div class="cell-value"><span class="money">${money(p.ptc)}</span></div></td>
              </tr>`;
    })
    .join('\n              ');

  /* ---- pharmacists */
  const roleLabel = { roleInCharge: dict.pharmacists.roleInCharge, roleHospital: dict.pharmacists.roleHospital };
  const pharmCards = data.pharmacists
    .map((p) => {
      const role = roleLabel[p.roleKey];
      const alt = fmt(dict.pharmacists.photoAlt, { name: p.name, role });
      return `<article class="pharm-card card reveal">
            <div class="pharm-photo-wrap">
              <img class="pharm-photo" src="${L.asset(p.photo.replace(/^assets\//, ''))}" width="640" height="800" alt="${esc(alt)}" loading="lazy" decoding="async">
            </div>
            <div class="pharm-body">
              <p class="eyebrow eyebrow-sm">${role}</p>
              <h3 class="pharm-name">${esc(p.name)}</h3>
              <dl class="pharm-meta">
                <div><dt>${dict.pharmacists.regLabel}</dt><dd class="reg-no">${esc(p.regNo)}</dd></div>
              </dl>
              <p class="pharm-council">${dict.pharmacists.council}</p>
              <p class="consent-pill">${ICONS.check}<span>${fmt(dict.pharmacists.consent, { date: dateShort(p.consentISO, lang) })}</span></p>
              <p class="pharm-consent">${fmt(dict.pharmacists.consentNote, { date: dateFull(p.consentISO, lang) })}</p>
            </div>
          </article>`;
    })
    .join('\n          ');

  /* ---- identity */
  const licenceRows = ph.licences
    .map((l) => `<li><span class="lic-form">${esc(l.form)}</span><span class="lic-no">${esc(l.number)}</span></li>`)
    .join('\n              ');

  const tickerItems = dict.stats.ticker
    .map((w) => `<span class="ticker-item"><span class="ticker-star" aria-hidden="true">${ICONS.asterisk}</span>${w}</span>`)
    .join('\n            ');

  const langParam = lang;
  const posterPreview = `poster-preview-${langParam}.webp`;
  const otherLang = isEn ? 'hi' : 'en';
  const pdfName = `awadh-counter-poster-a4-${lang}.pdf`;
  const otherPdfName = `awadh-counter-poster-a4-${otherLang}.pdf`;

  const body = `
<a class="skip-link" href="#main">${dict.common.skip}</a>
${topbar(dict, L)}
${header({ lang, dict, otherDict, L, priceHref: '#price-list', anchors: true, page: 'record' })}

<main id="main">
  <!-- ============================== HERO / LICENCE ============================== -->
  <section class="hero" id="licence" aria-labelledby="hero-title">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <p class="eyebrow hero-eyebrow"><span class="pulse-dot" aria-hidden="true"></span>${dict.hero.eyebrow}</p>
        <h1 class="display hero-title" id="hero-title"><span class="display-line">${isEn ? 'Awadh' : 'अवध'}</span> <span class="display-line">${isEn ? 'Hospital' : 'हॉस्पिटल'}</span> <span class="display-line">${isEn ? 'Pharmacy' : 'फार्मेसी'}<span class="title-dot" aria-hidden="true">.</span></span></h1>
        <p class="lede hero-lede">${dict.hero.lede}</p>
        <div class="hero-actions">
          <a class="btn btn-dark" href="#price-list">${dict.hero.ctaPrice} ${ICONS.arrow}</a>
          <a class="btn btn-ghost" href="#stock">${dict.hero.ctaStock} ${ICONS.arrow}</a>
        </div>
      </div>

      <aside class="identity card" id="licence-card" aria-label="${esc(dict.identity.label)}">
        <div class="identity-head">
          <p class="identity-label"><span class="identity-no" aria-hidden="true">${dict.hero.asideNo}</span>${dict.identity.label}</p>
          <span class="demo-badge">${dict.identity.demo}</span>
        </div>
        <dl class="identity-list">
          <div class="identity-row">
            <dt>${dict.identity.nameLabel}</dt>
            <dd class="identity-name">${esc(ph.name)}</dd>
          </div>
          <div class="identity-row">
            <dt>${dict.identity.holder}</dt>
            <dd>${esc(ph.holder)}</dd>
          </div>
          <div class="identity-row identity-row--lic">
            <dt>${dict.identity.licences}</dt>
            <dd><ul class="licence-list">
              ${licenceRows}
            </ul></dd>
          </div>
          <div class="identity-row">
            <dt>${dict.identity.premises}</dt>
            <dd class="identity-address">${esc(ph.address.full)}</dd>
          </div>
        </dl>
        <p class="identity-foot"><span class="identity-foot-dot" aria-hidden="true">${ICONS.check}</span>${fmt(dict.identity.foot, { date: dateShort(ph.address.verifiedISO, lang) })}</p>
      </aside>
    </div>
  </section>

  <!-- ============================== STATS + TICKER ============================== -->
  <section class="stats-band" aria-label="${isEn ? 'Record at a glance' : 'एक नज़र में रिकॉर्ड'}">
    <div class="ticker" aria-hidden="true">
      <div class="ticker-track">
        <div class="ticker-group">
            ${tickerItems}
        </div>
        <div class="ticker-group">
            ${tickerItems}
        </div>
      </div>
    </div>
    <div class="wrap stats-grid">
      <div class="stat">
        <p class="stat-value">${String(ph.licences.length).padStart(2, '0')}</p>
        <p class="stat-label">${dict.stats.licencesLabel}</p>
      </div>
      <div class="stat">
        <p class="stat-value">${String(data.pharmacists.length).padStart(2, '0')}</p>
        <p class="stat-label">${dict.stats.pharmacistsLabel}</p>
      </div>
      <div class="stat">
        <p class="stat-value">${String(total).padStart(2, '0')}</p>
        <p class="stat-label">${dict.stats.stockLabel}</p>
      </div>
      <div class="stat">
        <p class="stat-value">${String(priceTotal).padStart(2, '0')}</p>
        <p class="stat-label">${dict.stats.pricesLabel}</p>
      </div>
      ${circleBadge(dict, `${lang}-record`)}
    </div>
  </section>

  <!-- ============================== WHY / THE ORDER ============================== -->
  <section class="why" id="why" aria-labelledby="why-title">
    <div class="wrap">
      <div class="why-panel reveal">
        <div class="why-left">
          <p class="eyebrow">${dict.why.eyebrow}</p>
          <h2 class="why-title" id="why-title">${dict.why.title}</h2>
          <blockquote class="why-quote">
            <p>${dict.why.quote}</p>
            <cite>${dict.why.quoteCite}</cite>
          </blockquote>
        </div>
        <div class="why-right">
          <p class="why-body">${dict.why.body}</p>
          <p class="why-small">${dict.why.small}</p>
          <div class="btn-row">
            <a class="btn btn-dark" href="${L.order}">${dict.why.readOrder} ${ICONS.arrow}</a>
            <a class="btn btn-ghost" href="#price-list">${dict.why.priceFormat} ${ICONS.arrow}</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ============================== PHARMACISTS ============================== -->
  <section class="section" id="pharmacists" aria-labelledby="pharmacists-title">
    <div class="wrap">
      ${sectionHead(dict.pharmacists, 'pharmacists', 'pharmacists-title')}
      <div class="pharm-grid">
          ${pharmCards}
      </div>
      <p class="fineprint pharm-demo">${dict.pharmacists.demoNote}</p>
    </div>
  </section>

  <!-- ============================== WEEKLY STOCK ============================== -->
  <section class="section band-tint" id="stock" aria-labelledby="stock-title">
    <div class="wrap">
      ${sectionHead(dict.stock, 'stock', 'stock-title')}

      <div class="date-cards reveal">
        <div class="date-card">
          <span class="date-label">${dict.stock.lastUpdated}</span>
          <strong class="date-value"><time datetime="${data.stock.updatedISO}">${updatedFull}</time></strong>
        </div>
        <div class="date-card">
          <span class="date-label">${dict.stock.nextRefresh}</span>
          <strong class="date-value"><time datetime="${data.stock.nextISO}">${nextFull}</time></strong>
        </div>
        <div class="date-card date-card--soft">
          <span class="date-label">${dict.stock.cadence}</span>
          <strong class="date-value">${dict.stock.cadenceValue}</strong>
        </div>
      </div>

      <div class="notice reveal" role="note" aria-label="${esc(dict.stock.indicative)}">
        <span class="notice-icon" aria-hidden="true">!</span>
        <div class="notice-body">
          <p class="notice-title">${dict.stock.indicative}</p>
          <p class="notice-text">${dict.stock.indicativeBody}</p>
        </div>
        <a class="btn btn-dark btn-sm notice-call" href="${c.phoneHref}">${ICONS.phone} ${dict.stock.call} <span class="nowrap">${c.phoneDisplay}</span></a>
      </div>

      <noscript><p class="noscript-note">${dict.stock.noscript}</p></noscript>

      <div class="data-panel reveal" data-filter-root="stock" data-count-template="${escAttr(dict.stock.count)}" data-count-one-template="${escAttr(dict.stock.countOne)}">
        <div class="data-toolbar">
          <div class="field field-search">
            <label class="field-label" for="stock-search">${dict.stock.searchLabel}</label>
            <div class="search-box">
              ${ICONS.search}
              <input id="stock-search" type="search" placeholder="${escAttr(dict.stock.searchPlaceholder)}" autocomplete="off" spellcheck="false" data-search aria-controls="stock-table">
            </div>
          </div>
          <div class="field field-filters">
            <span class="field-label" id="stock-filter-label">${dict.stock.filterLabel}</span>
            <div class="filter-row" role="group" aria-labelledby="stock-filter-label" data-filter-group>
              <button type="button" class="chip is-active" data-filter-btn="all" aria-pressed="true">${dict.stock.all} <span class="chip-count">${total}</span></button>
              <button type="button" class="chip" data-filter-btn="in" aria-pressed="false"><span class="status-dot status-dot--in" aria-hidden="true"></span>${dict.stock.statusIn} <span class="chip-count">${counts.in}</span></button>
              <button type="button" class="chip" data-filter-btn="low" aria-pressed="false"><span class="status-dot status-dot--low" aria-hidden="true"></span>${dict.stock.statusLow} <span class="chip-count">${counts.low}</span></button>
              <button type="button" class="chip" data-filter-btn="out" aria-pressed="false"><span class="status-dot status-dot--out" aria-hidden="true"></span>${dict.stock.statusOut} <span class="chip-count">${counts.out}</span></button>
            </div>
          </div>
          <button type="button" class="text-btn" data-reset hidden>${dict.stock.reset}</button>
        </div>

        <p class="result-line" data-filter-count role="status" aria-live="polite">${fmt(total === 1 ? dict.stock.countOne : dict.stock.count, { shown: total, total })}</p>

        <div class="table-wrap">
          <table class="data-table stock-table" id="stock-table">
            <caption class="sr-only">${fmt(dict.stock.tableCaption, { updated: updatedFull, next: nextFull, total })}</caption>
            <thead>
              <tr>
                <th scope="col">${dict.stock.colItem}</th>
                <th scope="col">${dict.stock.colCategory}</th>
                <th scope="col">${dict.stock.colStatus}</th>
              </tr>
            </thead>
            <tbody>
              ${stockRows}
            </tbody>
          </table>
        </div>

        <div class="empty-state" data-empty hidden>
          <p class="empty-title">${dict.stock.emptyTitle}</p>
          <p class="empty-body">${fmt(dict.stock.emptyBody, { total })}</p>
          <button type="button" class="btn btn-ghost btn-sm" data-reset>${dict.stock.emptyReset}</button>
        </div>

        <p class="data-foot">${fmt(dict.stock.footnote, { updated: updatedFull, next: nextFull })}</p>
        <p class="data-tag"><span class="demo-tag-dot" aria-hidden="true"></span>${dict.stock.demo}</p>
      </div>
    </div>
  </section>

  <!-- ============================== HOSPITAL PRICE LIST ============================== -->
  <section class="section" id="price-list" aria-labelledby="price-title">
    <div class="wrap">
      ${sectionHead(dict.price, 'price', 'price-title')}

      <div class="date-cards reveal">
        <div class="date-card">
          <span class="date-label">${dict.price.effective}</span>
          <strong class="date-value"><time datetime="${data.prices.effectiveISO}">${effectiveFull}</time></strong>
        </div>
        <div class="date-card">
          <span class="date-label">${dict.price.reviewed}</span>
          <strong class="date-value"><time datetime="${data.prices.reviewedISO}">${reviewedFull}</time></strong>
        </div>
        <div class="date-card date-card--soft">
          <span class="date-label">${dict.price.rowsLabel}</span>
          <strong class="date-value">${fmt(dict.price.rowsValue, { count: priceTotal })}</strong>
        </div>
        <div class="date-card date-card--soft">
          <span class="date-label">${dict.price.unitLabel}</span>
          <strong class="date-value">${dict.price.unitValue}</strong>
        </div>
      </div>

      <div class="defs reveal">
        <article class="def-card" aria-labelledby="def-ptr">
          <div class="def-head"><span class="def-tag">PTR</span><h3 class="def-title" id="def-ptr">${dict.price.ptrTitle}</h3></div>
          <p class="def-text">${dict.price.ptrDef}</p>
        </article>
        <article class="def-card" aria-labelledby="def-ptc">
          <div class="def-head"><span class="def-tag">PTC</span><h3 class="def-title" id="def-ptc">${dict.price.ptcTitle}</h3></div>
          <p class="def-text">${dict.price.ptcDef}</p>
        </article>
      </div>

      <noscript><p class="noscript-note">${isEn ? 'Search needs JavaScript. All ${priceTotal} rows are printed below and remain readable without it.' : 'खोज के लिए जावास्क्रिप्ट आवश्यक है। सभी ${priceTotal} पंक्तियाँ नीचे दी गई हैं और जावास्क्रिप्ट के बिना भी पढ़ी जा सकती हैं।'}</p></noscript>

      <div class="data-panel reveal" data-filter-root="price" data-count-template="${escAttr(dict.price.count)}" data-count-one-template="${escAttr(dict.price.countOne)}">
        <div class="data-toolbar data-toolbar--single">
          <div class="field field-search">
            <label class="field-label" for="price-search">${dict.price.searchLabel}</label>
            <div class="search-box">
              ${ICONS.search}
              <input id="price-search" type="search" placeholder="${escAttr(dict.price.searchPlaceholder)}" autocomplete="off" spellcheck="false" data-search aria-controls="price-table">
            </div>
          </div>
          <button type="button" class="text-btn" data-reset hidden>${dict.stock.reset}</button>
        </div>

        <p class="result-line" data-filter-count role="status" aria-live="polite">${fmt(priceTotal === 1 ? dict.price.countOne : dict.price.count, { shown: priceTotal, total: priceTotal })}</p>

        <div class="table-wrap">
          <table class="data-table price-table" id="price-table">
            <caption class="sr-only">${fmt(dict.price.caption, { date: effectiveFull, count: priceTotal })}</caption>
            <thead>
              <tr>
                <th scope="col">${dict.price.colManufacturer}</th>
                <th scope="col">${dict.price.colBrand}</th>
                <th scope="col">${dict.price.colGeneric}</th>
                <th scope="col" class="th-num">${dict.price.colPtr}</th>
                <th scope="col" class="th-num">${dict.price.colPtc}</th>
              </tr>
            </thead>
            <tbody>
              ${priceRows}
            </tbody>
          </table>
        </div>

        <div class="empty-state" data-empty hidden>
          <p class="empty-title">${dict.price.emptyTitle}</p>
          <p class="empty-body">${fmt(dict.price.emptyBody, { total: priceTotal })}</p>
          <button type="button" class="btn btn-ghost btn-sm" data-reset>${dict.price.emptyReset}</button>
        </div>

        <p class="data-foot">${dict.price.moneyNote} ${fmt(dict.price.wrong, { phone: `<a class="inline-link" href="${c.phoneHref}">${c.phoneDisplay}</a>` })}</p>
        <p class="data-tag"><span class="demo-tag-dot" aria-hidden="true"></span>${dict.price.demo}</p>
      </div>
    </div>
  </section>

  <!-- ============================== COUNTER POSTER ============================== -->
  <section class="section band-tint" id="poster" aria-labelledby="poster-title">
    <div class="wrap">
      ${sectionHead(dict.posterSec, 'poster', 'poster-title')}
      <div class="poster-feature">
        <figure class="poster-preview reveal">
          <div class="poster-frame">
            <img src="${L.asset(`img/${posterPreview}`)}" width="900" height="1273" alt="${esc(dict.posterSec.previewAlt)}" loading="lazy" decoding="async">
          </div>
          <figcaption>${dict.posterSec.spec}</figcaption>
        </figure>
        <div class="poster-info reveal">
          <p class="eyebrow">${dict.posterSec.eyebrow}</p>
          <h3 class="poster-h3">${dict.posterSec.title}</h3>
          <p class="poster-p">${dict.posterSec.note}</p>
          <ul class="check-list">
            ${dict.posterSec.bullets.map((b) => `<li><span class="check-mark" aria-hidden="true">${ICONS.check}</span><span>${b}</span></li>`).join('\n            ')}
          </ul>
          <div class="btn-row">
            <a class="btn btn-dark" href="${L.poster}">${dict.posterSec.open} ${ICONS.arrow}</a>
            <a class="btn btn-ghost" href="${L.asset(`downloads/${pdfName}`)}" download>${ICONS.download} ${dict.posterSec.pdf}</a>
          </div>
          <p class="poster-alt-links"><a href="${L.posterOther}" hreflang="${otherLang}" lang="${isEn ? 'hi' : 'en-IN'}">${dict.posterSec.other}</a><span aria-hidden="true">·</span><a href="${L.asset(`downloads/${otherPdfName}`)}" download lang="${isEn ? 'hi' : 'en-IN'}">${dict.posterSec.otherPdf}</a></p>
          <div class="qr-box">
            <img src="${L.asset('img/qr-pharmacy.png')}" width="112" height="112" alt="${esc(dict.posterSec.qrAlt)}" loading="lazy" decoding="async">
            <div class="qr-text">
              <p class="qr-label">${dict.posterSec.qrLabel}</p>
              <p class="qr-url"><span>${dict.posterSec.qrUrlLabel}</span> <code>subham460.github.io/design9/pharmacy/</code></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ============================== CORRECTIONS ============================== -->
  <section class="section corrections" id="corrections" aria-labelledby="corrections-title">
    <div class="wrap corrections-grid">
      <div class="corrections-copy reveal">
        <p class="section-kicker"><span class="section-no">${dict.corrections.no}</span><span class="eyebrow">${dict.corrections.eyebrow}</span></p>
        <h2 class="section-title corrections-title" id="corrections-title">${dict.corrections.title}</h2>
        <p class="corrections-body">${dict.corrections.body}</p>
        <p class="corrections-demo"><span class="demo-tag-dot" aria-hidden="true"></span>${dict.corrections.demo}</p>
      </div>
      <div class="contact-card card reveal">
        <p class="contact-label">${dict.corrections.callLabel}</p>
        <a class="contact-phone" href="${c.phoneHref}">${c.phoneDisplay} ${ICONS.arrow}</a>
        <dl class="contact-meta">
          <div><dt>${dict.corrections.hoursLabel}</dt><dd>${esc(c.hoursText[lang])}</dd></div>
          <div><dt>${dict.corrections.emailLabel}</dt><dd><a class="inline-link" href="mailto:${c.email}">${c.email}</a></dd></div>
        </dl>
        <p class="contact-stock">${ICONS.check} ${dict.corrections.stockNote}</p>
        <a class="text-link" href="${c.whatsapp}" rel="noopener noreferrer">${dict.corrections.whatsapp} ${ICONS.arrow}</a>
      </div>
    </div>
  </section>
</main>

${footer({ lang, dict, L, anchors: true })}

<script src="${L.asset(`js/site.js?v=${versions.js}`)}" defer></script>
</body>
</html>
`;
  return { path: lang === 'en' ? 'pharmacy/index.html' : 'hi/pharmacy/index.html', html: head({ lang, dict, meta: dict.meta.record, L, page: 'record' }) + body };
}

/* ------------------------------------------------------------ poster sheet */
function posterSheet(lang) {
  const dict = DICT[lang];
  const isEn = lang === 'en';
  const t = dict.poster;
  const ph = data.pharmacy;
  const c = data.contact;
  const root = isEn ? '../' : '../../';
  const qrSrc = `${root}assets/img/qr-pharmacy.svg`;
  const lic = ph.licences.map((l) => `<li><span>${esc(l.form)}</span> <strong>${esc(l.number)}</strong></li>`).join('\n          ');
  const urlLines = ['https://subham460.github.io', '/design9', '/pharmacy/'];
  return `<article class="poster" id="poster-sheet" lang="${dict.htmlLang}">
      <div class="p-top">
        <div class="p-brand">
          <p class="p-kicker">${t.kicker}</p>
          <p class="p-name">${esc(ph.name)}</p>
          <p class="p-loc">${t.location}</p>
        </div>
        <div class="p-stamp" aria-hidden="true"><span>${isEn ? 'A4' : 'A4'}</span><span>2026</span></div>
      </div>

      <h1 class="p-headline"><span class="p-headline-a">${t.headlineA}</span> <span class="p-headline-b"><span class="p-mark">${t.headlineB}</span></span></h1>
      <p class="p-sub">${t.sub}</p>

      <div class="p-main">
        <div class="p-left">
          <h2 class="p-h2">${t.checkTitle}</h2>
          <ol class="p-list">
            ${t.checklist.map((item) => `<li><span>${item}</span></li>`).join('\n            ')}
          </ol>
          <div class="p-phone">
            <p class="p-label">${t.phoneLabel}</p>
            <p class="p-phone-num"><a href="${c.phoneHref}">${c.phoneDisplay}</a></p>
            <p class="p-hours"><span>${t.hoursLabel}:</span> ${esc(c.hoursText[lang])}</p>
          </div>
          <p class="p-indicative">${t.indicative}</p>
        </div>
        <div class="p-right">
          <div class="p-qr-card">
            <img class="p-qr" src="${qrSrc}" width="180" height="180" alt="${esc(dict.posterSec.qrAlt)}">
            <p class="p-scan-title">${t.scanTitle}</p>
            <p class="p-scan-sub">${t.scanSub}</p>
          </div>
          <div class="p-url">
            <p class="p-label">${t.urlLabel}</p>
            <p class="p-url-lines">${urlLines.map((l) => `<span>${l}</span>`).join('')}</p>
          </div>
        </div>
      </div>

      <div class="p-lic">
        <div class="p-lic-block">
          <p class="p-label">${t.licenceLabel}</p>
          <ul class="p-lic-list">
          ${lic}
          </ul>
        </div>
        <div class="p-lic-block">
          <p class="p-label">${t.addressLabel}</p>
          <p class="p-address">${esc(ph.address.full)}</p>
        </div>
      </div>

      <div class="p-end">
        <div class="p-end-row">
          <p class="p-end-name">${esc(ph.name)}</p>
          <p class="p-end-ver">${fmt(t.version, { version: data.site.posterVersion })}</p>
        </div>
        <p class="p-legal">${t.legal}</p>
      </div>
    </article>`;
}

function posterPage(lang) {
  const dict = DICT[lang];
  const otherDict = DICT[lang === 'en' ? 'hi' : 'en'];
  const isEn = lang === 'en';
  const root = isEn ? '../' : '../../';
  const L = links(lang, root, 'poster');
  const p = dict.posterPage;
  const other = isEn ? 'hi' : 'en';
  const pdfSelf = L.pdf(lang);
  const pdfOther = L.pdf(other);
  const extraCss = `<link rel="stylesheet" href="${L.asset(`css/poster.css?v=${versions.css}`)}">`;
  const body = `
<a class="skip-link" href="#poster-sheet">${dict.common.skip}</a>

<header class="poster-toolbar no-print" aria-label="${esc(p.toolbarLabel)}">
  <div class="wrap poster-toolbar-inner">
    <a class="poster-back" href="${L.record}">${ICONS.arrowLeft} <span>${p.back}</span></a>
    <div class="poster-tools" role="group" aria-label="${esc(p.toolbarLabel)}">
      <a class="lang-link" href="${L.posterOther}" data-keep-hash hreflang="${other}" lang="${isEn ? 'hi' : 'en-IN'}" title="${esc(p.otherLang)}">${isEn ? 'हिंदी' : 'English'}</a>
      <a class="btn btn-ghost btn-sm poster-tool-hide-sm" href="${pdfOther}" download hreflang="${other}" lang="${isEn ? 'hi' : 'en-IN'}">${ICONS.download} ${p.pdfOther}</a>
      <a class="btn btn-ghost btn-sm" href="${pdfSelf}" download>${ICONS.download} ${p.pdfSelf}</a>
      <button class="btn btn-dark btn-sm" type="button" data-print>${ICONS.print} ${p.print}</button>
    </div>
  </div>
  <p class="wrap poster-toolbar-hint">${p.hint}</p>
</header>

<main class="poster-stage" id="main">
  <div class="poster-wrap">
  ${posterSheet(lang)}
  </div>
  <p class="poster-print-hint no-print">${p.printHint}</p>
</main>

<script src="${L.asset(`js/site.js?v=${versions.js}`)}" defer></script>
</body>
</html>
`;
  const html = head({ lang, dict, meta: dict.meta.poster, L, page: 'poster', extraCss }) + body;
  return { path: isEn ? 'poster/index.html' : 'hi/poster/index.html', html: html.replace('<body', '<body class="poster-body"') };
}

/* ------------------------------------------------------------- order page */
function orderPage(lang) {
  const dict = DICT[lang];
  const otherDict = DICT[lang === 'en' ? 'hi' : 'en'];
  const isEn = lang === 'en';
  const root = isEn ? '../' : '../../';
  const L = links(lang, root, 'order');
  const o = dict.orderPage;
  const mapRows = o.map
    .map(
      (m) => `<tr>
                  <td class="cell cell-dir" data-label="${esc(o.mapColDirection)}"><span class="cell-label">${o.mapColDirection}</span><div class="cell-value"><strong>${m.direction}</strong></div></td>
                  <td class="cell cell-what" data-label="${esc(o.mapColWhat)}"><span class="cell-label">${o.mapColWhat}</span><div class="cell-value">${m.what}</div></td>
                  <td class="cell cell-where" data-label="${esc(o.mapColWhere)}"><span class="cell-label">${o.mapColWhere}</span><div class="cell-value"><span class="where-text">${m.where}</span> <a class="inline-link map-link" href="${m.href}">${o.mapOpen} ${ICONS.arrow}</a></div></td>
                </tr>`
    )
    .join('\n                ');
  const summary = isEn
    ? ''
    : `<div class="callout callout--summary">
          <p class="callout-title">${o.summaryTitle}</p>
          <ul class="summary-list">
            ${o.summary.map((s) => `<li>${s}</li>`).join('\n            ')}
          </ul>
          <p class="callout-fine">${o.summaryNote}</p>
        </div>`;

  const body = `
<a class="skip-link" href="#main">${dict.common.skip}</a>
${topbar(dict, L)}
${header({ lang, dict, otherDict, L, priceHref: `${L.record}#price-list`, anchors: false, page: 'order', inSub: true })}

<main id="main">
  <section class="order-hero">
    <div class="wrap">
      <nav class="crumbs" aria-label="${isEn ? 'Breadcrumb' : 'ब्रेडक्रंब'}">
        <a href="${L.record}">${o.crumbRecord}</a><span class="crumb-sep" aria-hidden="true">/</span><span aria-current="page">${o.crumbHere}</span>
      </nav>
      <p class="eyebrow order-eyebrow">${o.eyebrow} · ${dateNumeric(data.order.dateISO)}</p>
      <h1 class="display order-title">${o.title}</h1>
      <p class="lede order-lede">${o.lede}</p>
      <div class="btn-row order-actions">
        <button class="btn btn-dark" type="button" data-print>${ICONS.print} ${o.print}</button>
        <a class="btn btn-ghost" href="${L.record}">${o.back} ${ICONS.arrow}</a>
      </div>
    </div>
  </section>

  <div class="print-only order-print-head">
    <p class="oph-title">${o.printHeader}</p>
    <p class="oph-note">${o.note1} ${o.note2}</p>
  </div>

  <section class="section order-section">
    <div class="wrap order-grid">
      <aside class="order-aside" aria-label="${esc(o.noteTitle)}">
        <div class="callout callout--note">
          <p class="callout-title">${o.noteTitle}</p>
          <p>${o.note1}</p>
          <p>${o.note2}</p>
          <p>${o.note3}</p>
        </div>
        ${summary}
      </aside>

      <div class="order-body">
        <div class="map-block">
          <h2 class="order-h2">${o.mapTitle}</h2>
          <div class="table-wrap">
            <table class="data-table map-table">
              <caption class="sr-only">${o.mapTitle}</caption>
              <thead>
                <tr><th scope="col">${o.mapColDirection}</th><th scope="col">${o.mapColWhat}</th><th scope="col">${o.mapColWhere}</th></tr>
              </thead>
              <tbody>
                ${mapRows}
              </tbody>
            </table>
          </div>
        </div>

        <div class="transcript-block">
          <div class="transcript-head">
            <h2 class="order-h2">${o.transcriptTitle}</h2>
            <span class="lang-tag" lang="en">${o.transcriptLang}</span>
          </div>
          <p class="transcript-note">${o.transcriptNote}</p>
          <article class="transcript" lang="en" aria-label="UP FDA order dated 01 October 2026 — verbatim English transcript">
            ${transcriptHtml}
          </article>
          <p class="order-print-foot print-only">${o.printFooter}</p>
        </div>
      </div>
    </div>
  </section>
</main>

${footer({ lang, dict, L, anchors: false })}

<script src="${L.asset(`js/site.js?v=${versions.js}`)}" defer></script>
</body>
</html>
`;
  return { path: isEn ? 'order/index.html' : 'hi/order/index.html', html: head({ lang, dict, meta: dict.meta.order, L, page: 'order' }) + body };
}

/* ------------------------------------------------------------ root + 404 */
function rootRedirect() {
  return `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Awadh Hospital Pharmacy — public record</title>
  <meta name="description" content="Public pharmacy record of Awadh Hospital Pharmacy, Lucknow. Opening the public record…">
  <meta name="robots" content="noindex">
  <meta http-equiv="refresh" content="0; url=pharmacy/">
  <link rel="canonical" href="${data.site.canonicalRecordUrl}">
  <link rel="alternate" hreflang="en-IN" href="${data.site.canonicalRecordUrl}">
  <link rel="alternate" hreflang="hi" href="${data.site.origin}${data.site.basePath}hi/pharmacy/">
  <link rel="alternate" hreflang="x-default" href="${data.site.canonicalRecordUrl}">
  <link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
  <style>
    html{background:#f4f0e7;color:#111118;font-family:Georgia,'Times New Roman',serif}
    body{margin:0;min-height:100vh;display:grid;place-items:center;padding:32px;text-align:center}
    a{color:#111118}
    p{font-size:22px;line-height:1.3;max-width:28ch;margin:0 auto}
  </style>
  <script>location.replace('pharmacy/' + location.hash);</script>
</head>
<body>
  <main>
    <p>Opening the public record… <a href="pharmacy/">Awadh Hospital Pharmacy — public record</a></p>
  </main>
</body>
</html>
`;
}

function notFoundPage() {
  const lang = 'en';
  const dict = DICT[lang];
  const otherDict = DICT.hi;
  const base = data.site.basePath; // absolute on production, e.g. /design9/
  const L = links(lang, base, 'notfound');
  const n = dict.notFound;
  const body = `
<a class="skip-link" href="#main">${dict.common.skip}</a>
${topbar(dict, L)}
${header({ lang, dict, otherDict, L, priceHref: `${base}pharmacy/#price-list`, anchors: false, page: '404' })}
<main id="main" class="notfound">
  <div class="wrap">
    <p class="eyebrow">404</p>
    <h1 class="display notfound-title">${n.title}</h1>
    <p class="lede">${n.body}</p>
    <div class="btn-row">
      <a class="btn btn-dark" href="${base}pharmacy/">${n.cta} ${ICONS.arrow}</a>
      <a class="btn btn-ghost" href="${base}pharmacy/#price-list">${dict.nav.price} ${ICONS.arrow}</a>
    </div>
  </div>
</main>
${footer({ lang, dict, L: { ...L, record: `${base}pharmacy/` }, anchors: false })}
<script src="${base}assets/js/site.js?v=${versions.js}" defer></script>
</body>
</html>
`;
  return { path: '404.html', html: head({ lang, dict, meta: dict.meta.notFound, L, page: 'notfound' }) + body };
}

/* ------------------------------------------------------------------ build */
const pages = [recordPage('en'), recordPage('hi'), posterPage('en'), posterPage('hi'), orderPage('en'), orderPage('hi')];

// Keep the root redirect's relative paths correct (root uses no prefix).
const outputs = new Map();
outputs.set('index.html', rootRedirect());
for (const p of pages) outputs.set(p.path, p.html);
// 404 is emitted with absolute /design9/ links, so bypass links() root for asset().
const nf = notFoundPage();
// links() with root=basePath already prefixes asset paths; fix the duplicate base inside canonical only.
outputs.set(nf.path, nf.html);
outputs.set('.nojekyll', '');

for (const [rel, content] of outputs) {
  const abs = join(ROOT, rel);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, content, 'utf8');
  console.log(`  wrote ${rel} (${(Buffer.byteLength(content) / 1024).toFixed(1)} kB)`);
}

// Sanity checks: counts and single h1 per generated HTML page.
const stats = {
  stock: data.stock.items.length,
  stockIn: data.stock.items.filter((s) => s.status === 'in').length,
  stockLow: data.stock.items.filter((s) => s.status === 'low').length,
  stockOut: data.stock.items.filter((s) => s.status === 'out').length,
  prices: data.prices.items.length
};
for (const [rel, content] of outputs) {
  if (!rel.endsWith('.html') || rel === 'index.html') continue;
  const h1 = (content.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) throw new Error(`${rel}: expected exactly one <h1>, found ${h1}`);
}
console.log('  counts:', JSON.stringify(stats));
console.log(`Built ${outputs.size} files.`);
