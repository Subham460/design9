# Awadh Hospital Pharmacy — public record

A static, login-free public-record website for **Awadh Hospital Pharmacy**, a *fictional demonstration pharmacy* in Lucknow, Uttar Pradesh, built to show how a retail/hospital pharmacy can meet the UP FDA directions dated 01 October 2026 (DPCO paragraph 25 and Directions 1–4).

- **Live site:** https://subham460.github.io/design9/
- **Canonical public record (QR target):** https://subham460.github.io/design9/pharmacy/
- **Repository:** https://github.com/Subham460/design9

> **Demonstration record.** Awadh Hospital Pharmacy, its licence numbers, pharmacists, registration numbers, stock, prices and contact details are fictional sample data. This is not a real pharmacy record and has no affiliation with the Uttar Pradesh Food Safety & Drug Administration (UP FDA) or any government body. The order text is a reference transcript; the signed original prevails.

---

## Page map

| Page | English | Hindi | Notes |
|------|---------|-------|-------|
| Public record | [`/pharmacy/`](https://subham460.github.io/design9/pharmacy/) | [`/hi/pharmacy/`](https://subham460.github.io/design9/hi/pharmacy/) | Licence, pharmacists, weekly stock, hospital price list, poster, corrections, contact |
| Counter poster | [`/poster/`](https://subham460.github.io/design9/poster/) | [`/hi/poster/`](https://subham460.github.io/design9/hi/poster/) | A4 portrait poster with QR, printable to one page |
| Order transcript | [`/order/`](https://subham460.github.io/design9/order/) | [`/hi/order/`](https://subham460.github.io/design9/hi/order/) | Verbatim English order; surrounding labels localised |
| Root | `/` | — | Meta-refresh + `location.replace` redirect to `/pharmacy/` |

Section anchors on the record: `#licence`, `#pharmacists`, `#stock`, `#price-list`, `#poster`, `#corrections`. Language links keep the page and the anchor (`data-keep-hash`).

Other files: `404.html` (static Git Pages 404 pointing back to the record), `.nojekyll`, `assets/img/qr-pharmacy.svg` / `.png`, `assets/img/poster-preview-{en,hi}.webp`, `assets/downloads/awadh-counter-poster-a4-{en,hi}.pdf`, self-hosted fonts in `assets/fonts/`.

---

## Requirements → where to look

| Requirement | Where it is satisfied |
|-------------|-----------------------|
| **R1 — Public, login-free record** | Plain static HTML/CSS/JS, no login, no cookies, no analytics, no third-party requests; root `/` redirects to `/pharmacy/`; `404.html`. |
| **R2 — Licence details immediately visible** | `#licence` / `#licence-card` in the first viewport at 1440×900 and 390×844: name as on licence, holder, Forms 20 / 21 / 20F numbers, full licensed premises address. |
| **R3 — All pharmacists** | `#pharmacists`: two `.pharm-card` entries with photos, names, roles, full State Pharmacy Council registration numbers and consent recording dates. |
| **R4 — Weekly stock** | `#stock`: last-updated day + date, next-refresh day + date and weekly cadence, 28 items (20 In stock / 6 Low stock / 2 Out of stock) with **text** status, indicative notice + phone, search and status filters, empty state, reset. |
| **R5 — Dated, regularly updated** | Every date comes from `assets/js/data.js` and is rendered by `scripts/build.mjs`; stock updates are dated in the section and in the page meta; corrections copy invites calls to confirm stock before travelling. |
| **R6 — Hospital price list** | `#price-list`: exact five columns (Manufacturer name · Brand name · Generic drug name · PTR: Price to Retail (Hospital) · PTC: Price to Consumer), PTR/PTC definitions quoted from the order, effective date, 20 rows, INR with 2 decimals and Indian grouping, labelled mobile cards with labels present in the DOM. |
| **R7 — Counter URL + QR + poster** | `/poster/` and `/hi/poster/`: A4 poster with QR (`assets/img/qr-pharmacy.svg` / `.png`), full URL, name, licence numbers, address, phone, "what you can check" list, print button and prebuilt 1-page PDFs in `assets/downloads/`. |
| **R8 — Corrections contact** | `#corrections` on the record, the footer, and every poster: `tel:+919000000000`, hours, email and WhatsApp placeholders, labelled as demo placeholders. |
| **R9 — Demo integrity** | "Demonstration record" badge and bar on the record; fictional/sample notices beside stock, price list, poster and footer; placeholder contacts; illustrative photo labels; order page disclaimer. Details below. |
| **R10 — Hindi (Devanagari) support** | Full Hindi dictionaries (`src/i18n/hi.mjs`), `/hi/…` pages with `<html lang="hi">`, Devanagari fonts self-hosted, language switch preserving page + anchor, `hreflang` alternates, Hindi poster and PDF. Automated QA checks P0 strings and counts in both languages. |

The original brief lives in the spec repository: <https://github.com/Subham460/up-pharmacy-requirements> (acceptance checklist copied to [`docs/acceptance-checklist.md`](docs/acceptance-checklist.md)).

---

## Demo disclosures, sample data and placeholders

- **Pharmacy, licences, people, stock and prices are fictional.** Licence numbers `LKO/20/2026/01847`, `LKO/21/2026/01848`, `LKO/20F/2026/01849` and pharmacist registrations `UP/SPC/2014/04821`, `UP/SPC/2018/11276` are invented for the demo. Stock items (20 In, 6 Low, 2 Out) and the 20 price-list rows are sample data in `assets/js/data.js`, not an offer.
- **Placeholder contacts** (documented and labelled "Demo placeholder" in the UI):

  | Channel | Placeholder | Where |
  |---------|-------------|-------|
  | Phone / corrections | `+91 90000 00000` (`tel:+919000000000`) | Record corrections block, footer, posters, PDFs |
  | Email | `records@awadhpharmacy.in` | Corrections block, footer |
  | WhatsApp | `https://wa.me/919000000000` | Corrections block |

- **Pharmacist photographs** are licensed stock-style portraits, converted to a warm duotone WebP; they do not depict the named (fictional) individuals. The page and README label them as illustrative. In a real deployment, publish a photo only with recorded written consent and replace these files.
- **Dates:** last stock update Monday 28 December 2026, next refresh Monday 04 January 2027, price list effective 01 December 2026, poster version `v1.0 · 30 Dec 2026`. All are data fields in `assets/js/data.js`; the build does not invent dates.
- **Order transcript:** `src/order-transcript.mjs` is a verbatim English transcript of the order supplied with the brief, marked as a convenience/reference transcript; the page states the signed original prevails and that it is not a Government of Uttar Pradesh publication.

---

## Design system

The visual language follows the **André Cândido** editorial style: cream paper (`#f4f0e7`), ink black (`#111118`), soft card paper (`#fffdf8`), a display serif (Playfair Display) for headlines, a humanist sans (DM Sans) for UI/body, and a single yellow highlighter (`#fef199`) reserved for the dark footer and the counter poster. Radii follow the brief (card 8, button 24, pill 80, heading 150, image 800), small caps are tracked `0.107em`, and the display headline is 48px+ on desktop.

Tokens live at the top of `assets/css/site.css`; poster-specific rules live in `assets/css/poster.css`.

**Design deviations / substitutions**

- The brief's named commercial fonts (if any) are substituted with self-hosted **SIL OFL** fonts: Playfair Display (display serif), DM Sans (UI sans), Noto Sans Devanagari (Devanagari UI, includes the ₹ glyph) and Noto Serif Devanagari (Devanagari display). Fonts are subset to Latin/Devanagari and served from `assets/fonts/` with `font-display: swap`; no third-party font/CDN request is made.
- Animations are limited to a safe reveal (content is fully visible without JS and in `prefers-reduced-motion`), a ticker and a badge; none hides content.
- On print, the poster page is exactly one A4 page and the order transcript prints as clean A4 pages with site chrome, language switch, skip link and the on-screen "where each direction lives" mapping hidden. Order pages and record layouts use `@media screen` for breakpoint rules so print layout is unaffected.

**Accessibility:** no known contrast exceptions. Text/background pairs meet WCAG 2.2 AA (4.5:1 normal, 3:1 large); the poster's phone number is light on the dark block in print (checked in the PDF). `scripts/qa.mjs` runs axe-core (WCAG 2.0/2.1/2.2 A+AA and best-practice) on all six pages at 1440 and 390 with animations frozen; the current run reports zero violations. If you change colours, rerun it.

---

## Repository layout

```text
index.html, 404.html, .nojekyll     built output + hosting marker
pharmacy/, hi/, poster/, order/     built output (generated by scripts/build.mjs)
assets/css/site.css, poster.css     styles
assets/js/data.js                   single source of truth for content/data (UMD)
assets/js/site.js                   menu, search/filter, print, language hash, reveal, poster scale
assets/fonts/*.woff2                self-hosted OFL fonts
assets/img/                         QR, pharmacist photos, poster previews, favicon
assets/downloads/                   prebuilt A4 poster PDFs (EN + HI)
src/i18n/en.mjs, hi.mjs             English and Hindi dictionaries
src/order-transcript.mjs            verbatim English order HTML
src/asset-versions.json             cache-busting versions for CSS/JS
scripts/build.mjs                   static generator (no framework)
scripts/generate_qr.py              QR (segno, error H) → SVG + PNG
scripts/make-assets.mjs             poster PDFs, previews, order print proofs (Playwright)
scripts/encode_previews.py          PNG → WebP previews
scripts/verify-assets.py            QR decode, PDF page/geometry/text checks
scripts/qa.mjs                      Playwright + axe QA suite
docs/acceptance-checklist.md        copied release checklist
```

### Regenerating

Requires Node 20+, Python 3 with `segno`, `zxing-cpp`, `pymupdf`, `Pillow`; and for the browser steps Playwright + Chromium (plus `axe-core` for QA).

```bash
# 1. Edit content in assets/js/data.js or src/i18n/{en,hi}.mjs / src/order-transcript.mjs
node scripts/build.mjs                     # writes index.html + all sub-pages + 404.html
# 2. If the poster, dates or contact details changed, rebuild derived assets:
node scripts/make-assets.mjs               # needs Playwright: PDFs, previews, QA print proofs
python3 scripts/verify-assets.py           # QR decode, A4/pages, footer/phone colour, print proofs
# 3. Run QA against a local static server (the script starts its own on :4173)
npm install && npx playwright install chromium
npm run qa
# Production smoke + axe:
npm run qa:live
```

`make-assets.mjs` expects a static server on `http://127.0.0.1:4173` (start `python3 -m http.server 4173 --bind 127.0.0.1` first). It writes poster screenshots and order print proofs to `/tmp/awadh-poster-shots/`, and PDFs/previews into `assets/downloads/` and `assets/img/`. `scripts/encode_previews.py` is called by it (or run directly on the PNGs).

### If the canonical URL changes

1. Edit `site.canonicalRecordUrl` (and any poster URL text) in `assets/js/data.js`.
2. `python3 scripts/generate_qr.py` — regenerates `assets/img/qr-pharmacy.svg` and `.png` from the new URL (error correction H, dark `#111118`, quiet zone).
3. `node scripts/build.mjs` — updates the printed URL lines on the posters and meta/canonical/hreflang tags.
4. `node scripts/make-assets.mjs` — regenerates both poster PDFs and both previews.
5. `python3 scripts/verify-assets.py` — confirms the PNG, SVG, previews and both PDFs decode to the new URL and are 1-page A4.
6. Keep an HTML redirect at the old URL if anything was already printed.

---

## Deployment

GitHub Pages serves the repository root of the **`gh-pages`** branch; `main` is the source of truth and `gh-pages` is a mirror of `main`. `.nojekyll` is committed so files are served verbatim.

```bash
git push origin main
git push origin main:gh-pages
```

Pages is enabled on the repository (`build_type: legacy`, source `gh-pages /`). After pushing, check:

```bash
gh api repos/Subham460/design9/pages --jq '{status,source}'
# → {"status":"built","source":{"branch":"gh-pages","path":"/"}}
```

The site has no build step at deploy time: generated HTML, CSS, JS, fonts, images and PDFs are committed.

---

## QA evidence (latest runs)

- `node scripts/qa.mjs` — 2,800 checks, 0 failures, 0 warnings (width sweep 6 pages × 10 widths 320–1440; root redirect; above-the-fold licence card at 1440×900 and 390×844 in both languages; mobile menu; stock/price search, chips 20/6/2, empty states, reset; language switch preserves page + anchor on all six crossings; canonical/hreflang/og; print buttons; reduced motion; no-JS tables; 221 internal link/anchor/asset references; axe-core clean at 1440 and 390 on every page).
- `python3 scripts/verify-assets.py` — 102 checks, 0 failures: PNG/SVG QR, both previews, both PDFs and both /poster/ screen renders decode to `https://subham460.github.io/design9/pharmacy/`; each PDF is 1 page, A4 portrait, text inside page bounds, phone light on dark, fonts embedded; order print proofs are 3 A4 pages each with chrome hidden and header/footer present.
- `node scripts/qa.mjs --url https://subham460.github.io/design9` — **2,812 checks, 0 failures, 0 warnings** against the live GitHub Pages deployment (245 internal references; axe clean at 1440 and 390 on all six pages); Pages source `gh-pages /`, build status `built`.
- **Production assets:** the live `qr-pharmacy.svg/.png`, both poster previews, both prebuilt PDFs and both `/poster/` pages decode to `https://subham460.github.io/design9/pharmacy/`; live files are byte-identical to the committed copies in `assets/`. All page, asset, font, PDF and QR URLs return 200; an unknown path returns 404.
- Sign-off and the remaining manual checks (private-window view, visual PDF inspection) are recorded in [`docs/acceptance-checklist.md`](docs/acceptance-checklist.md).

## Credits and licences

- Fonts: **Playfair Display**, **DM Sans**, **Noto Sans Devanagari**, **Noto Serif Devanagari** — SIL Open Font License 1.1 (see the font projects on Google Fonts / GitHub for full OFL texts).
- QR encoding: [segno](https://github.com/heuer/segno) (BSD); QR verification: [zxing-cpp](https://github.com/zxing-cpp/zxing-cpp) (Apache-2.0); PDF checks: [PyMuPDF](https://github.com/pymupdf/PyMuPDF) (AGPL/Commercial — tooling only, not shipped); browser QA: Playwright (Apache-2.0), axe-core (MPL-2.0).
- Demo site content and code: prepared for the project owner; no government emblem or affiliation is claimed.
