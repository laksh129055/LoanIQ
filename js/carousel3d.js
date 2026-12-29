/* LoanIQ Band 4: Cinematic 3D Editorial Portfolio Showcase
   - Near-black (#080909) exhibition gallery environment with subtle film grain & ambient light
   - Separate asymmetric oversized background typography layers (19vw):
       LEFT layer: brighter (0.76), subtle optical chromatic aberration & slight horizontal blur
       RIGHT layer: darker charcoal (0.18), deeper depth blur receding into darkness
   - Large floating off-white (#F0F0ED) rectangular exhibition panels (+40% larger)
   - Asymmetric CSS 3D depth arrangement (tilted-back top panel, dominant central panel, offset lower panel)
   - Preserves all 4 existing LoanIQ slides, routes, images, scroll runway, buttons, drag & keys */
(function (global) {
  'use strict';

  var SLIDES = [
    {
      index: '001',
      route: 'apply',
      wmLeft: 'ASS',
      wmRight: 'ESS',
      leftMeta: 'INTERACTIVE FORM',
      rightMeta: '18 INPUT FIELDS',
      coord: 'SEC 04 · 01.00',
      category: 'FOLIO ENGINE',
      title: 'Live Application Sheet',
      caption: 'Adjust applicant details and watch the trained Logistic Regression probability update live on the curling folio.',
      stat: '18',
      statNum: 18,
      statDec: 0,
      statSuffix: '',
      statUnit: 'FEATURES',
      image: 'assets/photo-application.jpg'
    },
    {
      index: '002',
      route: 'overview',
      wmLeft: 'REC',
      wmRight: 'ORD',
      leftMeta: 'TRAINING CORPUS',
      rightMeta: 'HOLDOUT SUMMARY',
      coord: 'SEC 04 · 02.00',
      category: 'DATASET STUDY',
      title: '1,000 Study Records',
      caption: '950 raw non-null labels plus 50 imputed as No in the notebook (702 rejected, 298 approved).',
      stat: '29.8%',
      statNum: 29.8,
      statDec: 1,
      statSuffix: '%',
      statUnit: 'APPROVAL RATE',
      image: 'assets/loan-blocks.jpg'
    },
    {
      index: '003',
      route: 'analytics',
      wmLeft: 'SPR',
      wmRight: 'EAD',
      leftMeta: 'DISTRIBUTIONS',
      rightMeta: 'QUARTILES',
      coord: 'SEC 04 · 03.00',
      category: 'OUTCOME PATTERNS',
      title: 'Patterns by Outcome',
      caption: 'Compare applicant income bins, loan size brackets, credit tiers, and debt-to-income quartiles.',
      stat: '0.25',
      statNum: 0.25,
      statDec: 2,
      statSuffix: '',
      statUnit: 'APPROVED MED DTI',
      image: 'assets/photo-calculator.jpg'
    },
    {
      index: '004',
      route: 'model',
      wmLeft: 'LOG',
      wmRight: 'IT',
      leftMeta: 'EVALUATION',
      rightMeta: '80 / 20 SPLIT',
      coord: 'SEC 04 · 04.00',
      category: 'MODEL BENCHMARK',
      title: 'Three Algorithms Tested',
      caption: 'Logistic Regression scored 87.0% accuracy, 78.7% precision, and 78.7% recall (90.7% ROC-AUC) on the 200-row holdout.',
      stat: '87.0%',
      statNum: 87.0,
      statDec: 1,
      statSuffix: '%',
      statUnit: 'ACCURACY',
      image: 'assets/photo-contract.jpg'
    }
  ];

  function createCarousel(root, onNavigate) {
    if (!root) return null;

    var track = root.closest('[data-archive-track]') || root;
    var active = 0;
    var currentOffset = 0;
    var targetOffset = 0;
    var rafId = null;
    var lastTime = performance.now();
    var dragging = false;
    var startY = 0;
    var dragMoved = 0;
    var tiltX = 0;
    var tiltY = 0;
    var targetTiltX = 0;
    var targetTiltY = 0;
    var scrollProgress = 0;
    var countRaf = null;
    var manualOverrideUntil = 0;

    var plates = Array.prototype.slice.call(root.querySelectorAll('.exhibit-plate'));
    var counterEl = root.querySelector('[data-carousel-count]');
    var wmLeftEl = root.querySelector('[data-wm-left]');
    var wmRightEl = root.querySelector('[data-wm-right]');
    var wmWrapEl = root.querySelector('[data-wm-stage]');
    var metaLeftEl = root.querySelector('[data-carousel-left]');
    var coordEl = root.querySelector('[data-carousel-coord]');
    var pctEl = root.querySelector('[data-carousel-scroll-pct]');
    var railFillEl = root.querySelector('[data-carousel-rail-fill]');
    var captionEl = root.querySelector('[data-carousel-caption]');
    var openBtn = root.querySelector('[data-carousel-open]');
    var spotlightEl = root.querySelector('[data-carousel-spotlight]');
    var reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var isTouch = global.matchMedia && global.matchMedia('(hover: none)').matches;

    function animateActiveStat(idx) {
      var plate = plates[idx];
      if (!plate) return;
      var numEl = plate.querySelector('[data-plate-stat-num]');
      if (!numEl) return;
      var s = SLIDES[idx];
      if (reduced) {
        numEl.textContent = s.stat;
        return;
      }
      if (countRaf) global.cancelAnimationFrame(countRaf);
      var start = performance.now();
      var dur = 680;
      function step(now) {
        var t = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - t, 3);
        var val = s.statNum * eased;
        numEl.textContent = (s.statDec > 0 ? val.toFixed(s.statDec) : Math.round(val).toString()) + s.statSuffix;
        if (t < 1) countRaf = global.requestAnimationFrame(step);
      }
      countRaf = global.requestAnimationFrame(step);
    }

    function syncReadout(triggerStat) {
      var slide = SLIDES[active];
      if (counterEl) counterEl.textContent = slide.index + ' / 00' + SLIDES.length;
      if (wmLeftEl && wmLeftEl.textContent !== slide.wmLeft) wmLeftEl.textContent = slide.wmLeft;
      if (wmRightEl && wmRightEl.textContent !== slide.wmRight) wmRightEl.textContent = slide.wmRight;
      if (metaLeftEl) metaLeftEl.textContent = slide.leftMeta;
      if (coordEl) coordEl.textContent = slide.coord;
      if (captionEl) captionEl.textContent = slide.caption;
      if (openBtn) openBtn.setAttribute('href', '#' + slide.route);
      if (triggerStat) animateActiveStat(active);
    }

    function setIndex(next, scrollToTrack) {
      var n = SLIDES.length;
      var clamped = Math.max(0, Math.min(n - 1, ((next % n) + n) % n));
      var changed = clamped !== active;
      active = clamped;
      targetOffset = clamped;
      syncReadout(changed);

      if (scrollToTrack && track !== root && !reduced) {
        var rect = track.getBoundingClientRect();
        var vh = global.innerHeight || 900;
        var headerH = 72;
        var maxScroll = Math.max(0, track.offsetHeight - (vh - headerH));
        if (maxScroll > 120) {
          var trackTopDoc = rect.top + (global.scrollY || 0) - headerH;
          var goalY = trackTopDoc + (clamped / (n - 1)) * maxScroll;
          manualOverrideUntil = performance.now() + 920;
          global.scrollTo({ top: Math.max(0, goalY), behavior: 'smooth' });
        }
      }
    }

    function readScrollProgress() {
      if (track === root || reduced) return;
      var rect = track.getBoundingClientRect();
      var vh = global.innerHeight || 900;
      var headerH = 72;
      var scrollable = Math.max(1, track.offsetHeight - (vh - headerH));
      scrollProgress = Math.max(0, Math.min(1, (headerH - rect.top) / scrollable));

      if (railFillEl) railFillEl.style.transform = 'scaleX(' + scrollProgress.toFixed(4) + ')';
      if (pctEl) {
        var pctStr = String(Math.round(scrollProgress * 100));
        pctEl.textContent = 'DEPTH ' + (pctStr.length < 2 ? '0' + pctStr : pctStr) + '%';
      }

      if (rect.top <= headerH + vh * 0.15 && rect.bottom >= headerH + vh * 0.25) {
        if (performance.now() > manualOverrideUntil && !dragging) {
          var mapped = scrollProgress * (SLIDES.length - 1);
          targetOffset = mapped;
          var nearest = Math.round(mapped);
          if (nearest !== active && nearest >= 0 && nearest < SLIDES.length) {
            active = nearest;
            syncReadout(true);
          }
        }
      }
    }

    /* True asymmetric exhibition-panel 3D spatial placement */
    function applyTransforms() {
      var isMobile = (global.innerWidth || 1440) <= 760;

      plates.forEach(function (plate, i) {
        var diff = i - currentOffset;
        var absD = Math.abs(diff);
        var isCenter = absD < 0.45;

        if (isMobile) {
          /* Calm, readable touch layout on narrow mobile screens */
          var my = diff * 340;
          var mScale = Math.max(0.86, 1 - absD * 0.1);
          var mOp = Math.max(0.08, 1 - absD * 0.65);
          plate.style.transform =
            'translate(-50%, -50%) translate3d(0, ' + my.toFixed(1) + 'px, 0) scale(' + mScale.toFixed(3) + ')';
          plate.style.opacity = mOp.toFixed(3);
          plate.style.zIndex = String(Math.round(30 - absD * 8));
          plate.classList.toggle('is-active', isCenter);
          return;
        }

        /* Distinct asymmetric angles & offsets matching floating exhibition panels */
        var tx, ty, tz, rx, ry, sc, op;

        if (diff <= 0) {
          /* Upper / previous plate recedes backward, tilted like Reference Image 3 top card */
          var u = -diff; /* 0 = center, 1 = upper back, 2 = far upper */
          tx = Math.min(44, u * 30);
          ty = -u * 268 - Math.max(0, u - 1) * 32;
          tz = 56 - u * 290;
          rx = 1.2 + Math.min(24, u * 17.5);
          ry = -1.6 - Math.min(8, u * 3.8);
          sc = Math.max(0.58, 1 - u * 0.25);
          op = Math.max(0.0, 1 - u * 0.28 - Math.max(0, u - 1.1) * 0.65);
        } else {
          /* Lower / next plate drifts offset slightly left and lower into background */
          var d = diff;
          tx = -Math.min(40, d * 26);
          ty = d * 276 + Math.max(0, d - 1) * 36;
          tz = 56 - d * 300;
          rx = 1.2 - Math.min(22, d * 16.0);
          ry = -1.6 + Math.min(7, d * 4.2);
          sc = Math.max(0.58, 1 - d * 0.26);
          op = Math.max(0.0, 1 - d * 0.38 - Math.max(0, d - 1.1) * 0.58);
        }

        if (isCenter && !isTouch) {
          rx += tiltX;
          ry += tiltY;
        }

        plate.style.transform =
          'translate(-50%, -50%) translate3d(' + tx.toFixed(1) + 'px, ' + ty.toFixed(1) + 'px, ' + tz.toFixed(1) + 'px) ' +
          'rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
        plate.style.opacity = op.toFixed(3);
        plate.style.zIndex = String(Math.round(30 - absD * 9));
        plate.classList.toggle('is-active', isCenter);
      });

      /* Slower parallax drift across split left/right oversized background typography */
      if (wmWrapEl) {
        var driftX = (currentOffset - 1.5) * -32;
        var driftY = -50 + (scrollProgress - 0.5) * 14;
        wmWrapEl.style.transform = 'translate3d(' + driftX.toFixed(1) + 'px, ' + driftY.toFixed(2) + '%, 0)';
      }
      if (wmLeftEl && wmRightEl) {
        var splitSpread = (scrollProgress - 0.5) * -18;
        wmLeftEl.style.transform = 'translate3d(' + splitSpread.toFixed(1) + 'px, 0, 0)';
        wmRightEl.style.transform = 'translate3d(' + (-splitSpread * 1.4).toFixed(1) + 'px, 0, 0)';
      }
    }

    function tick(now) {
      if (!document.body.contains(root)) {
        global.cancelAnimationFrame(rafId);
        if (countRaf) global.cancelAnimationFrame(countRaf);
        return;
      }
      var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      readScrollProgress();

      var k = reduced ? 1 : 1 - Math.exp(-6.2 * dt);
      var kt = reduced ? 1 : 1 - Math.exp(-8.0 * dt);
      currentOffset += (targetOffset - currentOffset) * k;
      tiltX += (targetTiltX - tiltX) * kt;
      tiltY += (targetTiltY - tiltY) * kt;

      applyTransforms();
      rafId = global.requestAnimationFrame(tick);
    }

    root.addEventListener('pointermove', function (e) {
      if (reduced || isTouch) return;
      var rect = root.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = (e.clientX - rect.left) / rect.width - 0.5;
      var ny = (e.clientY - rect.top) / rect.height - 0.5;

      /* Subtle exhibition tilt */
      targetTiltY = nx * 7.5;
      targetTiltX = -ny * 5.5;

      if (spotlightEl) {
        spotlightEl.style.transform =
          'translate3d(' + (nx * 160).toFixed(1) + 'px, ' + (ny * 100).toFixed(1) + 'px, 0)';
      }

      if (dragging) {
        var dy = e.clientY - startY;
        dragMoved = Math.max(dragMoved, Math.abs(dy));
        if (Math.abs(dy) > 64) {
          setIndex(active + (dy < 0 ? 1 : -1), true);
          startY = e.clientY;
        }
      }
    });

    root.addEventListener('pointerleave', function () {
      targetTiltX = 0;
      targetTiltY = 0;
      dragging = false;
      if (spotlightEl) spotlightEl.style.transform = 'translate3d(0, 0, 0)';
    });

    root.addEventListener('click', function (e) {
      if (dragMoved > 12) return;
      var prev = e.target.closest('[data-carousel-prev]');
      if (prev) { setIndex(active - 1, true); return; }
      var next = e.target.closest('[data-carousel-next]');
      if (next) { setIndex(active + 1, true); return; }
      var openLink = e.target.closest('[data-carousel-open]');
      if (openLink) {
        e.preventDefault();
        onNavigate(SLIDES[active].route);
        return;
      }
      var plate = e.target.closest('.exhibit-plate');
      if (plate) {
        var idx = Number(plate.getAttribute('data-plate-idx'));
        if (idx === active) onNavigate(SLIDES[idx].route);
        else setIndex(idx, true);
      }
    });

    root.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button, a')) return;
      dragging = true;
      startY = e.clientY;
      dragMoved = 0;
    });

    global.addEventListener('pointerup', function () {
      dragging = false;
    });

    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        setIndex(active + 1, true);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setIndex(active - 1, true);
      } else if (e.key === 'Enter') {
        onNavigate(SLIDES[active].route);
      }
    });

    syncReadout(false);
    applyTransforms();
    rafId = global.requestAnimationFrame(tick);

    return {
      destroy: function () {
        if (rafId) global.cancelAnimationFrame(rafId);
        if (countRaf) global.cancelAnimationFrame(countRaf);
      }
    };
  }

  function renderCarouselMarkup() {
    var platesHtml = SLIDES.map(function (s, i) {
      return (
        '<button type="button" class="exhibit-plate' + (i === 0 ? ' is-active' : '') + '" data-plate-idx="' + i + '" aria-label="View ' + s.title + '">' +
        '<span class="exhibit-edge-light" aria-hidden="true"></span>' +
        '<span class="exhibit-corner ec-tl" aria-hidden="true"></span>' +
        '<span class="exhibit-corner ec-tr" aria-hidden="true"></span>' +
        '<span class="exhibit-corner ec-bl" aria-hidden="true"></span>' +
        '<span class="exhibit-corner ec-br" aria-hidden="true"></span>' +
        '<span class="exhibit-inner">' +
        '<span class="exhibit-top-meta">' +
        '<span>' + s.index + ' / ' + s.category + '</span>' +
        '<span>' + s.rightMeta + '</span>' +
        '</span>' +
        '<span class="exhibit-body">' +
        '<span class="exhibit-text-col">' +
        '<span class="exhibit-stat"><span data-plate-stat-num>' + s.stat + '</span><small>' + s.statUnit + '</small></span>' +
        '<span class="exhibit-title">' + s.title + '</span>' +
        '<span class="exhibit-desc">' + s.caption + '</span>' +
        '</span>' +
        '<span class="exhibit-media-frame">' +
        '<span class="exhibit-media-img" style="background-image:url(\'' + s.image + '\')" aria-hidden="true"></span>' +
        '<span class="exhibit-media-tag">' + s.index + '</span>' +
        '</span>' +
        '</span>' +
        '<span class="exhibit-foot">' +
        '<span class="exhibit-rule" aria-hidden="true"></span>' +
        '<span class="exhibit-cta"><span>OPEN ' + s.route.toUpperCase() + '</span><span class="material-symbols-sharp" aria-hidden="true">east</span></span>' +
        '</span>' +
        '</span>' +
        '</button>'
      );
    }).join('');

    return (
      '<div class="archive-scroll-track exhibit-scroll-track" data-archive-track>' +
      '<section class="band archive-band exhibit-band stack-band stack-band-4" aria-label="Interactive 3D editorial showcase" tabindex="0">' +
      '<div class="exhibit-grain" aria-hidden="true"></div>' +
      '<div class="exhibit-ambient" data-carousel-spotlight aria-hidden="true"></div>' +
      '<div class="band-edge-mask-top exhibit-mask-top" aria-hidden="true"></div>' +
      '<div class="band-edge-mask-bottom exhibit-mask-bottom" aria-hidden="true"></div>' +

      /* Separate oversized background typography layers strictly behind panels */
      '<div class="exhibit-wm-stage" data-wm-stage aria-hidden="true">' +
      '<span class="exhibit-wm-left" data-wm-left>' + SLIDES[0].wmLeft + '</span>' +
      '<span class="exhibit-wm-gap" aria-hidden="true"></span>' +
      '<span class="exhibit-wm-right" data-wm-right>' + SLIDES[0].wmRight + '</span>' +
      '</div>' +

      '<div class="container archive-layout exhibit-layout">' +
      '<div class="archive-top-chrome">' +
      '<div class="archive-header exhibit-header">' +
      '<span class="micro exhibit-meta" data-carousel-left>INTERACTIVE FORM</span>' +
      '<span class="micro exhibit-meta exhibit-coord" data-carousel-coord>SEC 04 · 01.00</span>' +
      '<span class="micro exhibit-meta" data-carousel-scroll-pct>DEPTH 00%</span>' +
      '<span class="micro exhibit-meta" data-carousel-count>001 / 004</span>' +
      '</div>' +
      '<div class="archive-progress-rail exhibit-rail" aria-hidden="true"><span class="archive-progress-fill" data-carousel-rail-fill></span></div>' +
      '</div>' +

      '<div class="exhibit-stage">' +
      '<span class="reg-mark reg-tl exhibit-reg" aria-hidden="true"></span>' +
      '<span class="reg-mark reg-tr exhibit-reg" aria-hidden="true"></span>' +
      '<span class="reg-mark reg-bl exhibit-reg" aria-hidden="true"></span>' +
      '<span class="reg-mark reg-br exhibit-reg" aria-hidden="true"></span>' +
      '<span class="exhibit-axis-label exhibit-axis-l" aria-hidden="true">GALLERY VIEW</span>' +
      '<span class="exhibit-axis-label exhibit-axis-r" aria-hidden="true">MAY · FOLIO 04</span>' +
      '<div class="exhibit-perspective">' + platesHtml + '</div>' +
      '</div>' +

      '<div class="archive-footer exhibit-footer">' +
      '<p class="exhibit-caption" data-carousel-caption>' + SLIDES[0].caption + '</p>' +
      '<div class="archive-controls">' +
      '<button type="button" class="icon-btn icon-btn-dark" data-carousel-prev aria-label="Previous panel">' +
      '<span class="material-symbols-sharp" aria-hidden="true">west</span>' +
      '</button>' +
      '<button type="button" class="icon-btn icon-btn-dark" data-carousel-next aria-label="Next panel">' +
      '<span class="material-symbols-sharp" aria-hidden="true">east</span>' +
      '</button>' +
      '<a class="btn btn-light" data-carousel-open href="#apply">Open section</a>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</section>' +
      '</div>'
    );
  }

  global.LoanIQCarousel = {
    SLIDES: SLIDES,
    renderMarkup: renderCarouselMarkup,
    mount: createCarousel
  };
})(window);
