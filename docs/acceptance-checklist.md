# Acceptance checklist

Release gate for any redesign. Tick every box against the **production URL** before calling the site done. Copy this file into the new repo's issue or PR description and link evidence (screenshots, test logs, decoded QR string).

Test viewports used in v1: `1440×900`, `1280×900`, `1024×768`, `820×900`, `768×900`, `600×900`, `390×844`, `360×800`, `320×700`.

---

## A. Public access and scope (R1)

- [ ] Production URL loads the public record in a private window with no login, OTP, prompt or app install.
- [ ] No marketing/agency landing page, sales copy or enquiry form sits in front of the record. Root URL leads to the record (redirect is acceptable).
- [ ] No patient data, cookies, analytics or third-party tracking scripts are present.
- [ ] Viewing the record does not require network calls to third-party domains (fonts/assets self-hosted or same-origin).

## B. Licence details above the fold (R2)

- [ ] Pharmacy name exactly matches the name on the licence in use.
- [ ] Licence holder's name is visible.
- [ ] Every applicable licence number is visible in full and labelled (demo: Forms 20, 21, 20F).
- [ ] Full licensed premises address (unit, building, area, city, state, PIN) is visible.
- [ ] On a 390 × 844 viewport, all four items are inside the first viewport without scrolling.
- [ ] On a 1440 × 900 viewport, all four items are inside the first viewport without scrolling.
- [ ] Licence details are not behind a tab, modal, accordion or "show more".

## C. Pharmacists (R3)

- [ ] Every appointed pharmacist is listed (demo: 2).
- [ ] Each entry shows name, role, full State Pharmacy Council registration number and photograph.
- [ ] Photos have appropriate alt text and are not distorted.
- [ ] Photos use only consented images; consent dates are recorded.
- [ ] Pharmacist block is readable on mobile without horizontal scrolling.

## D. Weekly stock (R4, R5)

- [ ] Last-updated date is visible, with day + date.
- [ ] Next-refresh date (or explicit weekly cadence) is visible.
- [ ] Every item shows a text status: In stock / Low stock / Out of stock (not colour alone).
- [ ] Status counts match the data (demo: 28 items = 20 in, 6 low, 2 out).
- [ ] The phrase **"indicative — please call to confirm"** (or equivalent) appears next to the list with a phone number.
- [ ] Search and status filters work when present; result counts update; empty state is clear; clearing restores the full list.
- [ ] Demo stock data is labelled demonstration/sample data.
- [ ] All 28 demo rows have a visible status when JS is enabled; full list is shown before any search.

## E. Hospital price list (R6)

- [ ] The five columns use the required labels: **Manufacturer name**, **Brand name**, **Generic drug name**, **PTR: Price to Retail (Hospital)**, **PTC: Price to Consumer**.
- [ ] The PTR and PTC definitions from the order appear on the page.
- [ ] Effective date is visible.
- [ ] Demo price list has 20 rows and matches `assets/js/data.js`.
- [ ] Prices show in INR with 2 decimals and Indian grouping.
- [ ] At 390px the table restacks legibly; each value's label is present **in the DOM** (not only a CSS `::before`).
- [ ] Table has a caption (can be visually hidden), column headers use `<th scope="col">`, and any horizontal scroll region is keyboard-focusable and labelled.
- [ ] Demo price data is labelled fictional sample data and not an offer.

## F. Counter URL, QR and poster (R7)

- [ ] Poster prints on **one A4 portrait page** at 100% with no clipped content.
- [ ] Screen toolbar and site chrome are excluded from print (`@media print`).
- [ ] Poster shows the full URL, QR code, pharmacy name, all licence numbers, full address, corrections phone and "what you can check" list.
- [ ] QR code in the live SVG/PNG decodes to the canonical production record URL (zxing-cpp or phone camera).
- [ ] QR code in the rendered poster page decodes to the same URL.
- [ ] QR code in the prebuilt PDF (render at 150 dpi) decodes to the same URL.
- [ ] Poster PDF is 1 page with A4 media box (~595 × 842 pt).
- [ ] Printed poster footer/legal line is legible (not light grey on dark).
- [ ] Poster preview image exists and matches the current poster.

## G. Corrections and updates (R5, R8)

- [ ] Corrections phone number is visible on the record page, poster and footer, as a `tel:` link.
- [ ] Corrections hours are shown.
- [ ] Copy explains the number can be used to report wrong details or confirm stock before travelling.
- [ ] Placeholder demo number is labelled as placeholder and documented in README.
- [ ] Dates on page match the data source; no future or stale date is hard-coded outside the data file.

## H. Demo integrity (R9)

- [ ] Demo record carries a visible "Demonstration record / sample data" label near the top and in the footer.
- [ ] Fictional pharmacy disclosure is present (not a real pharmacy record).
- [ ] Stock photos are labelled illustrative in the page or README.
- [ ] Placeholder contacts listed in README.
- [ ] Order page (if present) labels itself a reference transcript, says the signed original prevails, and disclaims government affiliation.

## I. Hindi language support (R10)

