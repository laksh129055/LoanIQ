/* LoanIQ Full-Screen Interactive 3D Magazine Page-Curl Engine
   Renders the ACTUAL live UI content across a two-page physical structure:
   - Real next/previous UI page sits immediately underneath the turning sheet.
   - Clipped stationary top sheet follows a dynamic angled fold crease.
   - 12-strip cylindrical 3D curved roll bends with directional lighting & cotton edge thickness.
   - Leading turned-back flap displays warm #D8D8D4/#B7B3A9 reverse stock + faint mirrored ink bleed-through.
   - Dynamic cast shadow slides directly across the revealed page underneath.
   - Drag left/right edges, touch, trackpad, edge hotspots, or [ / ] keys. */
(function (global) {
  'use strict';

  var STRIPS = 12;
  var EDGE_ZONE = 56;
  var TURN_THRESHOLD = 0.28;
  var SEQUENCE = ['home', 'apply', 'history', 'overview', 'analytics', 'model', 'threshold'];

  function MagazineCurl(options) {
    this.getRoute = options.getRoute;
    this.renderPageMarkup = options.renderPageMarkup;
    this.onCommitRoute = options.onCommitRoute;
    this.getStage = options.getStage;

    this.active = false;
    this.animating = false;
    this.dragging = false;
    this.direction = 1; /* 1 = turn forward (right->left), -1 = turn back (left->right) */
    this.progress = 0;
    this.targetProgress = 0;
    this.targetRoute = null;
    this.startX = 0;
    this.lastX = 0;
    this.lastTime = 0;
    this.velocity = 0;
    this.rafId = null;

    this.overlay = null;
    this.topClip = null;
    this.shadowEl = null;
    this.rollWrap = null;
    this.stripEls = [];
    this.flapEl = null;
    this.hotspotPrev = null;
    this.hotspotNext = null;

    this._mountHotspots();
    this._bindGlobalEvents();
  }

  MagazineCurl.prototype._isReduced = function () {
    return global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  MagazineCurl.prototype._neighborRoute = function (dir) {
    var cur = this.getRoute();
    var idx = SEQUENCE.indexOf(cur);
    if (idx === -1) return dir > 0 ? 'home' : 'threshold';
    var next = idx + dir;
    if (next < 0) next = SEQUENCE.length - 1;
    if (next >= SEQUENCE.length) next = 0;
    return SEQUENCE[next];
  };

  MagazineCurl.prototype._routeLabel = function (key) {
    var names = {
      home: 'Cover',
      apply: 'Apply',
      history: 'History',
      overview: 'Overview',
      analytics: 'Analytics',
      model: 'Model',
      threshold: 'Settings'
    };
    return names[key] || key;
  };

  MagazineCurl.prototype._mountHotspots = function () {
    var prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'mag-hotspot mag-hotspot-left';
    prev.setAttribute('aria-label', 'Turn to previous magazine page');
    prev.setAttribute('data-no-curl', 'true');
    prev.innerHTML = '<span class="material-symbols-sharp" aria-hidden="true">west</span><span class="mag-hotspot-text" data-mag-prev-label>PREV</span>';

    var next = document.createElement('button');
    next.type = 'button';
    next.className = 'mag-hotspot mag-hotspot-right';
    next.setAttribute('aria-label', 'Turn to next magazine page');
    next.setAttribute('data-no-curl', 'true');
    next.innerHTML = '<span class="mag-hotspot-text" data-mag-next-label>NEXT</span><span class="material-symbols-sharp" aria-hidden="true">east</span>';

    var self = this;
    prev.addEventListener('click', function () {
      self.turnTo(self._neighborRoute(-1), -1);
    });
    next.addEventListener('click', function () {
      self.turnTo(self._neighborRoute(1), 1);
    });

    document.body.appendChild(prev);
    document.body.appendChild(next);
    this.hotspotPrev = prev;
    this.hotspotNext = next;
    this.updateHotspots();
  };

  MagazineCurl.prototype.updateHotspots = function () {
    if (!this.hotspotPrev || !this.hotspotNext) return;
    var pKey = this._neighborRoute(-1);
    var nKey = this._neighborRoute(1);
    var pLbl = this.hotspotPrev.querySelector('[data-mag-prev-label]');
    var nLbl = this.hotspotNext.querySelector('[data-mag-next-label]');
    if (pLbl) pLbl.textContent = this._routeLabel(pKey).toUpperCase();
    if (nLbl) nLbl.textContent = this._routeLabel(nKey).toUpperCase();
    this.hotspotPrev.setAttribute('data-tooltip', 'Previous: ' + this._routeLabel(pKey) + ' ([)');
    this.hotspotNext.setAttribute('data-tooltip', 'Next: ' + this._routeLabel(nKey) + ' (])');
  };

  MagazineCurl.prototype._shouldIgnoreDragTarget = function (target) {
    if (!target || !target.closest) return true;
    return Boolean(target.closest('input, select, textarea, button, a, label, .sheet3d-stage, .archive-stage, .modal-card, [data-no-curl]'));
  };

  MagazineCurl.prototype._bindGlobalEvents = function () {
    var self = this;

    document.addEventListener('pointerdown', function (e) {
      if (self.animating || self.active) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      if (self._shouldIgnoreDragTarget(e.target)) return;
      if (e.clientY < 72) return; /* Ignore fixed top header */

      var vw = global.innerWidth || 1280;
      var dir = 0;
      if (e.clientX >= vw - EDGE_ZONE) dir = 1;
      else if (e.clientX <= EDGE_ZONE) dir = -1;
      if (!dir) return;

      self.dragging = true;
      self.startX = e.clientX;
      self.lastX = e.clientX;
      self.lastTime = performance.now();
      self.velocity = 0;
      self._beginCurl(self._neighborRoute(dir), dir);
      self._applyCurl(0.03);
    });

    document.addEventListener('pointermove', function (e) {
      if (!self.dragging || !self.active) return;
      var vw = global.innerWidth || 1280;
      var now = performance.now();
      var dt = Math.max(1, now - self.lastTime);
      var dx = e.clientX - self.lastX;
      self.velocity = (dx * -self.direction) / dt;
      self.lastX = e.clientX;
      self.lastTime = now;

      var travel = (self.startX - e.clientX) * self.direction;
      var prog = Math.max(0.01, Math.min(0.99, travel / Math.max(280, vw * 0.86)));
      self._applyCurl(prog);
    });

    function endPointer() {
      if (!self.dragging) return;
      self.dragging = false;
      var shouldTurn = self.progress >= TURN_THRESHOLD || self.velocity > 0.45;
      self._animateTo(shouldTurn ? 1 : 0, shouldTurn);
    }

    document.addEventListener('pointerup', endPointer);
    document.addEventListener('pointercancel', endPointer);
  };

  MagazineCurl.prototype._stripIds = function (root) {
    if (!root || !root.querySelectorAll) return;
    root.removeAttribute('id');
    var els = root.querySelectorAll('[id]');
    for (var i = 0; i < els.length; i++) {
      els[i].removeAttribute('id');
    }
  };

  MagazineCurl.prototype._beginCurl = function (targetRoute, dir) {
    if (this.active) this._destroyOverlay();

    this.active = true;
    this.direction = dir;
    this.targetRoute = targetRoute;
    this.progress = 0;

    var headerH = 72;
    var scrollY = global.scrollY || 0;
    var stage = this.getStage();
    var currentContent = stage ? stage.firstElementChild : null;

    var overlay = document.createElement('div');
    overlay.className = 'mag-curl-stage ' + (dir > 0 ? 'is-dir-next' : 'is-dir-prev');
    overlay.style.top = headerH + 'px';
    overlay.setAttribute('aria-hidden', 'true');

    /* 1. Under-page: ACTUAL rendered target page already resting underneath */
    var under = document.createElement('div');
    under.className = 'mag-under-page';
    var underInner = document.createElement('div');
    underInner.className = 'mag-under-inner';
    underInner.innerHTML = this.renderPageMarkup(targetRoute);
    this._stripIds(underInner);
    under.appendChild(underInner);
    overlay.appendChild(under);

    /* 2. Dynamic cast shadow falling onto the revealed page along the crease */
    var shadow = document.createElement('div');
    shadow.className = 'mag-cast-shadow';
    overlay.appendChild(shadow);

    /* 3. Stationary clipped portion of the CURRENT live page */
    var topClip = document.createElement('div');
    topClip.className = 'mag-top-clipped';
    var topInner = document.createElement('div');
    topInner.className = 'mag-top-inner';
    if (currentContent) {
      var topClone = currentContent.cloneNode(true);
      this._stripIds(topClone);
      topInner.appendChild(topClone);
    }
    topInner.style.transform = 'translate3d(0, -' + scrollY + 'px, 0)';
    topClip.appendChild(topInner);
    overlay.appendChild(topClip);

    /* 4. Real 12-strip 3D cylindrical bent paper roll + darker reverse flap */
    var rollWrap = document.createElement('div');
    rollWrap.className = 'mag-roll-assembly';

    var stripEls = [];
    for (var s = 0; s < STRIPS; s++) {
      var strip = document.createElement('div');
      strip.className = 'mag-roll-strip';
      var innerEdge = document.createElement('div');
      innerEdge.className = 'mag-roll-strip-shade';
      strip.appendChild(innerEdge);
      rollWrap.appendChild(strip);
      stripEls.push(strip);
    }

    /* Turning flat underside flap with faint horizontally-mirrored page bleed-through */
    var flap = document.createElement('div');
    flap.className = 'mag-flap-back';
    var bleed = document.createElement('div');
    bleed.className = 'mag-flap-bleed';
    if (currentContent) {
      var bleedClone = currentContent.cloneNode(true);
      this._stripIds(bleedClone);
      bleedClone.style.transform = 'translate3d(0, -' + scrollY + 'px, 0)';
      bleed.appendChild(bleedClone);
    }
    flap.appendChild(bleed);
    var flapHighlight = document.createElement('div');
    flapHighlight.className = 'mag-flap-edge-bevel';
    flap.appendChild(flapHighlight);
    rollWrap.appendChild(flap);

    overlay.appendChild(rollWrap);
    document.body.appendChild(overlay);
    document.body.classList.add('is-mag-curling');

    this.overlay = overlay;
    this.topClip = topClip;
    this.shadowEl = shadow;
    this.rollWrap = rollWrap;
    this.stripEls = stripEls;
    this.flapEl = flap;
  };

  /* Sutherland-Hodgman polygon clip of viewport [0,vw]x[0,vh] against half-plane a*x + b*y >= c */
  function clipRectHalfPlane(vw, vh, a, b, c) {
    var poly = [
      { x: 0, y: 0 },
      { x: vw, y: 0 },
      { x: vw, y: vh },
      { x: 0, y: vh }
    ];
    var out = [];
    for (var i = 0; i < poly.length; i++) {
      var cur = poly[i];
      var nxt = poly[(i + 1) % poly.length];
      var dCur = a * cur.x + b * cur.y - c;
      var dNxt = a * nxt.x + b * nxt.y - c;
      var inCur = dCur >= 0;
      var inNxt = dNxt >= 0;

      if (inCur && inNxt) {
        out.push(nxt);
      } else if (inCur && !inNxt) {
        var t1 = dCur / (dCur - dNxt);
        out.push({ x: cur.x + t1 * (nxt.x - cur.x), y: cur.y + t1 * (nxt.y - cur.y) });
      } else if (!inCur && inNxt) {
        var t2 = dCur / (dCur - dNxt);
        out.push({ x: cur.x + t2 * (nxt.x - cur.x), y: cur.y + t2 * (nxt.y - cur.y) });
        out.push(nxt);
      }
    }
    return out;
  }

  /* Find the two screen-edge endpoints where diagonal line a*x + b*y = c cuts [0,vw]x[0,vh] */
  function intersectCreaseEndpoints(vw, vh, a, b, c) {
    var pts = [];
    function pushUnique(x, y) {
      if (x < -0.5 || x > vw + 0.5 || y < -0.5 || y > vh + 0.5) return;
      for (var i = 0; i < pts.length; i++) {
        if (Math.hypot(pts[i].x - x, pts[i].y - y) < 1) return;
      }
      pts.push({ x: x, y: y });
    }
    if (Math.abs(a) > 1e-6) {
      pushUnique(c / a, 0);
      pushUnique((c - b * vh) / a, vh);
    }
    if (Math.abs(b) > 1e-6) {
      pushUnique(0, c / b);
      pushUnique(vw, (c - a * vw) / b);
    }
    return pts;
  }

  /* True diagonal corner-to-corner 3D curl:
     dir > 0 peels from top-right (vw, 0) diagonally down to bottom-left (0, vh).
     dir < 0 peels back from bottom-left (0, vh) up to top-right (vw, 0). */
  MagazineCurl.prototype._applyCurl = function (progress) {
    this.progress = progress;
    if (!this.overlay) return;

    var vw = global.innerWidth || 1280;
    var vh = (global.innerHeight || 900) - 72;
    var dir = this.direction;

    /* Normal vector pointing from top-right corner toward bottom-left corner */
    var a = -vw;
    var b = vh;
    var cMin = -vw * vw;   /* exact top-right corner (vw, 0) */
    var cMax = vh * vh;    /* exact bottom-left corner (0, vh) */

    /* Slight bleed padding past corners so roll clears edges seamlessly at 0 & 1 */
    var span = cMax - cMin;
    var pad = span * 0.08;
    var c = dir > 0
      ? (cMin - pad * 0.25) + progress * (span + pad * 1.45)
      : (cMax + pad * 0.25) - progress * (span + pad * 1.45);

    /* Clip remaining stationary current page */
    var clippedPoly = dir > 0
      ? clipRectHalfPlane(vw, vh, a, b, c)
      : clipRectHalfPlane(vw, vh, -a, -b, -c);

    if (clippedPoly.length >= 3) {
      var polyStr = clippedPoly.map(function (pt) {
        return ((pt.x / vw) * 100).toFixed(2) + '% ' + ((pt.y / vh) * 100).toFixed(2) + '%';
      }).join(', ');
      this.topClip.style.clipPath = 'polygon(' + polyStr + ')';
    } else {
      this.topClip.style.clipPath = 'polygon(0% 0%, 0% 0%, 0% 0%)';
    }

    /* Project crease line midpoint inside rotated local cylinder coordinates */
    var diagLen = Math.hypot(vw, vh);
    var creaseAngleDeg = (-Math.atan2(vh, vw) * 180) / Math.PI;
    var rollHeight = Math.ceil(diagLen * 1.45);

    var endpoints = intersectCreaseEndpoints(vw, vh, a, b, c);
    var midX, midY;
    if (endpoints.length >= 2) {
      midX = (endpoints[0].x + endpoints[1].x) * 0.5;
      midY = (endpoints[0].y + endpoints[1].y) * 0.5;
    } else {
      /* Smooth extrapolation just beyond top-right / bottom-left corners */
      var lenSq = a * a + b * b;
      midX = vw * 0.5 + (a * (c - (a * vw * 0.5 + b * vh * 0.5))) / lenSq;
      midY = vh * 0.5 + (b * (c - (a * vw * 0.5 + b * vh * 0.5))) / lenSq;
    }

    /* Cylindrical roll radius grows smoothly with lift then relaxes cleanly */
    var radius = Math.max(18, Math.min(86, 22 + Math.sin(progress * Math.PI) * 64));
    var arcLen = Math.PI * radius;
    var stripW = arcLen / STRIPS;

    this.rollWrap.style.left = midX.toFixed(1) + 'px';
    this.rollWrap.style.top = (midY - rollHeight * 0.5).toFixed(1) + 'px';
    this.rollWrap.style.height = rollHeight + 'px';
    this.rollWrap.style.transform = 'translate3d(0, 0, 0) rotateZ(' + creaseAngleDeg.toFixed(2) + 'deg)';

    /* Place each of the 12 strips along the real 3D cylinder perpendicular to diagonal crease */
    var lastX = 0;
    var lastZ = 0;
    for (var s = 0; s < STRIPS; s++) {
      var tMid = ((s + 0.5) / STRIPS) * Math.PI;
      var sx = radius * Math.sin(tMid) * dir;
      var sz = radius * (1 - Math.cos(tMid));
      var rotDeg = -(tMid * 180) / Math.PI * dir;

      /* Subtle paper shading: bright highlight ridge along crest, warm taupe near fold */
      var lum = 0.72 + 0.28 * Math.cos(tMid - 0.85);
      var rC = Math.round(183 + (240 - 183) * lum);
      var gC = Math.round(179 + (240 - 179) * lum);
      var bC = Math.round(169 + (238 - 169) * lum);

      var stripEl = this.stripEls[s];
      stripEl.style.width = (stripW + 1.5).toFixed(1) + 'px';
      stripEl.style.backgroundColor = 'rgb(' + rC + ',' + gC + ',' + bC + ')';
      stripEl.style.transform =
        'translate3d(' + (sx - stripW * 0.5).toFixed(1) + 'px, 0, ' + sz.toFixed(1) + 'px) rotateY(' + rotDeg.toFixed(2) + 'deg)';

      if (s === STRIPS - 1) {
        lastX = radius * Math.sin(Math.PI) * dir;
        lastZ = radius * 2;
      }
    }

    /* Flat underside turned-back flap extends smoothly off the diagonal crest */
    var flapW = Math.max(24, Math.min(diagLen * 0.85, progress * diagLen * 0.96));
    this.flapEl.style.width = flapW.toFixed(1) + 'px';
    if (dir > 0) {
      this.flapEl.style.left = (lastX - flapW).toFixed(1) + 'px';
    } else {
      this.flapEl.style.left = lastX.toFixed(1) + 'px';
    }
    this.flapEl.style.transform = 'translate3d(0, 0, ' + lastZ.toFixed(1) + 'px)';

    /* Dynamic diagonal cast shadow onto revealed page right beside the lifting fold */
    var shW = 32 + Math.sin(progress * Math.PI) * 116;
    var shAlpha = 0.08 + Math.sin(progress * Math.PI) * 0.25;
    this.shadowEl.style.width = shW.toFixed(1) + 'px';
    this.shadowEl.style.height = rollHeight + 'px';
    this.shadowEl.style.top = (midY - rollHeight * 0.5).toFixed(1) + 'px';
    this.shadowEl.style.left = (dir > 0 ? midX - 8 : midX - shW + 8).toFixed(1) + 'px';
    this.shadowEl.style.transformOrigin = (dir > 0 ? '8px' : (shW - 8) + 'px') + ' center';
    this.shadowEl.style.transform = 'rotateZ(' + creaseAngleDeg.toFixed(2) + 'deg)';
    this.shadowEl.style.opacity = shAlpha.toFixed(3);
  };

  MagazineCurl.prototype._animateTo = function (goal, commit) {
    var self = this;
    this.animating = true;
    var start = this.progress;
    var lastFrame = null;
    var elapsed = 0;
    /* Deliberate luxury magazine flip: calm lift, unhurried sweeping roll, gentle settle */
    var remaining = Math.abs(goal - start);
    var dur = commit
      ? Math.max(980, remaining * 1650)
      : Math.max(540, remaining * 920);

    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function step(now) {
      if (lastFrame === null) {
        lastFrame = now;
        self.rafId = global.requestAnimationFrame(step);
        return;
      }
      /* Clamp per-frame delta so initial layout/paint never skips the opening sweep */
      var dt = Math.min(40, Math.max(0, now - lastFrame));
      lastFrame = now;
      elapsed += dt;

      var t = Math.min(1, elapsed / dur);
      var eased = easeInOutCubic(t);
      var p = start + (goal - start) * eased;
      self._applyCurl(p);

      if (t < 1) {
        self.rafId = global.requestAnimationFrame(step);
      } else {
        var dest = self.targetRoute;
        self.animating = false;
        self._destroyOverlay();
        if (commit && dest) {
          self.onCommitRoute(dest);
          self.updateHotspots();
        }
      }
    }
    this.rafId = global.requestAnimationFrame(step);
  };

  MagazineCurl.prototype._destroyOverlay = function () {
    if (this.rafId) {
      global.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.overlay && this.overlay.parentNode) {
      this.overlay.parentNode.removeChild(this.overlay);
    }
    document.body.classList.remove('is-mag-curling');
    this.overlay = null;
    this.topClip = null;
    this.shadowEl = null;
    this.rollWrap = null;
    this.stripEls = [];
    this.flapEl = null;
    this.active = false;
  };

  MagazineCurl.prototype.turnTo = function (targetRoute, explicitDir) {
    if (!targetRoute || targetRoute === this.getRoute() || this.active || this.animating) return;
    if (this._isReduced()) {
      this.onCommitRoute(targetRoute);
      this.updateHotspots();
      return;
    }
    var curIdx = SEQUENCE.indexOf(this.getRoute());
    var tgtIdx = SEQUENCE.indexOf(targetRoute);
    var dir = explicitDir || (tgtIdx >= curIdx ? 1 : -1);
    this._beginCurl(targetRoute, dir);
    this._applyCurl(0.02);
    this._animateTo(1, true);
  };

  global.LoanIQMagazineCurl = MagazineCurl;
})(window);
