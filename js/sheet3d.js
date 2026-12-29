/* Physical 3D curling editorial ledger folio (Three.js r128)
   Features:
   - True paper thickness (front face + offset darker underside + 4 stitched edge rim strips)
   - Slightly darker cotton underside texture with faint reversed register bleed-through
   - Dynamic contact shadow plane tracking the live curling fold
   - Grazing crease light catching subtle light reflection along the rolled edge
   - Perspective distortion responding to pointer angle
   - Interactive-only manipulation with smooth spring return on release (no auto-turning)
   - 900ms approval meter & numeral fill animation from zero whenever inputs change */
(function (global) {
  'use strict';

  var W_SHEET = 4.1;
  var H_SHEET = 4.92;
  var SEG_X = 120;
  var SEG_Y = 56;
  var PAGE_THICKNESS = 0.032;

  function LoanIQSheet3D() {
    this.stage = document.createElement('div');
    this.stage.className = 'sheet3d-stage';
    this.stage.setAttribute('role', 'region');
    this.stage.setAttribute('aria-label', 'Interactive 3D loan application sheet. Move pointer or drag horizontally to curl and rotate.');

    this.cv = document.createElement('canvas');
    this.cv.width = 1200;
    this.cv.height = 1440;

    this.backCv = document.createElement('canvas');
    this.backCv.width = 600;
    this.backCv.height = 720;

    this.shadowCv = document.createElement('canvas');
    this.shadowCv.width = 512;
    this.shadowCv.height = 640;

    this.grainCanvas = this._buildGrainCanvas();
    this._paintBackTexture();

    this.tex = null;
    this.backTex = null;
    this.shadowTex = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.frontGeom = null;
    this.backGeom = null;
    this.edgeGeoms = null;
    this.basePos = null;
    this.group = null;
    this.shadowMesh = null;
    this.shadowMat = null;
    this.creaseLight = null;

    this.data = null;
    this.threshold = 0.5;
    this.useWebGL = false;
    this.mounted = false;
    this.rafId = null;
    this.lastTime = 0;

    /* Rest pose: composed crisp folio with subtle tactile corner curl */
    this.restCurl = 0.64;
    this.restRotY = -0.16;
    this.restRotX = -0.04;

    /* Interactive spring state (zero auto-turning or idle oscillation) */
    this.curl = this.restCurl;
    this.targetCurl = this.restCurl;
    this.scrollCurlOffset = 0;
    this.rotY = this.restRotY;
    this.targetRotY = this.restRotY;
    this.rotX = this.restRotX;
    this.targetRotX = this.restRotX;
    this.camX = 0;
    this.targetCamX = 0;
    this.camY = 0;
    this.targetCamY = 0;

    this.pointerActive = false;
    this.dragging = false;
    this.dragLastX = 0;
    this.dragLastY = 0;
    this.manualCurlBias = 0;
    this.dirtyGeometry = true;

    /* 900ms approval meter fill animation state */
    this.targetProb = 0.57;
    this.displayProb = 0.57;
    this.meterStartTime = 0;
    this.meterAnimating = false;
    this.meterDuration = 900;

    this._bindEvents();
  }

  LoanIQSheet3D.prototype._buildGrainCanvas = function () {
    var g = document.createElement('canvas');
    g.width = 256;
    g.height = 256;
    var ctx = g.getContext('2d');
    var img = ctx.createImageData(256, 256);
    var d = img.data;
    var seed = 4219;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    for (var i = 0; i < d.length; i += 4) {
      var v = Math.floor(205 + (rand() - 0.5) * 44);
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 20;
    }
    ctx.putImageData(img, 0, 0);
    return g;
  };

  /* Darker matte cotton underside with faint reversed ledger rules for physical authenticity */
  LoanIQSheet3D.prototype._paintBackTexture = function () {
    var ctx = this.backCv.getContext('2d');
    var W = this.backCv.width;
    var H = this.backCv.height;

    ctx.fillStyle = '#B7B3A9';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#6c757d';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, W - 20, H - 20);

    /* Faint ghosted reverse ledger ruling matching front sheet rhythm */
    ctx.fillStyle = 'rgba(37, 41, 42, 0.14)';
    ctx.fillRect(W - 254, 0, 254, H);

    ctx.strokeStyle = 'rgba(73, 80, 87, 0.18)';
    for (var y = 140; y <= H - 90; y += 62) {
      ctx.beginPath();
      ctx.moveTo(42, y);
      ctx.lineTo(W - 42, y);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(52, 58, 64, 0.25)';
    ctx.font = '500 11px Archivo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ARCHIVAL COTTON STOCK · REVERSE', W / 2, H - 36);

    var pat = ctx.createPattern(this.grainCanvas, 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, W, H);
    }
  };

  /* Dynamic ground/under-curl shadow canvas updated smoothly with fold position */
  LoanIQSheet3D.prototype._paintShadowCanvas = function (foldRatio) {
    var ctx = this.shadowCv.getContext('2d');
    var W = this.shadowCv.width;
    var H = this.shadowCv.height;
    ctx.clearRect(0, 0, W, H);

    /* Sheet body base shadow using layered translucent #212529 sheets (soft feathered edge) */
    var xBase = 56;
    var yBase = 48;
    var wBase = W - 112;
    var hBase = H - 96;

    for (var s = 4; s >= 1; s--) {
      var pad = s * 6;
      ctx.fillStyle = 'rgba(33, 37, 41, ' + (0.045 - s * 0.008).toFixed(3) + ')';
      ctx.fillRect(xBase - pad * 0.5, yBase - pad * 0.4 + s * 4, wBase + pad, hBase + pad);
    }

    /* Darker concentrated shadow band right underneath the lifting curling edge */
    var curlX = xBase + wBase * Math.max(0.22, Math.min(0.95, 1 - foldRatio * 0.42));
    var bandW = 28 + foldRatio * 58;
    for (var b = 5; b >= 1; b--) {
      var bw = bandW * (b / 5);
      ctx.fillStyle = 'rgba(33, 37, 41, ' + (0.055 * (1 - b / 6)).toFixed(3) + ')';
      ctx.fillRect(curlX - bw * 0.65, yBase + 6, bw, hBase - 12);
    }

    if (this.shadowTex) this.shadowTex.needsUpdate = true;
  };

  LoanIQSheet3D.prototype.init = function () {
    if (!global.THREE) {
      this.stage.appendChild(this.cv);
      this.cv.className = 'sheet3d-fallback';
      this.useWebGL = false;
      return;
    }

    var T = global.THREE;
    try {
      var renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
      this.stage.appendChild(renderer.domElement);

      var scene = new T.Scene();
      /* Wider 38deg FOV amplifies perspective foreshortening as the curled corner approaches */
      var camera = new T.PerspectiveCamera(38, 1, 0.1, 60);
      camera.position.set(0, 0, 7.6);

      var frontGeom = new T.PlaneGeometry(W_SHEET, H_SHEET, SEG_X, SEG_Y);
      var backGeom = new T.PlaneGeometry(W_SHEET, H_SHEET, SEG_X, SEG_Y);
      var basePos = frontGeom.attributes.position.array.slice();

      /* Four thin paper edge rim strips closing the front and back meshes into a solid sheet */
      var edgeRight = new T.PlaneGeometry(PAGE_THICKNESS, H_SHEET, 1, SEG_Y);
      var edgeLeft = new T.PlaneGeometry(PAGE_THICKNESS, H_SHEET, 1, SEG_Y);
      var edgeTop = new T.PlaneGeometry(W_SHEET, PAGE_THICKNESS, SEG_X, 1);
      var edgeBottom = new T.PlaneGeometry(W_SHEET, PAGE_THICKNESS, SEG_X, 1);

      var tex = new T.CanvasTexture(this.cv);
      var backTex = new T.CanvasTexture(this.backCv);
      var shadowTex = new T.CanvasTexture(this.shadowCv);
      var maxAniso = renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
      tex.anisotropy = maxAniso;
      backTex.anisotropy = maxAniso;

      /* Subtle paper sheen catches light along the rolled crease without plastic gloss */
      var frontMat = new T.MeshStandardMaterial({
        map: tex,
        roughness: 0.68,
        metalness: 0.02,
        side: T.FrontSide
      });

      var backMat = new T.MeshStandardMaterial({
        map: backTex,
        color: 0xD8D8D4,
        roughness: 0.92,
        metalness: 0.0,
        side: T.BackSide
      });

      var edgeMat = new T.MeshStandardMaterial({
        color: 0xB7B3A9,
        roughness: 0.86,
        metalness: 0.0,
        side: T.DoubleSide
      });

      var shadowMat = new T.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false
      });
      var shadowMesh = new T.Mesh(new T.PlaneGeometry(W_SHEET * 1.24, H_SHEET * 1.18), shadowMat);
      shadowMesh.position.set(0.18, -0.14, -0.24);

      var group = new T.Group();
      group.add(shadowMesh);
      group.add(new T.Mesh(frontGeom, frontMat));
      group.add(new T.Mesh(backGeom, backMat));
      group.add(new T.Mesh(edgeRight, edgeMat));
      group.add(new T.Mesh(edgeLeft, edgeMat));
      group.add(new T.Mesh(edgeTop, edgeMat));
      group.add(new T.Mesh(edgeBottom, edgeMat));

      /* Balanced lighting: soft ambient, crisp key, and grazing crease highlight on fold */
      var amb = new T.AmbientLight(0xf8f9fa, 0.58);
      var key = new T.DirectionalLight(0xf8f9fa, 0.44);
      key.position.set(-3.2, 3.6, 5.2);
      var creaseLight = new T.DirectionalLight(0xf8f9fa, 0.36);
      creaseLight.position.set(3.4, 1.8, 3.8);
      var backFill = new T.DirectionalLight(0xadb5bd, 0.16);
      backFill.position.set(0, -2.5, -4.0);

      scene.add(group, amb, key, creaseLight, backFill);

      this.renderer = renderer;
      this.scene = scene;
      this.camera = camera;
      this.frontGeom = frontGeom;
      this.backGeom = backGeom;
      this.edgeGeoms = { right: edgeRight, left: edgeLeft, top: edgeTop, bottom: edgeBottom };
      this.basePos = basePos;
      this.tex = tex;
      this.backTex = backTex;
      this.shadowTex = shadowTex;
      this.shadowMesh = shadowMesh;
      this.shadowMat = shadowMat;
      this.creaseLight = creaseLight;
      this.group = group;
      this.useWebGL = true;

      this._paintShadowCanvas(this.curl);
      this._resize();
      this._deformMesh();
      this._startLoop();
    } catch (e) {
      this.stage.innerHTML = '';
      this.stage.appendChild(this.cv);
      this.cv.className = 'sheet3d-fallback';
      this.useWebGL = false;
    }
  };

  LoanIQSheet3D.prototype._bindEvents = function () {
    var self = this;

    this.stage.addEventListener('pointerdown', function (e) {
      self.dragging = true;
      self.pointerActive = true;
      self.dragLastX = e.clientX;
      self.dragLastY = e.clientY;
      self.stage.classList.add('is-dragging');
      if (self.stage.setPointerCapture) {
        try { self.stage.setPointerCapture(e.pointerId); } catch (err) {}
      }
    });

    function releaseSheet() {
      if (!self.dragging) return;
      self.dragging = false;
      self.stage.classList.remove('is-dragging');
      /* Smooth overdamped return toward resting angle once released */
      self.targetRotY = self.restRotY;
      self.targetRotX = self.restRotX;
      self.targetCurl = Math.max(0.24, Math.min(2.65, self.restCurl + self.manualCurlBias));
      self.targetCamX = 0;
      self.targetCamY = 0;
    }
    this.stage.addEventListener('pointerup', releaseSheet);
    this.stage.addEventListener('pointercancel', releaseSheet);

    this.stage.addEventListener('pointerleave', function () {
      self.pointerActive = false;
      self.dragging = false;
      self.stage.classList.remove('is-dragging');
      self.targetRotY = self.restRotY;
      self.targetRotX = self.restRotX;
      self.targetCurl = Math.max(0.24, Math.min(2.65, self.restCurl + self.manualCurlBias));
      self.targetCamX = 0;
      self.targetCamY = 0;
    });

    this.stage.addEventListener('pointermove', function (e) {
      var rect = self.stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = (e.clientX - rect.left) / rect.width;
      var ny = (e.clientY - rect.top) / rect.height;

      self.pointerActive = true;
      if (self.dragging) {
        var dx = e.clientX - self.dragLastX;
        var dy = e.clientY - self.dragLastY;
        self.targetRotY = Math.max(-0.96, Math.min(0.96, self.targetRotY + dx / 190));
        self.targetRotX = Math.max(-0.36, Math.min(0.36, self.targetRotX + dy / 300));
        self.dragLastX = e.clientX;
        self.dragLastY = e.clientY;
      } else {
        self.targetRotY = -0.34 + nx * 0.56;
        self.targetRotX = -0.11 + ny * 0.16;
      }
      /* Subtle camera shift enhances real-world perspective parallax */
      self.targetCamX = (nx - 0.5) * 0.36;
      self.targetCamY = -(ny - 0.5) * 0.22;
      self.targetCurl = Math.max(0.24, Math.min(2.65, 0.32 + (1 - nx) * 2.1 + self.manualCurlBias));
    });

    global.addEventListener('resize', function () {
      self._resize();
    });
  };

  LoanIQSheet3D.prototype.setScrollProgress = function (progress) {
    var clamped = Math.max(0, Math.min(1, progress));
    this.scrollCurlOffset = clamped * 1.05;
  };

  LoanIQSheet3D.prototype.setCurlBias = function (val) {
    this.manualCurlBias = (val - 0.35) * 1.35;
    this.targetCurl = Math.max(0.22, Math.min(2.7, this.restCurl + this.manualCurlBias));
  };

  LoanIQSheet3D.prototype.resetPose = function () {
    this.manualCurlBias = 0;
    this.targetCurl = this.restCurl;
    this.targetRotY = this.restRotY;
    this.targetRotX = this.restRotX;
    this.targetCamX = 0;
    this.targetCamY = 0;
  };

  LoanIQSheet3D.prototype.mount = function (container) {
    if (!container) return;
    if (this.stage.parentNode !== container) {
      container.innerHTML = '';
      container.appendChild(this.stage);
    }
    this.mounted = true;
    this._resize();
    this.dirtyGeometry = true;
  };

  LoanIQSheet3D.prototype.unmount = function () {
    this.mounted = false;
  };

  /* Trigger smooth 900ms approval meter & numeral fill from zero whenever inputs change */
  LoanIQSheet3D.prototype.update = function (data, threshold, animateFromZero) {
    var changed = !this.data || JSON.stringify(this.data) !== JSON.stringify(data) || this.threshold !== threshold;
    this.data = data;
    this.threshold = threshold;
    this.targetProb = global.LoanIQData.score(data);

    var reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if ((changed || animateFromZero) && !reduced) {
      this.displayProb = 0;
      this.meterStartTime = performance.now();
      this.meterAnimating = true;
    } else if (reduced || !this.meterAnimating) {
      this.displayProb = this.targetProb;
      this.meterAnimating = false;
    }
    this.paint(this.displayProb);
  };

  LoanIQSheet3D.prototype.paint = function (probOverride) {
    if (!this.data) return;
    var ctx = this.cv.getContext('2d');
    var W = this.cv.width;
    var H = this.cv.height;
    var d = this.data;
    var p = typeof probOverride === 'number' ? probOverride : this.displayProb;
    var pct = Math.round(p * 100);
    var approved = this.targetProb >= this.threshold;
    var money = global.LoanIQData.money;
    var splitX = 508;

    ctx.fillStyle = '#F0F0EE';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#25292A';
    ctx.fillRect(0, 0, splitX, H);

    ctx.strokeStyle = '#B7B3A9';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    ctx.fillStyle = '#343a40';
    ctx.fillRect(splitX, 0, 2, H);

    /* Left dark folio */
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#B7B3A9';
    ctx.font = '500 22px Archivo, sans-serif';
    ctx.fillText('FOLIO 01 / LIVE ESTIMATE', 52, 82);

    ctx.fillStyle = '#F0F0EE';
    ctx.font = '200 108px Newsreader, Georgia, serif';
    ctx.fillText('Loan', 48, 224);
    ctx.fillText('IQ', 48, 324);

    ctx.fillStyle = '#6c757d';
    ctx.fillRect(52, 368, splitX - 104, 1);

    var leftRows = [
      ['LOAN AMOUNT', money(d.Amount)],
      ['TERM', d.Term + ' months'],
      ['HOUSEHOLD INCOME', money((+d.Income || 0) + (+d.CoIncome || 0))],
      ['CREDIT SCORE', String(d.Credit)],
      ['DEBT TO INCOME', Number(d.DTI).toFixed(2)],
      ['COLLATERAL', money(d.Collateral)]
    ];

    leftRows.forEach(function (row, idx) {
      var y = 442 + idx * 126;
      ctx.fillStyle = '#adb5bd';
      ctx.font = '500 19px Archivo, sans-serif';
      ctx.fillText(row[0], 52, y);

      ctx.fillStyle = '#f8f9fa';
      ctx.font = '300 44px Newsreader, Georgia, serif';
      ctx.fillText(row[1], 52, y + 54);

      if (idx < leftRows.length - 1) {
        ctx.fillStyle = '#343a40';
        ctx.fillRect(52, y + 84, splitX - 104, 1);
      }
    });

    ctx.fillStyle = '#adb5bd';
    ctx.font = '400 20px Newsreader, Georgia, serif';
    ctx.fillText('Purpose: ' + d.Purpose + '  |  ' + d.Area, 52, H - 72);

    /* Right light folio */
    ctx.fillStyle = '#343a40';
    ctx.font = '500 22px Archivo, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('STUDY N = 1000', W - 76, 82);

    ctx.fillStyle = '#212529';
    var numStr = String(pct);
    ctx.font = '200 ' + (numStr.length >= 3 ? 256 : 328) + 'px Newsreader, Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(numStr, splitX + 36, 488);

    ctx.fillStyle = '#6c757d';
    ctx.font = '200 112px Newsreader, Georgia, serif';
    ctx.fillText('%', splitX + 46, 616);

    ctx.fillStyle = '#ced4da';
    ctx.fillRect(splitX + 52, 696, W - splitX - 160, 1);

    ctx.fillStyle = '#343a40';
    ctx.font = '500 21px Archivo, sans-serif';
    ctx.fillText('VERDICT AT ' + Math.round(this.threshold * 100) + '% CUTOFF', splitX + 52, 764);

    ctx.fillStyle = '#212529';
    ctx.font = '300 62px Newsreader, Georgia, serif';
    ctx.fillText('Likely', splitX + 52, 850);
    ctx.fillText(approved ? 'approved' : 'rejected', splitX + 52, 918);

    /* Animated 900ms approval meter bar */
    var barX = splitX + 52;
    var barY = 984;
    var barW = W - splitX - 160;
    ctx.fillStyle = '#D8D8D4';
    ctx.fillRect(barX, barY, barW, 14);
    ctx.fillStyle = '#25292A';
    ctx.fillRect(barX, barY, Math.round(barW * Math.max(0, Math.min(1, p))), 14);
    var thX = barX + Math.round(barW * this.threshold);
    ctx.fillStyle = '#B7B3A9';
    ctx.fillRect(thX - 2, barY - 12, 4, 38);

    ctx.fillStyle = '#212529';
    ctx.font = '400 24px Newsreader, Georgia, serif';
    ctx.fillText('Trained Logistic Regression.', splitX + 52, 1084);
    ctx.fillText('Drag the edge to roll this folio.', splitX + 52, 1122);

    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(splitX + 52, H - 234, W - splitX - 180, 1);
    ctx.fillStyle = '#212529';
    ctx.font = '500 20px Archivo, sans-serif';
    ctx.fillText('SAVINGS: ' + money(d.Savings), splitX + 52, H - 186);
    ctx.fillText('EXISTING LOANS: ' + d.Existing, splitX + 52, H - 148);
    ctx.fillText('EMPLOYER: ' + String(d.Employer).toUpperCase(), splitX + 52, H - 110);

    var pat = ctx.createPattern(this.grainCanvas, 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, W, H);
    }

    if (this.tex) this.tex.needsUpdate = true;
    this.dirtyGeometry = true;
  };

  LoanIQSheet3D.prototype._resize = function () {
    if (!this.useWebGL || !this.renderer) return;
    var w = this.stage.clientWidth;
    var h = this.stage.clientHeight;
    if (!w || !h) return;

    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    var fitDist = Math.max(7.2, 5.9 / this.camera.aspect);
    this.camera.position.z = Math.min(12.2, fitDist);
    this.camera.updateProjectionMatrix();
    this.dirtyGeometry = true;
  };

  LoanIQSheet3D.prototype._evalPoint = function (bx, by) {
    var R = 0.44;
    var foldX = W_SHEET * 0.5 - Math.max(0.18, this.curl);
    var skew = 0.14;
    var x = bx;
    var z = Math.sin(bx * 0.65 + by * 0.35) * 0.018;

    var dist = bx - foldX - by * skew;
    if (dist > 0) {
      var theta = dist / R;
      if (theta < Math.PI) {
        x = bx + R * Math.sin(theta) - dist;
        z += R * (1 - Math.cos(theta));
      } else {
        var over = dist - Math.PI * R;
        x = bx - dist - over * 0.96;
        z += 2 * R + 0.012 * over;
      }
    }
    return [x, by, z];
  };

  LoanIQSheet3D.prototype._deformMesh = function () {
    var fAttr = this.frontGeom.attributes.position;
    var bAttr = this.backGeom.attributes.position;
    var base = this.basePos;
    var cols = SEG_X + 1;
    var rows = SEG_Y + 1;
    var halfT = PAGE_THICKNESS * 0.5;

    for (var i = 0; i < fAttr.count; i++) {
      var p = this._evalPoint(base[i * 3], base[i * 3 + 1]);
      fAttr.setXYZ(i, p[0], p[1], p[2] + halfT);
      bAttr.setXYZ(i, p[0], p[1], p[2] - halfT);
    }

    fAttr.needsUpdate = true;
    bAttr.needsUpdate = true;
    this.frontGeom.computeVertexNormals();
    this.backGeom.computeVertexNormals();

    /* Offset back vertices cleanly along negative surface normal for crisp uniform curl thickness */
    var fn = this.frontGeom.attributes.normal;
    for (var j = 0; j < fAttr.count; j++) {
      var fx = fAttr.getX(j);
      var fy = fAttr.getY(j);
      var fz = fAttr.getZ(j);
      var nx = fn.getX(j);
      var ny = fn.getY(j);
      var nz = fn.getZ(j);
      bAttr.setXYZ(j, fx - nx * PAGE_THICKNESS, fy - ny * PAGE_THICKNESS, fz - nz * PAGE_THICKNESS);
    }
    bAttr.needsUpdate = true;

    /* Stitch the 4 perimeter cotton edge strips directly between front and back vertex chains */
    var eR = this.edgeGeoms.right.attributes.position;
    var eL = this.edgeGeoms.left.attributes.position;
    for (var ry = 0; ry < rows; ry++) {
      var ir = ry * cols + (cols - 1);
      var il = ry * cols;
      eR.setXYZ(ry * 2, fAttr.getX(ir), fAttr.getY(ir), fAttr.getZ(ir));
      eR.setXYZ(ry * 2 + 1, bAttr.getX(ir), bAttr.getY(ir), bAttr.getZ(ir));
      eL.setXYZ(ry * 2, fAttr.getX(il), fAttr.getY(il), fAttr.getZ(il));
      eL.setXYZ(ry * 2 + 1, bAttr.getX(il), bAttr.getY(il), bAttr.getZ(il));
    }
    eR.needsUpdate = true;
    eL.needsUpdate = true;

    var eT = this.edgeGeoms.top.attributes.position;
    var eB = this.edgeGeoms.bottom.attributes.position;
    for (var rx = 0; rx < cols; rx++) {
      var it = rx;
      var ib = (rows - 1) * cols + rx;
      eT.setXYZ(rx, fAttr.getX(it), fAttr.getY(it), fAttr.getZ(it));
      eT.setXYZ(cols + rx, bAttr.getX(it), bAttr.getY(it), bAttr.getZ(it));
      eB.setXYZ(rx, fAttr.getX(ib), fAttr.getY(ib), fAttr.getZ(ib));
      eB.setXYZ(cols + rx, bAttr.getX(ib), bAttr.getY(ib), bAttr.getZ(ib));
    }
    eT.needsUpdate = true;
    eB.needsUpdate = true;

    this.edgeGeoms.right.computeVertexNormals();
    this.edgeGeoms.left.computeVertexNormals();
    this.edgeGeoms.top.computeVertexNormals();
    this.edgeGeoms.bottom.computeVertexNormals();

    /* Track crease light and shadow plane directly beneath the curl arch */
    if (this.creaseLight) {
      this.creaseLight.position.set(4.0 - this.curl * 1.4, 2.0, 3.8 + this.curl * 0.4);
    }
    if (this.shadowMesh) {
      this.shadowMesh.position.x = 0.16 + this.curl * 0.08;
      this.shadowMesh.position.y = -0.14 - this.curl * 0.03;
      this.shadowMat.opacity = Math.max(0.45, Math.min(0.95, 0.68 + this.curl * 0.16));
    }
    this._paintShadowCanvas(this.curl);
  };

  LoanIQSheet3D.prototype._startLoop = function () {
    var self = this;
    var reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.lastTime = performance.now();

    function tick(now) {
      self.rafId = global.requestAnimationFrame(tick);
      if (!self.mounted || !self.useWebGL) return;
      if (!self.stage.clientWidth || !self.stage.clientHeight) return;

      var dt = Math.min(0.05, Math.max(0.001, (now - self.lastTime) / 1000));
      self.lastTime = now;

      /* Advance 900ms approval meter fill smoothly from zero */
      if (self.meterAnimating) {
        var t = Math.min(1, (now - self.meterStartTime) / self.meterDuration);
        var eased = 1 - Math.pow(1 - t, 3);
        self.displayProb = self.targetProb * eased;
        self.paint(self.displayProb);
        if (t >= 1) {
          self.displayProb = self.targetProb;
          self.meterAnimating = false;
        }
      }

      var goalCurl = Math.max(0.22, Math.min(2.8, self.targetCurl + self.scrollCurlOffset));
      var goalRotY = self.targetRotY;
      var goalRotX = self.targetRotX;

      /* Smooth overdamped spring interpolation (calm stillness at rest, silky return on release) */
      var k = reduced ? 1 : 1 - Math.exp(-6.2 * dt);
      var changed = Math.abs(goalCurl - self.curl) > 0.0007 ||
        Math.abs(goalRotY - self.rotY) > 0.0005 ||
        Math.abs(goalRotX - self.rotX) > 0.0005 ||
        Math.abs(self.targetCamX - self.camX) > 0.0005 ||
        Math.abs(self.targetCamY - self.camY) > 0.0005 ||
        self.dirtyGeometry;

      if (changed) {
        self.curl += (goalCurl - self.curl) * k;
        self.rotY += (goalRotY - self.rotY) * k;
        self.rotX += (goalRotX - self.rotX) * k;
        self.camX += (self.targetCamX - self.camX) * k;
        self.camY += (self.targetCamY - self.camY) * k;

        self.camera.position.x = self.camX;
        self.camera.position.y = self.camY;
        self.camera.lookAt(0, 0, 0);

        self._deformMesh();
        self.group.rotation.set(self.rotX, self.rotY, 0.02);
        self.renderer.render(self.scene, self.camera);
        self.dirtyGeometry = false;
      }
    }

    this.rafId = global.requestAnimationFrame(tick);
  };

  global.LoanIQSheet3D = LoanIQSheet3D;
})(window);