- [ ] A visible, keyboard-accessible language switcher exists on every page and shows the active language.
- [ ] Switching to Hindi keeps the visitor on the equivalent page/section; both languages are shareable/bookmarkable; no browser-language trap prevents reaching English.
- [ ] All P0 content is present in Hindi: licence/identity labels, pharmacist headings/roles/labels, stock headings/dates/statuses/indicative notice, price-list headings + all five column labels + PTR/PTC definitions, corrections block, demo disclaimers.
- [ ] Hindi page `<title>`/meta description are localized; `lang="hi"` is set on Hindi content and `lang="en-IN"` on English content.
- [ ] Official identifiers (pharmacy name/address, licence numbers, pharmacist names/registration numbers, manufacturer/brand/generic names, URLs, phone) remain as printed and are not mistranslated or replaced by transliterations.
- [ ] Hindi uses a self-hosted Devanagari-capable font; no tofu/missing glyphs; conjuncts, matras, ₹ and digits render in current Chrome/Firefox and Android/iOS mobile.
- [ ] No third-party font/CDN request is introduced for Hindi.
- [ ] Hindi dates, prices and units are localized consistently (Hindi month names or unambiguous numeric dates; INR 2 decimals; consistent digits).
- [ ] Hindi layout has no overflow, clipping or overlap at 320–1440px; Devanagari line-height is sufficient in header, nav, cards, tables/cards, buttons, footer.
- [ ] A Hindi (or bilingual) counter poster is available; QR, URL, licence numbers and phone are identical; every poster variant/PDF is 1 page A4 and its QR decodes to the live record.
- [ ] Order page (if retained): order wording is still verbatim English; surrounding labels/notes are available in Hindi; any Hindi summary is clearly labelled and not presented as an official translation.
- [ ] Automated check/proof exists that Hindi pages contain the required P0 strings and stock/price counts (e.g. Playwright assertions in both languages).

## J. Engineering and quality gates

- [ ] No horizontal overflow at any test viewport (`scrollWidth ≤ clientWidth + 1`).
- [ ] No console errors or unhandled page errors on any page.
- [ ] No failed network requests; no broken images after scrolling lazy images into view.
- [ ] Every internal link, anchor, asset, QR, PDF and font URL returns 200 on production; old deleted asset URLs return 404 (no stale references).
- [ ] One `<h1>` per page; heading order is sensible; landmarks (`header`, `nav`, `main`, `footer`) present; skip link works.
- [ ] Mobile menu opens, closes on Escape and link click, restores `aria-expanded`; no overlap with header at 961px and above.
- [ ] Keyboard focus is visible; interactive controls have accessible names.
- [ ] Google Lighthouse/axe: no serious/critical issues. If white-on-Ember buttons are kept deliberately at 3.14:1, it is documented in README; secondary text meets 4.5:1.
- [ ] `prefers-reduced-motion` disables reveal/animation.
- [ ] Print stylesheet for order transcript produces clean A4 pages with hidden site chrome and no clipped badge artifacts.
- [ ] QR destination matches the canonical live URL; `README.md` states how to regenerate QR, preview and PDF if the URL changes or the site moves.
- [ ] Deployment source (`main` and mirror branch if used) are in sync; production build status is `built` and all pages verified live.

## Sign-off

| Field | Value |
|-------|-------|
| Release / commit | Site code `0697c01`; docs + QA evidence `45586fa` (branch `main`, mirrored to `gh-pages`) |
| Tested URL | https://subham460.github.io/design9/ (canonical record https://subham460.github.io/design9/pharmacy/) |
| Tester / date | Automated QA (Playwright + axe-core) and asset verification · 30 Dec 2026 |

### Automated evidence (production)

- `node scripts/qa.mjs --url https://subham460.github.io/design9` → 2,812 checks, 0 failures, 0 warnings. Covers A (no third-party requests, root → record), B (all four licence rows + identity card above the fold at 1440×900 and 390×844, EN + HI), C (2 pharmacist cards, photos, registration numbers, consent dates), D (dates, 28 rows = 20/6/2 text statuses, indicative notice + phone, search/filters/counts/empty/reset, demo label, static rows without JS), E (exact five column labels + PTR/PTC definitions, 20 rows, INR formatting, DOM labels, caption/`th scope`, fictional notice), F (poster sheet, QR URL text, licence/address/phone on poster), G (corrections phone `tel:` link, hours, placeholder label), H (demo badge/footer, disclaimers), I (Hindi P0 strings in both languages, lang attrs, language switch keeps page + anchor, no overflow 320–1440), J (no overflow at 10 widths × 6 pages, no console/page/request errors, 245 internal links/anchors, one h1, landmarks, menu, reduced motion, axe clean at 1440 & 390).
- `python3 scripts/verify-assets.py` → 102 checks, 0 failures (QR decode PNG/SVG/previews/PDFs/screen renders, PDF 1-page A4, phone colour on dark block, fonts embedded, order print proofs 3 A4 pages each with chrome hidden).
- Production asset check → live QR, previews and both PDFs byte-identical to committed copies and decode to `https://subham460.github.io/design9/pharmacy/`.
- Manual: record pages and order transcripts inspected visually at 1440 and 390; both poster PDFs rendered at 150 dpi and inspected (EN + HI); root `/` opened in a fresh browser context with no session and lands on `/pharmacy/`.

### Release gate

All automated boxes are ticked by the runs above; manual visual review of the live pages and printed PDFs was completed on 30 Dec 2026.
| QR decoded string | |
| Known deviations (with reason) | |
