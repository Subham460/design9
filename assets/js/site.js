/* ==========================================================================
   Awadh Hospital Pharmacy — public record behaviour
   Progressive enhancement only: menu, hash-preserving language links,
   stock/price search + filters, reveal on scroll, print buttons, poster fit.
   No tracking, no storage, no third-party calls.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };

  /* ------------------------------------------------------------ mobile menu */
  var toggle = $('[data-menu-toggle]');
  var menu = doc.getElementById('mobile-menu');
  var header = $('.site-header');

  function menuIsOpen() { return !!menu && !menu.hidden; }
  function setMenu(open, restoreFocus) {
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    var label = open ? toggle.getAttribute('data-label-close') : toggle.getAttribute('data-label-open');
    if (label) toggle.setAttribute('aria-label', label);
    menu.hidden = !open;
    if (!open && restoreFocus) toggle.focus();
  }
  if (toggle && menu) {
    toggle.addEventListener('click', function () { setMenu(!menuIsOpen(), false); });
    menu.addEventListener('click', function (e) {
      var link = e.target.closest ? e.target.closest('a') : null;
      if (link) setMenu(false, false);
    });
    doc.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && menuIsOpen()) {
        setMenu(false, true);
      }
    });
    doc.addEventListener('click', function (e) {
      if (!menuIsOpen()) return;
      if (header && !header.contains(e.target)) setMenu(false, false);
    });
    var desktop = window.matchMedia('(min-width: 1280px)');
    var onChange = function (ev) { if (ev.matches) setMenu(false, false); };
    if (desktop.addEventListener) desktop.addEventListener('change', onChange);
    else if (desktop.addListener) desktop.addListener(onChange);
  }

  /* --------------------------------------- language links keep the anchor */
  function syncLangLinks() {
    var hash = window.location.hash || '';
    $$('a[data-keep-hash]').forEach(function (a) {
      var raw = a.getAttribute('href') || '';
      if (raw === '' || raw === '#') return;
      var base = raw.split('#')[0];
      a.setAttribute('href', base + hash);
    });
  }
  syncLangLinks();
  window.addEventListener('hashchange', syncLangLinks);

  /* --------------------------------------------------- stock/price filters */
  function fmt(str, vars) {
    return String(str).replace(/\{(\w+)\}/g, function (_, k) { return vars[k] == null ? '' : vars[k]; });
  }

  $$('[data-filter-root]').forEach(function (root) {
    var rows = $$('[data-row]', root);
    var search = $('[data-search]', root);
    var buttons = $$('[data-filter-btn]', root);
    var countEl = $('[data-filter-count]', root);
    var empty = $('[data-empty]', root);
    var resets = $$('[data-reset]', root);
    var tplAll = root.getAttribute('data-count-template') || '{shown} / {total}';
    var tplOne = root.getAttribute('data-count-one-template') || tplAll;
    var total = rows.length;
    var status = 'all';

    function apply() {
      var query = (search && search.value ? search.value : '').trim().toLowerCase().split(/\s+/).filter(Boolean);
      var shown = 0;
      rows.forEach(function (row) {
        var text = row.getAttribute('data-searchtext') || '';
        var matchesQuery = query.every(function (term) { return text.indexOf(term) !== -1; });
        var matchesStatus = status === 'all' || row.getAttribute('data-status') === status;
        var visible = matchesQuery && matchesStatus;
        row.hidden = !visible;
        if (visible) shown += 1;
      });
      var filtered = query.length > 0 || status !== 'all';
      if (countEl) countEl.textContent = fmt(shown === 1 ? tplOne : tplAll, { shown: shown, total: total });
      if (empty) empty.hidden = shown !== 0;
      resets.forEach(function (b) { b.hidden = !filtered; });
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-filter-btn') === status ? 'true' : 'false');
      });
    }

    if (search) {
      search.addEventListener('input', apply);
      search.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' || e.key === 'Esc') {
          if (search.value) {
            search.value = '';
            apply();
            e.preventDefault();
            e.stopPropagation();
          }
        }
      });
    }
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        status = btn.getAttribute('data-filter-btn') || 'all';
        apply();
      });
    });
    resets.forEach(function (btn) {
      btn.addEventListener('click', function () {
        status = 'all';
        if (search) search.value = '';
        apply();
        if (search) search.focus();
      });
    });
    apply();
  });

  /* ----------------------------------------------------------- print button */
  $$('[data-print]').forEach(function (btn) {
    btn.addEventListener('click', function () { window.print(); });
  });
  window.addEventListener('beforeprint', function () {
    $$('.reveal').forEach(function (el) { el.classList.add('is-visible'); });
  });

  /* -------------------------------------------------------- reveal on scroll */
  var reveals = $$('.reveal');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reveals.length) {
    /* nothing to do */
  } else if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -5% 0px', threshold: 0.03 });
    reveals.forEach(function (el) { io.observe(el); });
    /* Safety net: never leave content hidden if the observer misbehaves. */
    window.setTimeout(function () {
      reveals.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 1.5) el.classList.add('is-visible');
      });
    }, 1600);
  }

  /* -------------------------------------------------------- poster fit-to-width */
  var pwrap = $('.poster-wrap');
  var poster = doc.getElementById('poster-sheet');
  if (pwrap && poster) {
    var fit = function () {
      var avail = pwrap.clientWidth;
      var natural = poster.offsetWidth;
      if (!avail || !natural) return;
      var scale = Math.min(1, avail / natural);
      poster.style.transform = scale < 0.999 ? 'scale(' + scale + ')' : 'none';
    };
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('load', fit);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(fit);
  }
})();
