/* LoanIQ Application Controller:
   - Full-screen interactive 3D Magazine Page-Curl integration (js/magazine.js)
   - Cinematic charcoal landing reveal sequence
   - Unified IntersectionObserver reveals + once-only count-up statistics
   - Warm white-to-charcoal scroll transition + headline scroll enlargement
   - Four-chapter application form (Personal, Financial, Credit, Property & Collateral)
   - Searchable history, side-by-side comparison, prediction explanation, PDF export
   - Custom editorial toasts, tooltips, keyboard shortcuts, and subtle desktop cursor */
(function (global) {
  'use strict';

  var D = global.LoanIQData;
  var C = global.LoanIQCharts;
  var stage = document.getElementById('router-stage');
  var navEl = document.getElementById('primary-nav');
  var navIndicator = document.getElementById('nav-indicator');
  var navToggle = document.getElementById('nav-toggle');
  var themeToggle = document.getElementById('theme-toggle');
  var shortcutsToggle = document.getElementById('shortcuts-toggle');
  var shortcutsModal = document.getElementById('shortcuts-modal');
  var shortcutsClose = document.getElementById('shortcuts-close');
  var metaReadout = document.getElementById('header-meta-readout');
  var threadEl = document.getElementById('transition-thread');
  var toastStack = document.getElementById('toast-stack');

  var hist = D.load('liq_hist', []);
  var th = Number(D.load('liq_th', 0.5));
  if (isNaN(th) || th < 0.1 || th > 0.9) th = 0.5;
  var themePref = D.load('liq_theme', 'light');
  var data = D.createDefaultData();
  var activePresetId = 'baseline';
  var activeChapter = 0;
  var selectedModelIdx = 0;
  var current = null;
  var activeRoute = '';
  var activeCarousel = null;
  var currentLayer = null;
  var revealObserver = null;
  var cleanupTimers = [];
  var introDone = false;

  /* History search / filter / sort / comparison state */
  var histSearch = '';
  var histFilter = 'all';
  var histSort = 'newest';
  var compareIndices = [];

  var ROUTE_ORDER = ['home', 'apply', 'result', 'history', 'overview', 'analytics', 'model', 'threshold', 'terms', 'privacy'];
  var NAV_SHORTCUT_KEYS = ['apply', 'history', 'overview', 'analytics', 'model', 'threshold'];

  function isReducedMotion() {
    return global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* Custom monochrome editorial toast notification system */
  function showToast(message) {
    if (!toastStack) return;
    var el = document.createElement('div');
    el.className = 'toast-item';
    el.textContent = message;
    toastStack.appendChild(el);
    global.requestAnimationFrame(function () {
      el.classList.add('is-in');
    });
    setTimeout(function () {
      el.classList.remove('is-in');
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 280);
    }, 2800);
  }

  /* Subtle desktop-only editorial crosshair cursor */
  function initEditorialCursor() {
    var cursor = document.getElementById('editorial-cursor');
    if (!cursor || isReducedMotion()) return;
    if (global.matchMedia && !global.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    var tx = -100, ty = -100, cx = -100, cy = -100;
    var visible = false;

    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        visible = true;
        cx = tx;
        cy = ty;
        cursor.classList.add('is-active');
      }
      var interactive = e.target.closest('a, button, input, select, .mag-hotspot, .archive-plate');
      cursor.classList.toggle('is-hover', Boolean(interactive));
    }, { passive: true });

    document.addEventListener('pointerleave', function () {
      visible = false;
      cursor.classList.remove('is-active');
    });

    function tick() {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      cursor.style.transform = 'translate3d(' + cx.toFixed(1) + 'px, ' + cy.toFixed(1) + 'px, 0)';
      global.requestAnimationFrame(tick);
    }
    global.requestAnimationFrame(tick);
  }

  /* Engraved banknote guilloche curves */
  function buildGuilloche() {
    var svg = document.getElementById('guilloche-bg');
    if (!svg) return;
    var art = '';
    [[1340, 820, 460, 16], [96, 120, 280, 9]].forEach(function (cfg) {
      var cx = cfg[0], cy = cfg[1], R = cfg[2], rings = cfg[3];
      for (var k = 0; k < rings; k++) {
        var d = '';
        for (var i = 0; i <= 360; i += 2) {
          var a = (i * Math.PI) / 180;
          var r = R - k * 18 + 26 * Math.sin(12 * a + k * 0.65);
          d += (i ? 'L' : 'M') + (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1);
        }
        art += '<path d="' + d + '"/>';
      }
    });
    svg.innerHTML = art;
  }

  function applyTheme(pref) {
    themePref = pref;
    D.save('liq_theme', pref);
    var resolved = pref;
    if (pref === 'auto') {
      resolved = global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', resolved);
  }

  function cycleTheme() {
    var order = ['light', 'dark', 'auto'];
    var next = order[(order.indexOf(themePref) + 1) % order.length];
    applyTheme(next);
    showToast('Theme set to ' + (next === 'light' ? 'Paper Light' : next === 'dark' ? 'Charcoal Dark' : 'System Auto'));
    if (activeRoute === 'threshold') {
      stage.querySelectorAll('[data-theme-choice]').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-theme-choice') === themePref);
      });
    }
  }

  function updateHeaderMeta() {
    if (metaReadout) {
      metaReadout.textContent = D.DATASET.labelled + ' ROWS · TH ' + th.toFixed(2);
    }
  }

  /* Shared persistent 3D physical folio sheet */
  var sheet3d = new global.LoanIQSheet3D();
  sheet3d.init();
  sheet3d.update(data, th, false);

  function tableHtml(headers, rows) {
    return (
      '<div class="table-wrap"><table><thead><tr>' +
      headers.map(function (h) { return '<th>' + h + '</th>'; }).join('') +
      '</tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr>' + r.map(function (cell) { return '<td>' + cell + '</td>'; }).join('') + '</tr>';
      }).join('') +
      '</tbody></table></div>'
    );
  }

  function presetStripHtml(dark) {
    return (
      '<div class="preset-strip" role="group" aria-label="Sample applicant profiles">' +
      D.PRESETS.map(function (p) {
        return (
          '<button type="button" class="preset-btn' + (dark ? ' preset-btn-dark' : '') + (activePresetId === p.id ? ' is-active' : '') + '" data-preset="' + p.id + '" data-tooltip="' + D.esc(p.note) + '">' +
          '<span>' + p.index + '</span>' +
          '<span>' + D.esc(p.label) + '</span>' +
          '</button>'
        );
      }).join('') +
      '</div>'
    );
  }

  function approvalMeterHtml(idPrefix, dark) {
    var p = D.score(data);
    var pct = Math.round(p * 100);
    return (
      '<div class="approval-meter-block' + (dark ? '' : ' approval-meter-light') + '">' +
      '<div class="approval-meter-head">' +
      '<span class="micro">Approval meter (th ' + Math.round(th * 100) + '%)</span>' +
      '<span class="approval-meter-pct" id="' + idPrefix + '-pct">' + pct + '%</span>' +
      '</div>' +
      '<div class="approval-meter-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '">' +
      '<i class="approval-meter-fill" id="' + idPrefix + '-fill" style="width:0%"></i>' +
      '<em class="approval-meter-cut" id="' + idPrefix + '-cut" style="left:' + (th * 100).toFixed(1) + '%" aria-hidden="true"></em>' +
      '</div>' +
      '</div>'
    );
  }

  var meterTimers = {};
  function triggerApprovalMeter(idPrefix, probability, threshold) {
    var fill = document.getElementById(idPrefix + '-fill');
    var pctEl = document.getElementById(idPrefix + '-pct');
    var cutEl = document.getElementById(idPrefix + '-cut');
    if (cutEl) cutEl.style.left = (threshold * 100).toFixed(1) + '%';
    if (!fill) return;

    var targetPct = Math.round(probability * 100);
    var track = fill.parentNode;
    if (track) track.setAttribute('aria-valuenow', String(targetPct));

    if (isReducedMotion()) {
      fill.style.transition = 'none';
      fill.style.width = (probability * 100).toFixed(2) + '%';
      if (pctEl) pctEl.textContent = targetPct + '%';
      return;
    }

    fill.style.transition = 'none';
    fill.style.width = '0%';
    void fill.offsetWidth;
    fill.style.transition = 'width 900ms cubic-bezier(0.22, 1, 0.36, 1)';
    global.requestAnimationFrame(function () {
      fill.style.width = (probability * 100).toFixed(2) + '%';
    });

    if (meterTimers[idPrefix]) global.cancelAnimationFrame(meterTimers[idPrefix]);
    if (pctEl) {
      var start = performance.now();
      var dur = 900;
      function step(now) {
        var t = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - t, 3);
        pctEl.textContent = Math.round(targetPct * eased) + '%';
        if (t < 1) meterTimers[idPrefix] = global.requestAnimationFrame(step);
      }
      meterTimers[idPrefix] = global.requestAnimationFrame(step);
    }
  }

  function positionNavIndicator() {
    if (!navEl || !navIndicator) return;
    var activeLink = navEl.querySelector('a[aria-current="page"]');
    if (!activeLink) {
      navIndicator.classList.remove('is-visible');
      return;
    }
    navIndicator.style.width = activeLink.offsetWidth + 'px';
    navIndicator.style.transform = 'translate3d(' + activeLink.offsetLeft + 'px, 0, 0)';
    navIndicator.classList.add('is-visible');
  }

  function renderNav(currentKey) {
    var links = D.ROUTES.filter(function (r) { return r.showInNav; }).map(function (r) {
      return '<a href="#' + r.key + '"' + (r.key === currentKey ? ' aria-current="page"' : '') + '>' + D.esc(r.label) + '</a>';
    }).join('');
    navEl.innerHTML = links + '<span class="nav-indicator" id="nav-indicator" aria-hidden="true"></span>';
    navIndicator = document.getElementById('nav-indicator');
    global.requestAnimationFrame(positionNavIndicator);
  }

  function renderFieldHtml(f, staggerMs) {
    var key = f[0], label = f[1], val = f[2];
    var stAttr = ' style="--stagger:' + staggerMs + 'ms"';
    if (Array.isArray(val)) {
      return (
        '<label class="field"' + stAttr + '>' + D.esc(label) +
        '<select name="' + key + '" required>' +
        val.map(function (opt) {
          return '<option value="' + D.esc(opt) + '"' + (String(data[key]) === String(opt) ? ' selected' : '') + '>' + D.esc(opt) + '</option>';
        }).join('') +
        '</select></label>'
      );
    }
    var min = key === 'Age' ? 18 : 0;
    var max = key === 'Credit' ? 900 : key === 'DTI' ? 1 : 100000000;
    var step = key === 'DTI' ? '0.01' : '1';
    return (
      '<label class="field"' + stAttr + '>' + D.esc(label) +
      '<input name="' + key + '" type="number" required min="' + min + '" max="' + max + '" step="' + step + '" value="' + D.esc(data[key]) + '">' +
      '</label>'
    );
  }

  function renderApplyChaptersHtml() {
    var navTabs = D.CHAPTERS.map(function (ch, idx) {
      return (
        '<button type="button" class="chapter-tab' + (idx === activeChapter ? ' is-active' : '') + '" data-chapter-tab="' + idx + '">' +
        '<span class="chapter-tab-idx">CHAPTER ' + ch.index + '</span>' +
        '<span class="chapter-tab-name">' + D.esc(ch.shortLabel) + '</span>' +
        '</button>'
      );
    }).join('');

    var panels = D.CHAPTERS.map(function (ch, idx) {
      var fieldsHtml = ch.fields.map(function (f, fi) { return renderFieldHtml(f, fi * 70); }).join('');
      var isLast = idx === D.CHAPTERS.length - 1;
      var isFirst = idx === 0;
      return (
        '<div class="chapter-panel' + (idx === activeChapter ? '' : ' is-hidden') + '" data-chapter-panel="' + idx + '">' +
        '<div class="chapter-header"><h2>' + D.esc(ch.title) + '</h2><span class="micro">' + ch.index + ' / 04 · ' + ch.fields.length + ' FIELDS</span></div>' +
        '<p class="chapter-desc">' + D.esc(ch.description) + '</p>' +
        '<div class="chapter-grid">' + fieldsHtml + '</div>' +
        '<div class="chapter-error" data-chapter-error="' + idx + '" aria-live="polite"></div>' +
        '<div class="chapter-footer">' +
        (isFirst
          ? '<a class="btn-link btn-link-light" href="#home">Return home</a>'
          : '<button type="button" class="btn btn-outline-light" data-chapter-prev><span class="material-symbols-sharp" aria-hidden="true">west</span>Previous chapter</button>') +
        (isLast
          ? '<button type="submit" class="btn btn-light" id="submit-app-btn"><span class="material-symbols-sharp" aria-hidden="true">calculate</span>Estimate approval</button>'
          : '<button type="button" class="btn btn-light" data-chapter-next>Continue to ' + D.esc(D.CHAPTERS[idx + 1].shortLabel) + '<span class="material-symbols-sharp" aria-hidden="true">east</span></button>') +
        '</div>' +
        '</div>'
      );
    }).join('');

    return (
      '<div class="chapter-nav" role="tablist" aria-label="Application chapters">' +
      navTabs +
      '<span class="chapter-indicator" id="chapter-indicator" style="transform:translate3d(' + (activeChapter * 100) + '%, 0, 0)" aria-hidden="true"></span>' +
      '</div>' +
      '<div class="chapter-stage">' + panels + '</div>'
    );
  }

  /* Filtered & sorted history rows */
  function getFilteredHistory() {
    var q = histSearch.trim().toLowerCase();
    var list = hist.map(function (h, origIdx) {
      return { h: h, idx: origIdx, ok: h.p >= th };
    }).filter(function (item) {
      if (histFilter === 'approved' && !item.ok) return false;
      if (histFilter === 'rejected' && item.ok) return false;
      if (!q) return true;
      var hay = [
        item.h.t,
        item.h.d.Amount,
        item.h.d.Credit,
        item.h.d.Purpose,
        item.h.d.Area,
        item.h.d.Employment,
        item.ok ? 'approved' : 'rejected'
      ].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    if (histSort === 'highest') {
      list.sort(function (a, b) { return b.h.p - a.h.p; });
    } else if (histSort === 'largest') {
      list.sort(function (a, b) { return (+b.h.d.Amount || 0) - (+a.h.d.Amount || 0); });
    }
    return list;
  }

  function renderComparisonPanelHtml() {
    if (!compareIndices.length) return '';
    var a = hist[compareIndices[0]];
    if (!a) return '';
    var b = compareIndices.length > 1 && hist[compareIndices[1]]
      ? hist[compareIndices[1]]
      : { d: D.createDefaultData(), p: D.score(D.createDefaultData()), t: 'Study Median' };

    var labelA = 'Profile A (' + a.t + ')';
    var labelB = compareIndices.length > 1 ? 'Profile B (' + b.t + ')' : 'Study Median (baseline)';

    var metrics = [
      ['Estimated probability', Math.round(a.p * 100) + '%', Math.round(b.p * 100) + '%', ((a.p - b.p) * 100).toFixed(1) + ' pts'],
      ['Threshold verdict', a.p >= th ? 'Approved' : 'Rejected', b.p >= th ? 'Approved' : 'Rejected', 'Cutoff ' + Math.round(th * 100) + '%'],
      ['Loan amount', D.money(a.d.Amount), D.money(b.d.Amount), D.money((+a.d.Amount || 0) - (+b.d.Amount || 0))],
      ['Monthly income (combined)', D.money((+a.d.Income || 0) + (+a.d.CoIncome || 0)), D.money((+b.d.Income || 0) + (+b.d.CoIncome || 0)), D.money(((+a.d.Income || 0) + (+a.d.CoIncome || 0)) - ((+b.d.Income || 0) + (+b.d.CoIncome || 0)))],
      ['Credit score', String(a.d.Credit), String(b.d.Credit), String((+a.d.Credit || 0) - (+b.d.Credit || 0))],
      ['Debt-to-income ratio', Number(a.d.DTI).toFixed(2), Number(b.d.DTI).toFixed(2), ((+a.d.DTI || 0) - (+b.d.DTI || 0)).toFixed(2)],
      ['Savings buffer', D.money(a.d.Savings), D.money(b.d.Savings), D.money((+a.d.Savings || 0) - (+b.d.Savings || 0))],
      ['Collateral value', D.money(a.d.Collateral), D.money(b.d.Collateral), D.money((+a.d.Collateral || 0) - (+b.d.Collateral || 0))],
      ['Existing loans', String(a.d.Existing), String(b.d.Existing), String((+a.d.Existing || 0) - (+b.d.Existing || 0))],
      ['Purpose / Area', a.d.Purpose + ' · ' + a.d.Area, b.d.Purpose + ' · ' + b.d.Area, '']
    ];

    return (
      '<div class="compare-panel" id="compare-panel">' +
      '<div class="compare-head">' +
      '<div><span class="micro">SIDE-BY-SIDE COMPARISON</span><h2 style="font-family:Newsreader,serif;font-weight:300;font-size:28px;margin-top:8px">Applicant delta ledger</h2></div>' +
      '<button type="button" class="btn-link" id="clear-compare">Clear comparison</button>' +
      '</div>' +
      tableHtml(['Metric', D.esc(labelA), D.esc(labelB), 'Difference'], metrics) +
      '</div>'
    );
  }

  function renderHistoryBodyHtml() {
    if (!hist.length) {
      return (
        '<div class="editorial-panel rv-card">' +
        '<p class="page-intro">No saved estimates in this browser yet. Submit an application to record its probability, search records, or compare profiles side by side.</p>' +
        '<div class="mt-24"><a class="btn" href="#apply"><span class="material-symbols-sharp" aria-hidden="true">add</span>New application</a></div>' +
        '</div>'
      );
    }

    var filtered = getFilteredHistory();
    var toolbar =
      '<div class="history-toolbar">' +
      '<div class="search-field">' +
      '<span class="material-symbols-sharp" aria-hidden="true">search</span>' +
      '<input id="hist-search" type="search" placeholder="Search amount, score, purpose..." value="' + D.esc(histSearch) + '" aria-label="Search saved applications">' +
      '</div>' +
      '<div class="preset-strip" role="group" aria-label="Filter history">' +
      ['all', 'approved', 'rejected'].map(function (f) {
        return '<button type="button" class="preset-btn' + (histFilter === f ? ' is-active' : '') + '" data-hist-filter="' + f + '">' + f.toUpperCase() + '</button>';
      }).join('') +
      '</div>' +
      '<label class="field" style="min-width:168px">Sort order<select id="hist-sort">' +
      '<option value="newest"' + (histSort === 'newest' ? ' selected' : '') + '>Newest first</option>' +
      '<option value="highest"' + (histSort === 'highest' ? ' selected' : '') + '>Highest odds</option>' +
      '<option value="largest"' + (histSort === 'largest' ? ' selected' : '') + '>Largest loan</option>' +
      '</select></label>' +
      '</div>';

    var rows = filtered.map(function (item) {
      var h = item.h;
      var i = item.idx;
      var isCmp = compareIndices.indexOf(i) !== -1;
      return [
        D.esc(h.t),
        D.money(h.d.Amount),
        D.esc(h.d.Credit),
        D.esc(h.d.Purpose),
        Math.round(h.p * 100) + '%',
        item.ok ? 'Approved' : 'Rejected',
        '<div class="row-actions">' +
        '<button type="button" class="btn-link" data-open="' + i + '">Open</button>' +
        '<button type="button" class="btn-link" data-compare="' + i + '">' + (isCmp ? 'Comparing' : 'Compare') + '</button>' +
        '<button type="button" class="btn-link" data-del-one="' + i + '">Remove</button>' +
        '</div>'
      ];
    });

    return (
      toolbar +
      (filtered.length
        ? tableHtml(['Date', 'Amount', 'Credit', 'Purpose', 'Estimate', 'Status', 'Actions'], rows)
        : '<p class="page-intro">No saved records match your current search or filter.</p>') +
      renderComparisonPanelHtml() +
      '<div class="row-actions mt-32">' +
      '<button type="button" class="btn" id="clear-history"><span class="material-symbols-sharp" aria-hidden="true">delete</span>Delete history</button>' +
      '<a class="btn-link" href="#apply">New application</a>' +
      '</div>'
    );
  }

  var VIEWS = {
    home: function () {
      var indexRows = D.ROUTES.filter(function (r) { return r.showInNav; }).map(function (r, idx) {
        return (
          '<a class="index-row rv-card" style="--stagger:' + (idx * 80) + 'ms" href="#' + r.key + '">' +
          '<span class="index-num">' + r.index + '</span>' +
          '<span class="index-title">' + D.esc(r.label) + '</span>' +
          '<span class="index-meta"><span>' + D.esc(r.subtitle) + '</span><span>' + D.esc(r.meta) + '</span></span>' +
          '<span class="index-thumb rv-image" style="--stagger:' + (idx * 80 + 80) + 'ms;background-image:url(\'' + r.image + '\')" aria-hidden="true"></span>' +
          '</a>'
        );
      }).join('');

      return (
        '<section class="band band-stone hero-band stack-band stack-band-1" data-hero-section>' +
        '<div class="band-photo-bg hero-paper-photo hero-bg-reveal" aria-hidden="true"></div>' +
        '<div class="band-grid-light hero-bg-reveal" aria-hidden="true"></div>' +
        '<div class="band-veil-stone" aria-hidden="true"></div>' +
        '<div class="band-edge-mask-bottom band-mask-light" aria-hidden="true"></div>' +
        '<div class="hero-spotlight" aria-hidden="true"></div>' +
        '<div class="container hero-top-meta hero-fade-after" style="--stagger:140ms">' +
        '<span class="micro">EDUCATIONAL LOAN ESTIMATOR · FOLIO EDITION</span>' +
        '<span class="micro">DRAG PAGE EDGES TO TURN SPREAD</span>' +
        '</div>' +
        '<div class="container"><div class="hero-rule-draw" aria-hidden="true"></div></div>' +
        '<div class="hero-stage-wrap">' +
        '<div class="hero-giant-parallax" data-hero-watermark aria-hidden="true"><div class="hero-giant-bg">LoanIQ</div></div>' +
        '<div class="hero-corner-copy hero-corner-left">' +
        '<h1 class="hero-eyebrow-title">' +
        '<span class="reveal-line" style="--stagger:120ms"><span>Physical folio</span></span>' +
        '<span class="reveal-line" style="--stagger:220ms"><span>credit estimate</span></span>' +
        '</h1>' +
        '<p class="hero-corner-desc hero-fade-after" style="--stagger:340ms">Drag the folio sheet edge to curl it live, or peel the outer page margin to turn the entire spread.</p>' +
        '</div>' +
        '<div class="hero-corner-copy hero-corner-right hero-fade-after" style="--stagger:420ms">' +
        '1,000 imputed records<br>18 input features (34 encoded)<br>Trained Logistic Regression' +
        '</div>' +
        '<div class="hero-sheet-slot hero-fade-after" style="--stagger:240ms" data-sheet-slot></div>' +
        '</div>' +
        '<div class="hero-controls hero-fade-after" style="--stagger:380ms">' +
        '<div class="container hero-controls-inner">' +
        presetStripHtml(false) +
        '<div class="hero-curl-control">' +
        '<label class="micro hero-curl-label" for="hero-curl-range">' +
        '<span class="material-symbols-sharp" aria-hidden="true">drag_pan</span><span>Edge curl</span>' +
        '</label>' +
        '<input id="hero-curl-range" type="range" min="0" max="1" step="0.01" value="0.35">' +
        '<button type="button" class="icon-btn" id="hero-reset-pose" data-tooltip="Reset folio pose" aria-label="Reset sheet angle">' +
        '<span class="material-symbols-sharp" aria-hidden="true">restart_alt</span>' +
        '</button>' +
        '</div>' +
        '<div class="hero-actions">' +
        '<a class="btn" href="#apply"><span class="material-symbols-sharp" aria-hidden="true">add</span>New application</a>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '</section>' +

        '<section class="band band-paper statement-band stack-band stack-band-2" data-enlarge-section>' +
        '<div class="band-photo-bg statement-photo rv-texture" aria-hidden="true"></div>' +
        '<div class="band-grid-light" aria-hidden="true"></div>' +
        '<div class="band-veil-light" aria-hidden="true"></div>' +
        '<div class="band-edge-mask-top band-mask-light" aria-hidden="true"></div>' +
        '<div class="container">' +
        '<div class="statement-headline-wrap">' +
        '<h2 class="display-editorial-enlarge" data-enlarge-headline>' +
        '<span class="reveal-line rv-trigger" style="--stagger:0ms"><span>Absolute</span></span>' +
        '<span class="reveal-line rv-trigger line-indent" style="--stagger:110ms"><span>clarity.</span></span>' +
        '</h2>' +
        '</div>' +
        '<div class="statement-rule rv-divider" aria-hidden="true"></div>' +
        '<div class="statement-split">' +
        '<div class="statement-meta-col rv-heading" style="--stagger:120ms">' +
        '<span class="micro">(EST. 1,000 RECORDS)</span>' +
        '<span class="micro">EDITION 01 · HOLDOUT 80/20</span>' +
        '</div>' +
        '<div class="statement-copy rv-heading" style="--stagger:220ms">' +
        '<p>Loan assessment reduced to its essence. Step through four focused chapters, watch the live approval meter fill from zero, and inspect the exact weights behind every probability.</p>' +
        '<div class="row-actions">' +
        '<a class="btn" href="#apply"><span class="material-symbols-sharp" aria-hidden="true">calculate</span>Begin chapter 01</a>' +
        '<a class="btn-link" href="#overview">Read study overview</a>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '</section>' +

        '<section class="band band-photo facts-band stack-band stack-band-3" data-dark-trigger>' +
        '<div class="band-photo-bg arch-photo rv-texture" aria-hidden="true"></div>' +
        '<div class="band-veil-mid" aria-hidden="true"></div>' +
        '<div class="band-edge-mask-bottom band-mask-dark" aria-hidden="true"></div>' +
        '<div class="container">' +
        '<div class="facts-header rv-heading">' +
        '<span class="micro">TRAINING CORPUS SUMMARY</span>' +
        '<span class="micro">80 / 20 HOLDOUT SPLIT · RANDOM_STATE 42</span>' +
        '</div>' +
        '<div class="facts-divider rv-divider" aria-hidden="true"></div>' +
        '<div class="facts-row">' +
        '<div class="fact-cell rv-card" style="--stagger:0ms"><span class="micro">Training rows</span><div class="fact-num rv-count" data-target="1000" data-decimals="0">0</div><div class="fact-sub">950 raw + 50 imputed</div></div>' +
        '<div class="fact-cell rv-card" style="--stagger:90ms"><span class="micro">Approved</span><div class="fact-num rv-count" data-target="298" data-decimals="0">0</div><div class="fact-sub">29.8% of imputed dataset</div></div>' +
        '<div class="fact-cell rv-card" style="--stagger:180ms"><span class="micro">Rejected</span><div class="fact-num rv-count" data-target="702" data-decimals="0">0</div><div class="fact-sub">70.2% (652 raw + 50 imputed)</div></div>' +
        '<div class="fact-cell rv-card" style="--stagger:270ms"><span class="micro">Logistic accuracy</span><div class="fact-num rv-count" data-target="87.0" data-decimals="1" data-suffix="%">0%</div><div class="fact-sub">78.7% prec / 90.7% ROC-AUC</div></div>' +
        '</div>' +
        '</div>' +
        '</section>' +

        global.LoanIQCarousel.renderMarkup() +

        '<section class="band band-stone index-band stack-band stack-band-5">' +
        '<div class="band-photo-bg index-photo rv-texture" aria-hidden="true"></div>' +
        '<div class="band-grid-light" aria-hidden="true"></div>' +
        '<div class="band-veil-stone" aria-hidden="true"></div>' +
        '<div class="band-edge-mask-top band-mask-light" aria-hidden="true"></div>' +
        '<div class="container">' +
        '<div class="facts-header rv-heading">' +
        '<span class="micro">DIRECTORY</span>' +
        '<span class="micro">SIX WORKSPACE SECTIONS</span>' +
        '</div>' +
        '<div class="index-list">' + indexRows + '</div>' +
        '</div>' +
        '</section>'
      );
    },

    apply: function () {
      return (
        '<section class="band band-charcoal apply-dark-band inner-page">' +
        '<div class="band-photo-bg archive-photo rv-texture" aria-hidden="true"></div>' +
        '<div class="band-grid-dark" aria-hidden="true"></div>' +
        '<div class="band-veil-charcoal" aria-hidden="true"></div>' +
        '<div class="container">' +
        '<div class="page-head page-head-dark">' +
        '<div class="rv-heading"><span class="micro">SECTION 01 · FOUR-CHAPTER APPLICATION</span><h1 class="page-title">New application</h1></div>' +
        '<p class="page-intro rv-heading" style="--stagger:100ms">Step calmly through all 18 inputs across four chapters: Personal, Financial, Credit, and Property and Collateral.</p>' +
        '</div>' +
        '<div class="mb-24">' + presetStripHtml(true) + '</div>' +
        '<div class="split-2 mt-32">' +
        '<form id="loan-form" novalidate>' + renderApplyChaptersHtml() + '</form>' +
        '<aside class="sheet-aside">' +
        '<div class="sheet-aside-frame sheet-aside-frame-dark">' +
        '<div class="sheet-aside-slot" data-sheet-slot></div>' +
        approvalMeterHtml('apply-meter', true) +
        '<div class="sheet-aside-meta">' +
        '<span class="micro">LOG-ODDS BREAKDOWN</span>' +
        '<span class="micro" id="live-prob-readout">' + Math.round(D.score(data) * 100) + '% AT TH ' + Math.round(th * 100) + '%</span>' +
        '</div>' +
        '<div id="live-contrib-slot" class="mt-16">' + C.renderContributions(D.scoreTerms(data)) + '</div>' +
        '</div>' +
        '</aside>' +
        '</div>' +
        '</div>' +
        '</section>'
      );
    },

    result: function () {
      if (!current) {
        return (
          '<section class="band band-stone inner-page">' +
          '<div class="band-photo-bg inner-page-photo rv-texture" aria-hidden="true"></div>' +
          '<div class="band-grid-light" aria-hidden="true"></div>' +
          '<div class="band-veil-stone" aria-hidden="true"></div>' +
          '<div class="container">' +
          '<div class="page-head"><div><span class="micro">RESULT</span><h1 class="page-title">Prediction result</h1></div></div>' +
          '<p class="page-intro">No estimate yet. Submit an application or open a saved record from prediction history.</p>' +
          '<div class="row-actions mt-32"><a class="btn" href="#apply"><span class="material-symbols-sharp" aria-hidden="true">add</span>New application</a><a class="btn-link" href="#history">Open history</a></div>' +
          '</div>' +
          '</section>'
        );
      }

      data = Object.assign({}, current.d);
      var ok = current.p >= th;
      var pct = Math.round(current.p * 100);
      var exp = D.explainScore(data, th);
      var fieldRows = D.FIELDS.filter(function (f) { return Boolean(f[1]); }).map(function (f) {
        var val = data[f[0]];
        if (f[0] === 'Income' || f[0] === 'CoIncome' || f[0] === 'Savings' || f[0] === 'Amount' || f[0] === 'Collateral') {
          val = D.money(val);
        }
        return [D.esc(f[1]), D.esc(val)];
      });

      return (
        '<section class="band band-stone inner-page">' +
        '<div class="band-photo-bg inner-page-photo rv-texture" aria-hidden="true"></div>' +
        '<div class="band-grid-light" aria-hidden="true"></div>' +
        '<div class="band-veil-stone" aria-hidden="true"></div>' +
        '<div class="container">' +
        '<div class="page-head">' +
        '<div class="rv-heading"><span class="micro">ESTIMATE · ' + D.esc(current.t) + '</span><h1 class="page-title" id="res-title">' + (ok ? 'Likely approved' : 'Likely rejected') + '</h1></div>' +
        '<div class="row-actions">' +
        '<button type="button" class="btn" id="export-pdf-btn"><span class="material-symbols-sharp" aria-hidden="true">print</span>Export PDF report</button>' +
        '<a class="btn-link" href="#history">Compare in history</a>' +
        '<a class="btn-link" href="#apply">New application</a>' +
        '</div>' +
        '</div>' +
        '<div class="split-2">' +
        '<div>' +
        '<div class="result-readout">' +
        '<span class="result-pct" id="res-pct">' + pct + '%</span>' +
        '<div><span class="micro" id="res-verdict">' + (ok ? 'ABOVE ' : 'BELOW ') + Math.round(th * 100) + '% THRESHOLD</span><p class="mt-16 page-intro">Predicted probability from the exact Logistic Regression model trained in Loan_approval_data.ipynb. This does not represent an actual lender offer or credit decision.</p></div>' +
        '</div>' +
        approvalMeterHtml('res-meter', false) +
        '<div class="explain-box" id="res-explain-box">' +
        '<span class="micro">APPLICANT PREDICTION EXPLANATION</span>' +
        '<h3>Why Logistic Regression produced this score</h3>' +
        '<p id="res-exp-stance">' + D.esc(exp.stance) + '</p>' +
        '<p id="res-exp-summary">' + D.esc(exp.summary) + '</p>' +
        '</div>' +
        '<div class="whatif-strip mt-32" aria-label="Quick what-if adjustment">' +
        '<div class="whatif-item"><label class="micro" for="wi-credit">Credit: <output id="wi-credit-out">' + D.esc(data.Credit) + '</output></label><input id="wi-credit" type="range" min="550" max="800" step="1" value="' + D.esc(data.Credit) + '"></div>' +
        '<div class="whatif-item"><label class="micro" for="wi-dti">DTI: <output id="wi-dti-out">' + Number(data.DTI).toFixed(2) + '</output></label><input id="wi-dti" type="range" min="0.10" max="0.60" step="0.01" value="' + D.esc(data.DTI) + '"></div>' +
        '<div class="whatif-item"><label class="micro" for="wi-amount">Amount: <output id="wi-amount-out">' + D.money(data.Amount) + '</output></label><input id="wi-amount" type="range" min="1000" max="40000" step="250" value="' + D.esc(data.Amount) + '"></div>' +
        '</div>' +
        '<h2 class="section-heading rv-heading">Factor contributions (log-odds)</h2>' +
        '<div id="res-contrib">' + C.renderContributions(D.scoreTerms(data)) + '</div>' +
        '<h2 class="section-heading rv-heading">Submitted record</h2>' +
        tableHtml(['Field', 'Value'], fieldRows) +
        '</div>' +
        '<aside class="sheet-aside"><div class="sheet-aside-frame"><div class="sheet-aside-slot" data-sheet-slot></div></div></aside>' +
        '</div>' +
        '</div>' +
        '</section>'
      );
    },

    history: function () {
      return (
        '<section class="band band-stone inner-page">' +
        '<div class="band-photo-bg inner-page-photo rv-texture" aria-hidden="true"></div>' +
        '<div class="band-grid-light" aria-hidden="true"></div>' +
        '<div class="band-veil-stone" aria-hidden="true"></div>' +
        '<div class="container">' +
        '<div class="page-head">' +
        '<div class="rv-heading"><span class="micro">SECTION 02 · LOCAL STORAGE</span><h1 class="page-title">Prediction history</h1></div>' +
        '<p class="page-intro rv-heading" style="--stagger:100ms">' + hist.length + ' saved estimate' + (hist.length === 1 ? '' : 's') + ' stored inside this browser. Search, filter, or pick any two rows to compare side by side.</p>' +
        '</div>' +
        '<div id="history-dynamic-body">' + renderHistoryBodyHtml() + '</div>' +
        '</div>' +
        '</section>'
      );
    },

    overview: function () {
      var ds = D.DATASET;
      return (
        '<section class="band band-stone inner-page">' +
        '<div class="band-photo-bg inner-page-photo rv-texture" aria-hidden="true"></div>' +
        '<div class="band-grid-light" aria-hidden="true"></div>' +
        '<div class="band-veil-stone" aria-hidden="true"></div>' +
        '<div class="container">' +
        '<div class="page-head">' +
        '<div class="rv-heading"><span class="micro">SECTION 03 · STUDY DATA</span><h1 class="page-title">Overview</h1></div>' +
        '<p class="page-intro rv-heading" style="--stagger:100ms">Summary counts for loan_approval_data.csv after notebook imputation (950 non-null targets plus 50 imputed as No) alongside Logistic Regression holdout scores.</p>' +
        '</div>' +
        tableHtml(
          ['Training data', 'Records', 'Share / Notes'],
          [
            ['Total rows (imputed)', '<span class="big-cell rv-count" data-target="' + ds.labelled + '" data-decimals="0">0</span>', ds.rawNonNullTarget + ' raw non-null + ' + ds.imputedTarget + ' imputed target'],
            ['Approved (Yes)', '<span class="big-cell rv-count" data-target="' + ds.approved + '" data-decimals="0">0</span>', ds.approvedShare.toFixed(1) + '% of 1,000 rows'],
            ['Rejected (No)', '<span class="big-cell rv-count" data-target="' + ds.rejected + '" data-decimals="0">0</span>', ds.rejectedShare.toFixed(1) + '% (' + ds.rawRejected + ' raw + ' + ds.imputedTarget + ' imputed)'],
            ['Holdout split (80/20)', '<span class="big-cell rv-count" data-target="' + ds.testRows + '" data-decimals="0">0</span>', ds.trainRows + ' train / ' + ds.testRows + ' test (' + ds.testRejected + ' No, ' + ds.testApproved + ' Yes)'],
            ['Your saved estimates', '<span class="big-cell rv-count" data-target="' + hist.length + '" data-decimals="0">0</span>', 'Stored in this browser']
          ]
        ) +
        '<div class="split-2 mt-48">' +
        '<div>' +
        '<h2 class="section-heading rv-heading" style="margin-top:0">Holdout model performance</h2>' +
        C.renderBars(ds.holdoutMetrics.map(function (m) {
          return { label: m.label, value: m.value, display: m.value.toFixed(1) + '%' };
        }), { max: 100 }) +
        '</div>' +
        '<div class="editorial-panel rv-card" style="--stagger:120ms">' +
        '<div class="photo-frame" style="background-image:url(\'assets/loan-blocks.jpg\')" role="img" aria-label="Wooden blocks spelling LOAN stacked atop rising columns of coins"></div>' +
        '<span class="micro">DATASET STRUCTURE</span>' +
        '<p class="mt-16">' + ds.rawFeatures + ' input columns expand to ' + ds.encodedFeatures + ' encoded numeric features after mean/mode imputation, LabelEncoder, and OneHotEncoder. Because rejection outnumbers approval roughly 70 to 30, precision, recall, F1, and ROC-AUC are tracked alongside accuracy.</p>' +
        '<div class="row-actions mt-24"><a class="btn-link" href="#analytics">Inspect distributions</a><a class="btn-link" href="#model">Compare algorithms</a></div>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '</section>'
      );
    },

    analytics: function () {
      var ds = D.DATASET;
      return (
        '<section class="band band-stone inner-page">' +
        '<div class="band-photo-bg inner-page-photo rv-texture" aria-hidden="true"></div>' +
        '<div class="band-grid-light" aria-hidden="true"></div>' +
        '<div class="band-veil-stone" aria-hidden="true"></div>' +
        '<div class="container">' +
        '<div class="page-head">' +
        '<div class="rv-heading"><span class="micro">SECTION 04 · DISTRIBUTIONS</span><h1 class="page-title">Analytics</h1></div>' +
        '<p class="page-intro rv-heading" style="--stagger:100ms">Distributions computed directly from the 1,000 imputed rows used in Loan_approval_data.ipynb. Approval-rate panels mark your active threshold (' + Math.round(th * 100) + '%).</p>' +
        '</div>' +
        '<div class="split-equal">' +
        '<div class="analytics-panel rv-card" style="--stagger:0ms"><h2>Applications by applicant income</h2>' + C.renderBars(ds.incomeBins.map(function (b) { return { label: b.label, value: b.count, display: String(b.count) }; }), { max: 320 }) + '</div>' +
        '<div class="analytics-panel rv-card" style="--stagger:90ms"><h2>Approval by loan amount</h2>' + C.renderBars(ds.amountApproval.map(function (b) { return { label: b.label, value: b.rate, display: b.rate.toFixed(1) + '%' }; }), { max: 60, cutoff: th * 100 }) + '</div>' +
        '<div class="analytics-panel rv-card" style="--stagger:180ms"><h2>Approval by credit score</h2>' + C.renderBars(ds.creditApproval.map(function (b) { return { label: b.label, value: b.rate, display: b.rate.toFixed(1) + '%' }; }), { max: 60, cutoff: th * 100 }) + '</div>' +
        '<div class="analytics-panel rv-card" style="--stagger:270ms"><h2>Debt-to-income by outcome</h2>' + C.renderDtiBoxPlot(ds.dtiQuartiles) +
        '<div class="mt-24">' + tableHtml(['Outcome', 'Min', 'Q1', 'Median', 'Q3', 'Max'], ds.dtiQuartiles.map(function (q) { return [q.outcome, q.min.toFixed(2), q.q1.toFixed(2), q.median.toFixed(2), q.q3.toFixed(2), q.max.toFixed(2)]; })) + '</div></div>' +
        '</div>' +
        '<div class="analytics-panel rv-card mt-32" style="--stagger:120ms"><h2>Strongest feature correlations with Loan_Approved</h2>' +
        C.renderContributions(ds.topCorrelations.map(function (c) { return { key: c.feature, label: c.feature.replace(/_/g, ' '), value: c.corr }; })) +
        '</div>' +
        '</div>' +
        '</section>'
      );
    },

    model: function () {
      var ds = D.DATASET;
      var sel = ds.models[selectedModelIdx] || ds.models[0];
      var parsePct = function (s) { return parseFloat(String(s).replace('%', '')) || 0; };

      var modelRowsHtml = ds.models.map(function (m, i) {
        return (
          '<tr class="model-row-btn' + (i === selectedModelIdx ? ' is-selected' : '') + '" data-model-idx="' + i + '">' +
          '<td>' + D.esc(m.name) + '</td><td>' + m.accuracy + '</td><td>' + m.precision + '</td><td>' + m.recall + '</td><td>' + m.f1 + '</td><td>' + m.auc + '</td>' +
          '</tr>'
        );
      }).join('');

      return (
        '<section class="band band-stone inner-page">' +
        '<div class="band-photo-bg inner-page-photo rv-texture" aria-hidden="true"></div>' +
        '<div class="band-grid-light" aria-hidden="true"></div>' +
        '<div class="band-veil-stone" aria-hidden="true"></div>' +
        '<div class="container">' +
        '<div class="page-head">' +
        '<div class="rv-heading"><span class="micro">SECTION 05 · PERFORMANCE DASHBOARD</span><h1 class="page-title">About the model</h1></div>' +
        '<p class="page-intro rv-heading" style="--stagger:100ms">Exact 80/20 holdout evaluation (random_state 42, n = 200) reproduced verbatim from Loan_approval_data.ipynb. Click any algorithm row to inspect its scores and confusion matrix.</p>' +
        '</div>' +
        '<div class="table-wrap"><table><thead><tr><th>Algorithm</th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>F1</th><th>ROC-AUC</th></tr></thead><tbody>' + modelRowsHtml + '</tbody></table></div>' +
        '<div class="split-2 mt-48">' +
        '<div>' +
        '<span class="micro">SELECTED ALGORITHM</span>' +
        '<h2 class="section-heading" id="sel-model-name" style="margin-top:8px">' + D.esc(sel.name) + '</h2>' +
        '<p class="page-intro" id="sel-model-notes" style="font-size:15px;margin:8px 0 20px">' + D.esc(sel.notes) + '</p>' +
        '<div id="sel-model-bars">' +
        C.renderBars([
          { label: 'ROC-AUC', value: parsePct(sel.auc), display: sel.auc },
          { label: 'Accuracy', value: parsePct(sel.accuracy), display: sel.accuracy },
          { label: 'Precision', value: parsePct(sel.precision), display: sel.precision },
          { label: 'Recall', value: parsePct(sel.recall), display: sel.recall },
          { label: 'F1 Score', value: parsePct(sel.f1), display: sel.f1 }
        ], { max: 100 }) +
        '</div>' +
        '<h2 class="section-heading rv-heading">Holdout confusion matrix (n = 200)</h2>' +
        '<div id="sel-model-cm">' +
        tableHtml(
          ['Actual \\ Predicted', 'Pred: No (0)', 'Pred: Yes (1)'],
          [
            ['Actual: No (139)', String(sel.cm[0][0]) + ' (TN)', String(sel.cm[0][1]) + ' (FP)'],
            ['Actual: Yes (61)', String(sel.cm[1][0]) + ' (FN)', String(sel.cm[1][1]) + ' (TP)']
          ]
        ) +
        '</div>' +
        '<h2 class="section-heading rv-heading">During prediction</h2>' +
        tableHtml(['Stage', 'Method'], ds.pipeline.map(function (p) { return [p.stage, p.method]; })) +
        '</div>' +
        '<div class="editorial-panel rv-card" style="--stagger:120ms">' +
        '<span class="micro">CONNECTED TRAINED MODEL</span>' +
        '<p class="mt-16">Live predictions in this interface execute the exact trained <code>LogisticRegression()</code> weights, <code>StandardScaler</code> parameters, and encoders exported from <code>Loan_approval_data.ipynb</code> (<code>artifacts/loan_approval_model.joblib</code>). Gaussian Naive Bayes records a higher ROC-AUC (92.3%), while Logistic Regression leads accuracy (87.0%), precision (78.7%), recall (78.7%), and F1 (78.7%).</p>' +
        '<div class="mt-24">' + C.renderContributions(D.scoreTerms(data)) + '</div>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '</section>'
      );
    },

    threshold: function () {
      var est = D.estimateThresholdMetrics(th);
      return (
        '<section class="band band-stone inner-page">' +
        '<div class="band-photo-bg inner-page-photo rv-texture" aria-hidden="true"></div>' +
        '<div class="band-grid-light" aria-hidden="true"></div>' +
        '<div class="band-veil-stone" aria-hidden="true"></div>' +
        '<div class="container">' +
        '<div class="page-head">' +
        '<div class="rv-heading"><span class="micro">SECTION 06 · CALIBRATION</span><h1 class="page-title">Settings</h1></div>' +
        '<p class="page-intro rv-heading" style="--stagger:100ms">The approval threshold converts a predicted probability into approved or rejected. Changing it leaves the underlying model unchanged.</p>' +
        '</div>' +
        '<div class="split-2">' +
        '<div class="threshold-box rv-card">' +
        '<span class="micro">APPROVAL THRESHOLD</span>' +
        '<div class="threshold-big mt-16"><output id="th-output">' + th.toFixed(2) + '</output></div>' +
        '<input id="th-slider" class="threshold-slider" type="range" min="0.1" max="0.9" step="0.01" value="' + th.toFixed(2) + '" aria-label="Approval threshold">' +
        '<div class="row-actions" style="justify-content:space-between;flex-wrap:wrap">' +
        '<span class="micro">0.10 PERMISSIVE</span><span class="micro">0.50 DEFAULT</span><span class="micro">0.90 STRICT</span>' +
        '</div>' +
        '<div class="mt-32" style="border-top:1px solid var(--rule);padding-top:24px">' +
        '<span class="micro">DISPLAY REGISTER</span>' +
        '<div class="theme-options" role="group" aria-label="Display register">' +
        ['light', 'dark', 'auto'].map(function (mode) {
          var lbl = mode === 'light' ? 'Paper Light' : mode === 'dark' ? 'Charcoal Dark' : 'System Auto';
          return '<button type="button" class="preset-btn' + (themePref === mode ? ' is-active' : '') + '" data-theme-choice="' + mode + '">' + lbl + '</button>';
        }).join('') +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div class="analytics-panel rv-card" style="--stagger:110ms">' +
        '<h2>Real holdout threshold trade-off</h2>' +
        '<p class="page-intro" style="font-size:16px;margin-bottom:24px">Measured across all 200 test rows from Logistic Regression (at 0.50: accuracy 87.0%, precision 78.7%, recall 78.7%).</p>' +
        '<div id="th-curve-slot">' + C.renderThresholdCurve(th) + '</div>' +
        '<div class="facts-row mt-24" style="grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid var(--rule);padding-top:16px">' +
        '<div class="fact-cell" style="padding-block:8px"><span class="micro">Accuracy</span><div class="fact-num" style="font-size:28px" id="th-acc">' + est.accuracy.toFixed(1) + '%</div></div>' +
        '<div class="fact-cell" style="padding-block:8px"><span class="micro">Precision</span><div class="fact-num" style="font-size:28px" id="th-prec">' + est.precision.toFixed(1) + '%</div></div>' +
        '<div class="fact-cell" style="padding-block:8px"><span class="micro">Recall</span><div class="fact-num" style="font-size:28px" id="th-rec">' + est.recall.toFixed(1) + '%</div></div>' +
        '<div class="fact-cell" style="padding-block:8px"><span class="micro">Approved</span><div class="fact-num" style="font-size:28px" id="th-flag">' + est.flagRate.toFixed(1) + '%</div></div>' +
        '</div>' +
        '<div class="mt-16" id="th-cm-slot">' +
        tableHtml(
          ['Holdout (n = 200)', 'Pred: No', 'Pred: Yes'],
          [
            ['Actual: No (139)', String(est.cm[0][0]) + ' (TN)', String(est.cm[0][1]) + ' (FP)'],
            ['Actual: Yes (61)', String(est.cm[1][0]) + ' (FN)', String(est.cm[1][1]) + ' (TP)']
          ]
        ) +
        '</div>' +
        '</div>' +
        '</div>' +
        '<h2 class="section-heading rv-heading">Model connection</h2>' +
        tableHtml(['Item', 'Source'], D.DATASET.connections.map(function (c) { return [c.item, c.source]; })) +
        '</div>' +
        '</section>'
      );
    },

    terms: function () {
      return (
        '<section class="band band-paper inner-page">' +
        '<div class="band-photo-bg statement-photo rv-texture" aria-hidden="true"></div>' +
        '<div class="band-grid-light" aria-hidden="true"></div>' +
        '<div class="band-veil-light" aria-hidden="true"></div>' +
        '<div class="container">' +
        '<div class="page-head"><div><span class="micro">LEGAL</span><h1 class="page-title">Terms of service</h1></div></div>' +
        '<div class="legal-prose">' +
        '<p>LoanIQ is provided for education. Its estimates are demonstration outputs rather than loan offers, credit decisions, or financial advice, and must not be used to approve or refuse anyone credit.</p>' +
        '<h2>Accuracy and availability</h2>' +
        '<p>The service is provided as is, without a warranty of accuracy, fitness, or availability. Enter only information you have the right to use. Synthetic or illustrative figures are recommended.</p>' +
        '<h2>Acceptance</h2>' +
        '<p>Continued use of this educational frontend signifies acceptance of these terms.</p>' +
        '</div>' +
        '</div>' +
        '</section>'
      );
    },

    privacy: function () {
      return (
        '<section class="band band-paper inner-page">' +
        '<div class="band-photo-bg statement-photo rv-texture" aria-hidden="true"></div>' +
        '<div class="band-grid-light" aria-hidden="true"></div>' +
        '<div class="band-veil-light" aria-hidden="true"></div>' +
        '<div class="container">' +
        '<div class="page-head"><div><span class="micro">LEGAL</span><h1 class="page-title">Privacy policy</h1></div></div>' +
        '<div class="legal-prose">' +
        '<p>Application details, your approval threshold, and your display preference are stored inside this browser using local storage keys (<code>liq_hist</code>, <code>liq_th</code>, and <code>liq_theme</code>). This code transmits zero application records to external servers and sets no tracking cookies.</p>' +
        '<h2>Third-party assets</h2>' +
        '<p>Typefaces and icons load from Google Fonts, and the WebGL library (Three.js r128) loads from Cloudflare CDN. Your hosting provider may retain standard HTTP access logs.</p>' +
        '<h2>Removing stored data</h2>' +
        '<p>Use Delete history on the History page to clear saved estimates. Clearing browser site data removes all stored preferences.</p>' +
        '</div>' +
        '</div>' +
        '</section>'
      );
    }
  };

  /* Once-only count-up animation */
  function runCountUp(el) {
    if (el.dataset.counted === '1') return;
    el.dataset.counted = '1';
    var target = parseFloat(el.getAttribute('data-target') || '0');
    var decimals = Number(el.getAttribute('data-decimals') || 0);
    var suffix = el.getAttribute('data-suffix') || '';

    if (isReducedMotion()) {
      el.textContent = (decimals > 0 ? target.toFixed(decimals) : Math.round(target).toString()) + suffix;
      return;
    }

    var start = performance.now();
    var dur = 1050;
    function step(now) {
      var t = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      var val = target * eased;
      el.textContent = (decimals > 0 ? val.toFixed(decimals) : Math.round(val).toString()) + suffix;
      if (t < 1) global.requestAnimationFrame(step);
    }
    global.requestAnimationFrame(step);
  }

  function initRevealObserver(layer) {
    if (revealObserver) {
      revealObserver.disconnect();
      revealObserver = null;
    }

    var nodes = layer.querySelectorAll('.rv-heading, .rv-divider, .rv-texture, .rv-card, .rv-image, .rv-trigger, .rv-count');
    if (isReducedMotion() || !global.IntersectionObserver) {
      nodes.forEach(function (n) {
        n.classList.add('is-in');
        if (n.classList.contains('rv-count')) runCountUp(n);
      });
      return;
    }

    revealObserver = new global.IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add('is-in');
        if (el.classList.contains('rv-count')) runCountUp(el);
        revealObserver.unobserve(el);
      });
    }, { threshold: 0, rootMargin: '0px 0px -12px 0px' });

    nodes.forEach(function (n) { revealObserver.observe(n); });
  }

  function playLandingIntro(heroLayer) {
    var overlay = document.getElementById('intro-overlay');
    var wm = document.getElementById('intro-wordmark');
    var rule = document.getElementById('intro-rule');
    var cap = document.getElementById('intro-caption');

    if (introDone || isReducedMotion() || !overlay) {
      introDone = true;
      document.body.classList.remove('is-intro-locked');
      if (overlay) overlay.classList.add('is-hidden');
      if (heroLayer) heroLayer.classList.add('is-hero-ready');
      return;
    }

    introDone = true;
    function finishIntro() {
      overlay.classList.add('is-hidden');
      document.body.classList.remove('is-intro-locked');
      if (heroLayer) heroLayer.classList.add('is-hero-ready');
    }

    overlay.addEventListener('click', finishIntro, { once: true });
    setTimeout(function () { if (wm) wm.classList.add('is-in'); }, 120);
    setTimeout(function () { if (rule) rule.classList.add('is-in'); }, 400);
    setTimeout(function () { if (cap) cap.classList.add('is-in'); }, 740);
    setTimeout(finishIntro, 1680);
  }

  function goToChapter(nextIdx) {
    if (nextIdx === activeChapter || nextIdx < 0 || nextIdx >= D.CHAPTERS.length) return;
    var form = document.getElementById('loan-form');
    if (!form) return;

    var prevPanel = form.querySelector('[data-chapter-panel="' + activeChapter + '"]');
    var nextPanel = form.querySelector('[data-chapter-panel="' + nextIdx + '"]');
    var indicator = document.getElementById('chapter-indicator');
    var tabs = form.querySelectorAll('[data-chapter-tab]');

    activeChapter = nextIdx;
    tabs.forEach(function (t) { t.classList.toggle('is-active', Number(t.getAttribute('data-chapter-tab')) === nextIdx); });
    if (indicator) indicator.style.transform = 'translate3d(' + (nextIdx * 100) + '%, 0, 0)';

    if (prevPanel) {
      prevPanel.classList.add('is-stepping-out');
      setTimeout(function () {
        prevPanel.classList.add('is-hidden');
        prevPanel.classList.remove('is-stepping-out');
        if (nextPanel) {
          nextPanel.classList.remove('is-hidden');
          nextPanel.classList.add('is-stepping-in');
          void nextPanel.offsetWidth;
          global.requestAnimationFrame(function () { nextPanel.classList.remove('is-stepping-in'); });
        }
      }, 220);
    } else if (nextPanel) {
      nextPanel.classList.remove('is-hidden');
    }
  }

  function validateChapter(idx) {
    var form = document.getElementById('loan-form');
    if (!form) return true;
    var panel = form.querySelector('[data-chapter-panel="' + idx + '"]');
    var errEl = form.querySelector('[data-chapter-error="' + idx + '"]');
    if (!panel) return true;

    var controls = panel.querySelectorAll('input, select');
    for (var i = 0; i < controls.length; i++) {
      if (!controls[i].checkValidity()) {
        if (errEl) errEl.textContent = 'Please check "' + controls[i].name + '" before continuing.';
        controls[i].focus();
        return false;
      }
    }
    if (errEl) errEl.textContent = '';
    return true;
  }

  function clearPendingTimers() {
    cleanupTimers.forEach(function (id) { clearTimeout(id); });
    cleanupTimers = [];
  }

  function animateTransitionThread() {
    if (!threadEl) return;
    threadEl.classList.remove('is-running');
    void threadEl.offsetWidth;
    threadEl.classList.add('is-running');
    cleanupTimers.push(setTimeout(function () { threadEl.classList.remove('is-running'); }, 420));
  }

  var magazine = null;
  var skipNextCrossfade = false;

  function navigateTo(route) {
    if (location.hash.slice(1) !== route) {
      location.hash = route;
    } else {
      renderRoute();
    }
  }

  function hydrateLayer(layer, key) {
    var slot = layer.querySelector('[data-sheet-slot]');
    if (slot) {
      sheet3d.mount(slot);
      if (key !== 'home') {
        sheet3d.setScrollProgress(0);
        sheet3d.resetPose();
      }
      sheet3d.update(data, th, true);
    } else {
      sheet3d.unmount();
    }

    if (activeCarousel) {
      activeCarousel.destroy();
      activeCarousel = null;
    }
    var archiveBand = layer.querySelector('.archive-band');
    if (archiveBand) {
      activeCarousel = global.LoanIQCarousel.mount(archiveBand, function (r) {
        if (magazine) magazine.turnTo(r, 1);
        else navigateTo(r);
      });
    }

    if (key === 'apply') {
      triggerApprovalMeter('apply-meter', D.score(data), th);
    } else if (key === 'result' && current) {
      triggerApprovalMeter('res-meter', current.p, th);
    }

    initRevealObserver(layer);
    updateScrollEffects();
    if (magazine) magazine.updateHotspots();
  }

  function renderRoute() {
    var raw = location.hash.slice(1);
    var key = VIEWS[raw] ? raw : 'home';
    var prevKey = activeRoute;
    var isInitial = !currentLayer;
    activeRoute = key;

    renderNav(key);
    navEl.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    updateHeaderMeta();
    document.body.classList.remove('is-scroll-dark');

    var prevIdx = ROUTE_ORDER.indexOf(prevKey);
    var nextIdx = ROUTE_ORDER.indexOf(key);
    var goingBack = prevIdx !== -1 && nextIdx !== -1 && nextIdx < prevIdx;

    clearPendingTimers();

    var nextLayer = document.createElement('div');
    nextLayer.className = 'page-layer';
    nextLayer.innerHTML = VIEWS[key]();

    if (isInitial) {
      stage.innerHTML = '';
      stage.appendChild(nextLayer);
      currentLayer = nextLayer;
      hydrateLayer(nextLayer, key);
      if (key === 'home') {
        playLandingIntro(nextLayer);
      } else {
        introDone = true;
        document.body.classList.remove('is-intro-locked');
        var overlay = document.getElementById('intro-overlay');
        if (overlay) overlay.classList.add('is-hidden');
      }
      return;
    }

    if (key === 'home') nextLayer.classList.add('is-hero-ready');

    if (skipNextCrossfade) {
      skipNextCrossfade = false;
      stage.innerHTML = '';
      stage.appendChild(nextLayer);
      currentLayer = nextLayer;
      global.scrollTo({ top: 0, behavior: 'auto' });
      hydrateLayer(nextLayer, key);
      return;
    }

    if (isReducedMotion()) {
      stage.innerHTML = '';
      stage.appendChild(nextLayer);
      currentLayer = nextLayer;
      hydrateLayer(nextLayer, key);
      global.scrollTo(0, 0);
      return;
    }

    var leavingLayer = currentLayer;
    animateTransitionThread();

    nextLayer.classList.add('is-entering-start');
    if (goingBack) nextLayer.classList.add('is-entering-start-back');
    stage.appendChild(nextLayer);
    void nextLayer.offsetWidth;

    if (leavingLayer) {
      leavingLayer.classList.add('is-leaving');
      if (goingBack) leavingLayer.classList.add('is-leaving-back');
    }

    global.requestAnimationFrame(function () {
      nextLayer.classList.add('is-entering-active');
      nextLayer.classList.remove('is-entering-start', 'is-entering-start-back');
      global.scrollTo({ top: 0, behavior: 'auto' });
      hydrateLayer(nextLayer, key);
    });

    currentLayer = nextLayer;
    cleanupTimers.push(setTimeout(function () {
      if (leavingLayer && leavingLayer.parentNode === stage) stage.removeChild(leavingLayer);
      nextLayer.classList.remove('is-entering-active');
    }, 460));
  }

  /* Scroll-linked parallax, central sticky folio scale (1 -> 0.92),
     overlapping section scale/opacity transitions & subtle light-to-charcoal ground shift */
  var scrollTicking = false;
  function updateScrollEffects() {
    var vh = global.innerHeight || 900;
    var headerH = 72;
    var reduced = isReducedMotion();

    var hero = stage.querySelector('[data-hero-section]');
    if (hero) {
      var rect = hero.getBoundingClientRect();
      var progress = Math.max(0, Math.min(1, (headerH - rect.top) / Math.max(1, rect.height)));
      sheet3d.setScrollProgress(progress);

      var wmWrap = hero.querySelector('[data-hero-watermark]');
      if (wmWrap && !reduced) {
        var shift = -56 + progress * 28;
        var scale = 1 + progress * 0.1;
        wmWrap.style.transform = 'translate3d(0, ' + shift.toFixed(2) + '%, 0) scale(' + scale.toFixed(3) + ')';
      }

      /* Central folio card smoothly scales 1 -> 0.92 with subtle drift & opacity */
      var folioSlot = hero.querySelector('.hero-sheet-slot');
      if (folioSlot && !reduced) {
        var fScale = 1 - progress * 0.08;
        var fY = progress * 36;
        var fOp = 1 - progress * 0.22;
        folioSlot.style.transform = 'translate3d(0, ' + fY.toFixed(1) + 'px, 0) scale(' + fScale.toFixed(3) + ')';
        folioSlot.style.opacity = Math.max(0.76, fOp).toFixed(3);
      }

      /* Subtle outgoing Hero section scale & opacity transition as Band 2 glides upward */
      if (!reduced) {
        var hScale = 1 - progress * 0.035;
        hero.style.transform = 'scale(' + hScale.toFixed(3) + ')';
        hero.style.opacity = (1 - progress * 0.22).toFixed(3);
      }
    }

    var headline = stage.querySelector('[data-enlarge-headline]');
    if (headline && !reduced) {
      var hr = headline.getBoundingClientRect();
      var vis = Math.max(0, Math.min(1, (vh - hr.top) / (vh * 0.9)));
      headline.style.setProperty('--headline-scale', (0.88 + vis * 0.16).toFixed(3));
    }

    /* Subtle scale/opacity glide on outgoing Band 2 & Band 3 as subsequent bands overlap */
    if (!reduced) {
      var bands = stage.querySelectorAll('.stack-band-2, .stack-band-3');
      for (var bi = 0; bi < bands.length; bi++) {
        var b = bands[bi];
        var br = b.getBoundingClientRect();
        var exitP = Math.max(0, Math.min(1, (headerH - br.top) / Math.max(1, br.height)));
        b.style.transform = 'scale(' + (1 - exitP * 0.032).toFixed(3) + ')';
        b.style.opacity = (1 - exitP * 0.22).toFixed(3);
      }
    }

    /* Subtle warm-white to charcoal canvas shift entering Band 4 sticky archive runway */
    var archiveTrack = stage.querySelector('[data-archive-track]') || stage.querySelector('.archive-band');
    if (archiveTrack && themePref !== 'dark') {
      var ar = archiveTrack.getBoundingClientRect();
      var inDark = ar.top < vh * 0.55 && ar.bottom > vh * 0.25;
      document.body.classList.toggle('is-scroll-dark', inDark);
    }
  }

  global.addEventListener('scroll', function () {
    if (!scrollTicking) {
      scrollTicking = true;
      global.requestAnimationFrame(function () {
        updateScrollEffects();
        scrollTicking = false;
      });
    }
  }, { passive: true });

  global.addEventListener('resize', positionNavIndicator);

  /* Shortcuts modal */
  function toggleShortcuts(force) {
    if (!shortcutsModal) return;
    var show = typeof force === 'boolean' ? force : shortcutsModal.hidden;
    shortcutsModal.hidden = !show;
  }

  if (shortcutsToggle) shortcutsToggle.addEventListener('click', function () { toggleShortcuts(); });
  if (shortcutsClose) shortcutsClose.addEventListener('click', function () { toggleShortcuts(false); });
  if (shortcutsModal) {
    shortcutsModal.addEventListener('click', function (e) {
      if (e.target === shortcutsModal) toggleShortcuts(false);
    });
  }

  document.addEventListener('keydown', function (e) {
    var inField = e.target && e.target.closest && e.target.closest('input, select, textarea');
    if (e.key === 'Escape') {
      toggleShortcuts(false);
      var ov = document.getElementById('intro-overlay');
      if (ov && !ov.classList.contains('is-hidden')) ov.click();
      return;
    }
    if (inField) return;

    if (e.key === '?') {
      e.preventDefault();
      toggleShortcuts();
    } else if (e.key === 't' || e.key === 'T') {
      cycleTheme();
    } else if (e.key === ']' && magazine) {
      e.preventDefault();
      magazine.turnTo(magazine._neighborRoute(1), 1);
    } else if (e.key === '[' && magazine) {
      e.preventDefault();
      magazine.turnTo(magazine._neighborRoute(-1), -1);
    } else if (e.altKey && /^[1-6]$/.test(e.key)) {
      e.preventDefault();
      var dest = NAV_SHORTCUT_KEYS[Number(e.key) - 1];
      if (dest && magazine) magazine.turnTo(dest);
    }
  });

  /* Live input handlers */
  stage.addEventListener('input', function (e) {
    var t = e.target;

    if (t.id === 'hist-search') {
      histSearch = t.value;
      var body = document.getElementById('history-dynamic-body');
      if (body) {
        var pos = t.selectionStart;
        body.innerHTML = renderHistoryBodyHtml();
        var nextInput = document.getElementById('hist-search');
        if (nextInput) {
          nextInput.focus();
          try { nextInput.setSelectionRange(pos, pos); } catch (err) {}
        }
      }
      return;
    }

    if (t.id === 'hero-curl-range') {
      sheet3d.setCurlBias(Number(t.value));
      return;
    }

    if (t.id === 'th-slider') {
      th = Number(t.value);
      D.save('liq_th', th);
      updateHeaderMeta();
      var out = document.getElementById('th-output');
      if (out) out.textContent = th.toFixed(2);
      var curveSlot = document.getElementById('th-curve-slot');
      if (curveSlot) curveSlot.innerHTML = C.renderThresholdCurve(th);
      var est = D.estimateThresholdMetrics(th);
      var aEl = document.getElementById('th-acc');
      var pEl = document.getElementById('th-prec');
      var rEl = document.getElementById('th-rec');
      var fEl = document.getElementById('th-flag');
      var cmEl = document.getElementById('th-cm-slot');
      if (aEl) aEl.textContent = est.accuracy.toFixed(1) + '%';
      if (pEl) pEl.textContent = est.precision.toFixed(1) + '%';
      if (rEl) rEl.textContent = est.recall.toFixed(1) + '%';
      if (fEl) fEl.textContent = est.flagRate.toFixed(1) + '%';
      if (cmEl && est.cm) {
        cmEl.innerHTML = tableHtml(
          ['Holdout (n = 200)', 'Pred: No', 'Pred: Yes'],
          [
            ['Actual: No (139)', String(est.cm[0][0]) + ' (TN)', String(est.cm[0][1]) + ' (FP)'],
            ['Actual: Yes (61)', String(est.cm[1][0]) + ' (FN)', String(est.cm[1][1]) + ' (TP)']
          ]
        );
      }
      sheet3d.update(data, th, false);
      return;
    }

    if (t.id === 'wi-credit' || t.id === 'wi-dti' || t.id === 'wi-amount') {
      if (t.id === 'wi-credit') { data.Credit = Number(t.value); var co = document.getElementById('wi-credit-out'); if (co) co.textContent = data.Credit; }
      if (t.id === 'wi-dti') { data.DTI = Number(t.value); var doEl = document.getElementById('wi-dti-out'); if (doEl) doEl.textContent = data.DTI.toFixed(2); }
      if (t.id === 'wi-amount') { data.Amount = Number(t.value); var ao = document.getElementById('wi-amount-out'); if (ao) ao.textContent = D.money(data.Amount); }
      var np = D.score(data);
      var rt = document.getElementById('res-title');
      var rp = document.getElementById('res-pct');
      var rv = document.getElementById('res-verdict');
      var rc = document.getElementById('res-contrib');
      var ex = D.explainScore(data, th);
      var es = document.getElementById('res-exp-stance');
      var em = document.getElementById('res-exp-summary');
      if (rt) rt.textContent = np >= th ? 'Likely approved' : 'Likely rejected';
      if (rp) rp.textContent = Math.round(np * 100) + '%';
      if (rv) rv.textContent = (np >= th ? 'ABOVE ' : 'BELOW ') + Math.round(th * 100) + '% THRESHOLD';
      if (rc) rc.innerHTML = C.renderContributions(D.scoreTerms(data));
      if (es) es.textContent = ex.stance;
      if (em) em.textContent = ex.summary;
      triggerApprovalMeter('res-meter', np, th);
      sheet3d.update(data, th, true);
      return;
    }

    if (t.name && Object.prototype.hasOwnProperty.call(data, t.name)) {
      data[t.name] = t.type === 'number' ? Number(t.value) : t.value;
      activePresetId = '';
      var liveProb = D.score(data);
      sheet3d.update(data, th, true);
      triggerApprovalMeter('apply-meter', liveProb, th);
      var contribSlot = document.getElementById('live-contrib-slot');
      var probReadout = document.getElementById('live-prob-readout');
      if (contribSlot) contribSlot.innerHTML = C.renderContributions(D.scoreTerms(data));
      if (probReadout) probReadout.textContent = Math.round(liveProb * 100) + '% AT TH ' + Math.round(th * 100) + '%';
    }
  });

  stage.addEventListener('change', function (e) {
    if (e.target.id === 'hist-sort') {
      histSort = e.target.value;
      var body = document.getElementById('history-dynamic-body');
      if (body) body.innerHTML = renderHistoryBodyHtml();
    }
  });

  /* Form submit with subtle loading confirmation state */
  stage.addEventListener('submit', function (e) {
    if (e.target.id !== 'loan-form') return;
    e.preventDefault();
    for (var ci = 0; ci < D.CHAPTERS.length; ci++) {
      if (!validateChapter(ci)) {
        goToChapter(ci);
        return;
      }
    }
    var btn = document.getElementById('submit-app-btn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Calculating estimate...';
    }
    setTimeout(function () {
      current = {
        d: Object.assign({}, data),
        p: D.score(data),
        t: new Date().toLocaleDateString('en-GB')
      };
      hist.unshift(current);
      D.save('liq_hist', hist);
      activeChapter = 0;
      showToast('Estimate saved to browser history');
      navigateTo('result');
    }, 320);
  });

  stage.addEventListener('click', function (e) {
    var modelRow = e.target.closest('[data-model-idx]');
    if (modelRow) {
      selectedModelIdx = Number(modelRow.getAttribute('data-model-idx'));
      var sel = D.DATASET.models[selectedModelIdx];
      var parsePct = function (s) { return parseFloat(String(s).replace('%', '')) || 0; };
      stage.querySelectorAll('[data-model-idx]').forEach(function (tr, i) {
        tr.classList.toggle('is-selected', i === selectedModelIdx);
      });
      var nm = document.getElementById('sel-model-name');
      var nt = document.getElementById('sel-model-notes');
      var br = document.getElementById('sel-model-bars');
      var cm = document.getElementById('sel-model-cm');
      if (nm) nm.textContent = sel.name;
      if (nt) nt.textContent = sel.notes;
      if (br) {
        br.innerHTML = C.renderBars([
          { label: 'ROC-AUC', value: parsePct(sel.auc), display: sel.auc },
          { label: 'Accuracy', value: parsePct(sel.accuracy), display: sel.accuracy },
          { label: 'Precision', value: parsePct(sel.precision), display: sel.precision },
          { label: 'Recall', value: parsePct(sel.recall), display: sel.recall },
          { label: 'F1 Score', value: parsePct(sel.f1), display: sel.f1 }
        ], { max: 100 });
      }
      if (cm && sel.cm) {
        cm.innerHTML = tableHtml(
          ['Actual \\ Predicted', 'Pred: No (0)', 'Pred: Yes (1)'],
          [
            ['Actual: No (139)', String(sel.cm[0][0]) + ' (TN)', String(sel.cm[0][1]) + ' (FP)'],
            ['Actual: Yes (61)', String(sel.cm[1][0]) + ' (FN)', String(sel.cm[1][1]) + ' (TP)']
          ]
        );
      }
      return;
    }

    if (e.target.closest('#export-pdf-btn')) {
      showToast('Opening print-ready PDF report');
      global.print();
      return;
    }

    var filterBtn = e.target.closest('[data-hist-filter]');
    if (filterBtn) {
      histFilter = filterBtn.getAttribute('data-hist-filter');
      var body = document.getElementById('history-dynamic-body');
      if (body) body.innerHTML = renderHistoryBodyHtml();
      return;
    }

    var cmpBtn = e.target.closest('[data-compare]');
    if (cmpBtn) {
      var ci = Number(cmpBtn.getAttribute('data-compare'));
      var pos = compareIndices.indexOf(ci);
      if (pos !== -1) compareIndices.splice(pos, 1);
      else if (compareIndices.length < 2) compareIndices.push(ci);
      else compareIndices = [compareIndices[1], ci];
      var hb = document.getElementById('history-dynamic-body');
      if (hb) hb.innerHTML = renderHistoryBodyHtml();
      showToast(compareIndices.length === 2 ? 'Comparing two saved applicants' : 'Comparing against Study Median');
      return;
    }

    if (e.target.closest('#clear-compare')) {
      compareIndices = [];
      var hbc = document.getElementById('history-dynamic-body');
      if (hbc) hbc.innerHTML = renderHistoryBodyHtml();
      return;
    }

    var tabBtn = e.target.closest('[data-chapter-tab]');
    if (tabBtn) {
      goToChapter(Number(tabBtn.getAttribute('data-chapter-tab')));
      return;
    }
    if (e.target.closest('[data-chapter-next]')) {
      if (validateChapter(activeChapter)) goToChapter(activeChapter + 1);
      return;
    }
    if (e.target.closest('[data-chapter-prev]')) {
      goToChapter(activeChapter - 1);
      return;
    }

    var presetBtn = e.target.closest('[data-preset]');
    if (presetBtn) {
      var pid = presetBtn.getAttribute('data-preset');
      var found = D.PRESETS.filter(function (p) { return p.id === pid; })[0];
      if (found) {
        activePresetId = pid;
        data = Object.assign({}, found.values);
        var pVal = D.score(data);
        sheet3d.update(data, th, true);
        stage.querySelectorAll('[data-preset]').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-preset') === pid);
        });
        var form = document.getElementById('loan-form');
        if (form) {
          Object.keys(data).forEach(function (k) {
            var el = form.elements[k];
            if (el) el.value = data[k];
          });
          triggerApprovalMeter('apply-meter', pVal, th);
          var contribSlot = document.getElementById('live-contrib-slot');
          var probReadout = document.getElementById('live-prob-readout');
          if (contribSlot) contribSlot.innerHTML = C.renderContributions(D.scoreTerms(data));
          if (probReadout) probReadout.textContent = Math.round(pVal * 100) + '% AT TH ' + Math.round(th * 100) + '%';
        }
        showToast('Loaded preset: ' + found.label);
      }
      return;
    }

    if (e.target.closest('#hero-reset-pose')) {
      sheet3d.resetPose();
      var rng = document.getElementById('hero-curl-range');
      if (rng) rng.value = '0.35';
      showToast('Folio angle reset');
      return;
    }

    var themeBtn = e.target.closest('[data-theme-choice]');
    if (themeBtn) {
      var choice = themeBtn.getAttribute('data-theme-choice');
      applyTheme(choice);
      stage.querySelectorAll('[data-theme-choice]').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-theme-choice') === choice);
      });
      showToast('Theme set to ' + (choice === 'light' ? 'Paper Light' : choice === 'dark' ? 'Charcoal Dark' : 'System Auto'));
      return;
    }

    var openBtn = e.target.closest('[data-open]');
    if (openBtn) {
      var idx = Number(openBtn.getAttribute('data-open'));
      if (hist[idx]) {
        current = hist[idx];
        navigateTo('result');
      }
      return;
    }

    var delOneBtn = e.target.closest('[data-del-one]');
    if (delOneBtn) {
      var di = Number(delOneBtn.getAttribute('data-del-one'));
      hist.splice(di, 1);
      compareIndices = [];
      D.save('liq_hist', hist);
      showToast('Removed record from history');
      var hbd = document.getElementById('history-dynamic-body');
      if (hbd) hbd.innerHTML = renderHistoryBodyHtml();
      return;
    }

    var clearBtn = e.target.closest('#clear-history');
    if (clearBtn) {
      if (clearBtn.dataset.sure === '1') {
        hist = [];
        current = null;
        compareIndices = [];
        D.save('liq_hist', hist);
        showToast('History cleared');
        renderRoute();
      } else {
        clearBtn.dataset.sure = '1';
        clearBtn.innerHTML = '<span class="material-symbols-sharp" aria-hidden="true">delete</span>Confirm delete';
      }
    }
  });

  navEl.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link || !magazine || isReducedMotion()) return;
    var dest = link.getAttribute('href').slice(1);
    if (!dest || dest === activeRoute) return;
    e.preventDefault();
    navEl.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    magazine.turnTo(dest);
  });

  navToggle.addEventListener('click', function () {
    var open = navEl.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.innerHTML = '<span class="material-symbols-sharp" aria-hidden="true">' + (open ? 'close' : 'menu') + '</span>';
  });

  themeToggle.addEventListener('click', cycleTheme);

  global.addEventListener('hashchange', renderRoute);

  /* Initialize full-screen interactive 3D magazine curl engine */
  magazine = new global.LoanIQMagazineCurl({
    getRoute: function () { return activeRoute || 'home'; },
    renderPageMarkup: function (key) { return VIEWS[key] ? VIEWS[key]() : ''; },
    onCommitRoute: function (dest) {
      skipNextCrossfade = true;
      if (location.hash.slice(1) !== dest) {
        location.hash = dest;
      } else {
        renderRoute();
      }
    },
    getStage: function () { return stage; }
  });

  applyTheme(themePref);
  buildGuilloche();
  initEditorialCursor();
  renderRoute();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      sheet3d.paint();
      positionNavIndicator();
    });
  }
})(window);
