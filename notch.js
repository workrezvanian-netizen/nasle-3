/* ============================================================================
   Nelin Liquid Glass Notch + Living Eyes + macOS Genie Transition Engine
   Ported faithfully from Nelin_Notch (liquid_glass.py + widgets.py + notch_window.py)
   for NegarKhodro Gen-3 Diag Tablet Prototype (pure static JS, zero dependencies).
   ============================================================================ */

(function () {
  'use strict';

  const STORAGE_EYE_STYLE_KEY = 'nelin_diag_notch_eye_style';
  const VALID_STYLES = ['capsule', 'emo', 'cute', 'visor', 'pixel'];
  const STYLE_LABELS = {
    capsule: { title: 'Minimal', sub: 'میله‌های مینیمال' },
    emo:     { title: 'EMO',     sub: 'چشم‌های نئونی' },
    cute:    { title: 'OLED',    sub: 'مردمک متحرک' },
    visor:   { title: 'Almond',  sub: 'اپتیک آینده‌نگر' },
    pixel:   { title: 'Pixel',   sub: 'ماتریس LED' }
  };

  // =========================================================================
  // MATH & EASING HELPERS
  // =========================================================================
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeInQuad = (t) => t * t;
  const easeInOutQuad = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) * 0.5;
  const randRange = (a, b) => a + Math.random() * (b - a);

  // =========================================================================
  // 1. DAMPED SPRING-HARMONIC OSCILLATOR (exact Nelin_Notch/widgets.py port)
  // =========================================================================
  class SpringValue {
    constructor(value, stiffness = 340, damping = 24, epsVal = 0.08, epsVel = 0.4) {
      this.value = value;
      this.target = value;
      this.velocity = 0;
      this.stiffness = stiffness;
      this.damping = damping;
      this.epsVal = epsVal;
      this.epsVel = epsVel;
    }
    setTarget(t) {
      this.target = t;
    }
    impulse(v) {
      this.velocity += v;
    }
    snap(v) {
      this.value = v;
      this.target = v;
      this.velocity = 0;
    }
    isSettled() {
      return Math.abs(this.target - this.value) < this.epsVal && Math.abs(this.velocity) < this.epsVel;
    }
    step(dt) {
      if (this.isSettled()) {
        this.value = this.target;
        this.velocity = 0;
        return this.value;
      }
      const cdt = clamp(dt, 0.001, 0.032);
      const sub = cdt / 3;
      for (let i = 0; i < 3; i++) {
        const acc = this.stiffness * (this.target - this.value) - this.damping * this.velocity;
        this.velocity += acc * sub;
        this.value += this.velocity * sub;
      }
      return this.value;
    }
  }

  // =========================================================================
  // 2. GLISSE 1.0 / iOS 26 LIQUID GLASS OPTICS & CONCAVE NOTCH GEOMETRY
  //    Direct port of Nelin_Notch/liquid_glass.py + notch_window.py
  // =========================================================================
  function computeNotchEarRadius(w, h) {
    return Math.max(4, Math.min(14, h * 0.34, w * 0.12));
  }

  function computeNotchBottomRadius(w, h) {
    return Math.min(22, h * 0.48, w * 0.28);
  }

  // Exact circular concave fillet wings + rounded bottom corners matching NotchWindow._build_shape_path
  function traceNotchPath(ctx, cx, topY, w, h, openTop = false) {
    const x0 = cx - w * 0.5;
    const x1 = cx + w * 0.5;
    const y0 = topY;
    const y1 = topY + h;
    const ear = computeNotchEarRadius(w, h);
    const rad = computeNotchBottomRadius(w, h);

    ctx.beginPath();
    ctx.moveTo(x0 - ear, y0);
    // Top-left concave fillet wing
    ctx.arc(x0 - ear, y0 + ear, ear, -Math.PI * 0.5, 0, false);
    ctx.lineTo(x0, y1 - rad);
    // Bottom-left rounded corner
    ctx.arc(x0 + rad, y1 - rad, rad, Math.PI, Math.PI * 0.5, true);
    ctx.lineTo(x1 - rad, y1);
    // Bottom-right rounded corner
    ctx.arc(x1 - rad, y1 - rad, rad, Math.PI * 0.5, 0, true);
    ctx.lineTo(x1, y0 + ear);
    // Top-right concave fillet wing
    ctx.arc(x1 + ear, y0 + ear, ear, Math.PI, -Math.PI * 0.5, false);
    if (!openTop) ctx.closePath();
  }

  // Exact monochromatic crystalline film grain tile (128x128, matching get_film_grain_pixmap)
  let _filmGrainPatternCanvas = null;
  function getFilmGrainCanvas() {
    if (_filmGrainPatternCanvas) return _filmGrainPatternCanvas;
    const sz = 128;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const g = c.getContext('2d');
    const img = g.createImageData(sz, sz);
    const d = img.data;
    let seed = 0x5EED2026 >>> 0;
    for (let i = 0; i < sz * sz; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const v = (seed >>> 24) & 0xFF;
      const a = Math.min(26, Math.floor((Math.abs(v - 128) * 26) / 128));
      const p = i * 4;
      d[p] = v;
      d[p + 1] = v;
      d[p + 2] = v;
      d[p + 3] = a;
    }
    g.putImageData(img, 0, 0);
    _filmGrainPatternCanvas = c;
    return c;
  }

  // =========================================================================
  // 3. EXPRESSIVE ROBOT COMPANION EYES (1:1 port of Nelin_Notch/widgets.py)
  //    5 Styles × 16+ Animated Mimics, alpha-clean polygonal eyelid clipping
  // =========================================================================
  function styleEyeColors(eyeStyle, light) {
    if (eyeStyle === 'capsule') {
      return light
        ? { top: '#0F172A', mid: '#1E293B', bot: '#334155', glow: '#0284C7' }
        : { top: '#FFFFFF', mid: '#E2E8F0', bot: '#CBD5E1', glow: '#38BDF8' };
    }
    if (eyeStyle === 'cute') {
      return light
        ? { top: '#0B1120', mid: '#1E293B', bot: '#334155', glow: '#0EA5E9' }
        : { top: '#FFFFFF', mid: '#F1F5F9', bot: '#CBD5E1', glow: '#38BDF8' };
    }
    if (eyeStyle === 'visor') {
      return light
        ? { top: '#0284C7', mid: '#2563EB', bot: '#4F46E5', glow: '#38BDF8' }
        : { top: '#67E8F9', mid: '#38BDF8', bot: '#60A5FA', glow: '#38BDF8' };
    }
    if (eyeStyle === 'pixel') {
      return light
        ? { top: '#0369A1', mid: '#0284C7', bot: '#0EA5E9', glow: '#0284C7' }
        : { top: '#A5F3FC', mid: '#22D3EE', bot: '#06B6D4', glow: '#22D3EE' };
    }
    // emo
    return light
      ? { top: '#0EA5E9', mid: '#0284C7', bot: '#0369A1', glow: '#0EA5E9' }
      : { top: '#67E8F9', mid: '#22D3EE', bot: '#0EA5E9', glow: '#38BDF8' };
  }

  function hexToRgba(hex, alpha) {
    const h = hex.replace('#', '');
    const n = parseInt(h, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function traceRoundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawHeartEye(ctx, cx, cy, size, light, pulse) {
    const s = size * pulse;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.44);
    ctx.bezierCurveTo(cx - s * 0.62, cy + s * 0.08, cx - s * 0.62, cy - s * 0.46, cx - s * 0.24, cy - s * 0.46);
    ctx.bezierCurveTo(cx - s * 0.05, cy - s * 0.46, cx, cy - s * 0.26, cx, cy - s * 0.20);
    ctx.bezierCurveTo(cx, cy - s * 0.26, cx + s * 0.05, cy - s * 0.46, cx + s * 0.24, cy - s * 0.46);
    ctx.bezierCurveTo(cx + s * 0.62, cy - s * 0.46, cx + s * 0.62, cy + s * 0.08, cx, cy + s * 0.44);
    ctx.closePath();

    const g = ctx.createLinearGradient(cx, cy - s * 0.46, cx, cy + s * 0.46);
    if (light) {
      g.addColorStop(0, '#F43F5E');
      g.addColorStop(1, '#E11D48');
    } else {
      g.addColorStop(0, '#FDA4AF');
      g.addColorStop(0.45, '#FB7185');
      g.addColorStop(1, '#E11D48');
    }
    ctx.shadowColor = 'rgba(244, 63, 94, 0.35)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = g;
    ctx.fill();

    // Glossy highlight dot
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(cx - s * 0.20, cy - s * 0.20, Math.max(0.9, s * 0.11), Math.max(0.8, s * 0.09), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawStarEye(ctx, cx, cy, size, colTop, colBot, light, phase) {
    const twinkle = 0.92 + 0.14 * Math.sin(phase * 6.0);
    const rx = size * 0.50 * twinkle;
    const ry = size * 0.62 * twinkle;
    const inner = size * 0.14 * twinkle;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.quadraticCurveTo(cx + inner * 0.55, cy - inner * 0.55, cx + rx, cy);
    ctx.quadraticCurveTo(cx + inner * 0.55, cy + inner * 0.55, cx, cy + ry);
    ctx.quadraticCurveTo(cx - inner * 0.55, cy + inner * 0.55, cx - rx, cy);
    ctx.quadraticCurveTo(cx - inner * 0.55, cy - inner * 0.55, cx, cy - ry);
    ctx.closePath();

    const g = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
    g.addColorStop(0, colTop);
    g.addColorStop(1, colBot);
    ctx.shadowColor = hexToRgba(colTop, light ? 0.34 : 0.65);
    ctx.shadowBlur = 7;
    ctx.fillStyle = g;
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = light ? 'rgba(255,255,255,0.68)' : 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(0.9, size * 0.095), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSpiralEye(ctx, cx, cy, radius, col, light, animT, direction) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(((animT * 280 * direction) % 360) * (Math.PI / 180));
    ctx.beginPath();
    const steps = 32;
    const maxTheta = Math.PI * 4.2;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const ang = u * maxTheta;
      const rr = radius * u;
      const px = Math.cos(ang) * rr;
      const py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.lineCap = 'round';
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(1.45, radius * 0.24);
    ctx.shadowColor = hexToRgba(col, light ? 0.25 : 0.5);
    ctx.shadowBlur = 4;
    ctx.stroke();
    ctx.restore();
  }

  function drawChevronEye(ctx, cx, cy, w, h, col, light, mode) {
    const hw = w * 0.46;
    const hh = h * 0.36;
    ctx.save();
    ctx.beginPath();
    if (mode === '^') {
      ctx.moveTo(cx - hw, cy + hh * 0.55);
      ctx.lineTo(cx, cy - hh * 0.72);
      ctx.lineTo(cx + hw, cy + hh * 0.55);
    } else if (mode === '>') {
      ctx.moveTo(cx - hw * 0.72, cy - hh);
      ctx.lineTo(cx + hw * 0.65, cy);
      ctx.lineTo(cx - hw * 0.72, cy + hh);
    } else {
      ctx.moveTo(cx + hw * 0.72, cy - hh);
      ctx.lineTo(cx - hw * 0.65, cy);
      ctx.lineTo(cx + hw * 0.72, cy + hh);
    }
    const strokeW = Math.max(2.1, Math.min(3.2, h * 0.24));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = col;
    ctx.lineWidth = strokeW;
    ctx.shadowColor = hexToRgba(col, light ? 0.22 : 0.48);
    ctx.shadowBlur = 4;
    ctx.stroke();
    ctx.restore();
  }

  function drawBlushCheeks(ctx, leftCx, rightCx, eyeCy, h, alphaF) {
    if (alphaF <= 0.03) return;
    const rx = Math.max(3.2, h * 0.21);
    const ry = Math.max(1.8, h * 0.12);
    const by = eyeCy + h * 0.29;
    const centers = [leftCx - rx * 0.35, rightCx + rx * 0.35];
    ctx.save();
    for (const bx of centers) {
      const rg = ctx.createRadialGradient(bx, by, 0, bx, by, rx * 1.45);
      rg.addColorStop(0, `rgba(251, 113, 133, ${(0.56 * alphaF).toFixed(3)})`);
      rg.addColorStop(0.6, `rgba(244, 63, 94, ${(0.22 * alphaF).toFixed(3)})`);
      rg.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(bx, by, rx * 1.4, ry * 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function traceLidClipPath(ctx, ew, eh, upperLid, browSlant, smileLift, isRight) {
    const padX = ew * 0.78;
    const padY = eh * 0.78;
    const baseTop = -eh * 0.54 + clamp(upperLid, 0, 0.82) * eh * 0.78;
    const slantMag = clamp(browSlant, -1, 1) * eh * 0.42;
    let topL, topR;
    if (isRight) {
      topL = baseTop + Math.max(0, slantMag) + Math.min(0, slantMag) * 0.20;
      topR = baseTop - Math.min(0, slantMag) - Math.max(0, slantMag) * 0.20;
    } else {
      topL = baseTop - Math.min(0, slantMag) - Math.max(0, slantMag) * 0.20;
      topR = baseTop + Math.max(0, slantMag) + Math.min(0, slantMag) * 0.20;
    }
    const botEdge = eh * 0.56 - clamp(smileLift, 0, 1) * eh * 0.48;
    const smileArch = clamp(smileLift, 0, 1) * eh * 0.34;

    ctx.beginPath();
    ctx.moveTo(-padX, topL);
    ctx.lineTo(padX, topR);
    ctx.lineTo(padX, padY);
    ctx.lineTo(ew * 0.58, botEdge);
    if (smileArch > 0.3) {
      ctx.quadraticCurveTo(0, botEdge - smileArch, -ew * 0.58, botEdge);
    } else {
      ctx.lineTo(-ew * 0.58, botEdge);
    }
    ctx.lineTo(-padX, padY);
    ctx.closePath();
  }

  function paintPixelEyesMimic(ctx, leftCx, rightCx, eyeCy, h, openL, openR, mood, light, animT, blush) {
    const cols = styleEyeColors('pixel', light);
    let pxHi = cols.top;
    let pxCol = cols.mid;
    if (mood === 'love') {
      pxHi = light ? '#FB7185' : '#FDA4AF';
      pxCol = light ? '#E11D48' : '#F43F5E';
    }
    const cell = Math.max(2.0, Math.min(2.7, h * 0.115));
    const step = cell + 1.0;

    const normalPts = [
      [0, -1.5], [-1, -0.5], [0, -0.5], [1, -0.5],
      [-1, 0.5], [0, 0.5], [1, 0.5], [0, 1.5]
    ];
    const widePts = [
      [-1, -1.5], [0, -1.5], [1, -1.5],
      [-1, -0.5], [0, -0.5], [1, -0.5],
      [-1, 0.5], [0, 0.5], [1, 0.5],
      [-1, 1.5], [0, 1.5], [1, 1.5]
    ];
    const happyPts = [[-1, 0.5], [0, -0.5], [1, 0.5]];
    const sleepPts = [[-1, 0], [0, 0.8], [1, 0]];
    const flatPts = [[-1, 0], [0, 0], [1, 0]];
    const heartPts = [[-1, -0.8], [1, -0.8], [-1, 0.1], [0, 0.1], [1, 0.1], [0, 1.0]];
    const starPtsA = [[0, -1.3], [-1.1, 0], [0, 0], [1.1, 0], [0, 1.3]];
    const starPtsB = [[0, -1.5], [-1.2, 0], [0, 0], [1.2, 0], [0, 1.5]];
    const winkRPts = [[0.8, -0.9], [-0.4, 0], [0.8, 0.9]];
    const squintLPts = [[-0.8, -0.9], [0.4, 0], [-0.8, 0.9]];
    const angryL = [[-1, -0.6], [-1, 0.4], [0, 0.4], [1, 0.4], [0, 1.2]];
    const angryR = [[1, -0.6], [-1, 0.4], [0, 0.4], [1, 0.4], [0, 1.2]];
    const sadL = [[1, -0.6], [-1, 0.4], [0, 0.4], [1, 0.4], [-1, 1.2]];
    const sadR = [[-1, -0.6], [-1, 0.4], [0, 0.4], [1, 0.4], [1, 1.2]];

    const drawDots = (ex, pts) => {
      for (const [rxi, ryi] of pts) {
        const bx = ex + rxi * step - cell * 0.5;
        const by = eyeCy + ryi * step - cell * 0.5;
        ctx.fillStyle = ryi < 0 ? pxHi : pxCol;
        traceRoundedRect(ctx, bx, by, cell, cell, cell * 0.36);
        ctx.fill();
      }
    };

    const specs = [[0, leftCx, openL], [1, rightCx, openR]];
    for (const [idx, ex, op] of specs) {
      let pts = normalPts;
      if (op < 0.28) pts = flatPts;
      else if (mood === 'happy' || mood === 'shy' || mood === 'morning_wake') pts = happyPts;
      else if (mood === 'love') pts = heartPts;
      else if (mood === 'starry') pts = Math.floor(animT * 6) % 2 === 0 ? starPtsA : starPtsB;
      else if (mood === 'wink') pts = idx === 0 ? normalPts : winkRPts;
      else if (mood === 'squint') pts = idx === 0 ? squintLPts : winkRPts;
      else if (mood === 'sleepy') pts = sleepPts;
      else if (mood === 'suspicious') pts = flatPts;
      else if (mood === 'focused' || mood === 'alert_scan') pts = idx === 0 ? angryL : angryR;
      else if (mood === 'sad') pts = idx === 0 ? sadL : sadR;
      else if (mood === 'surprised') pts = widePts;
      else if (mood === 'curious') pts = idx === 1 ? widePts : [[-1, 0], [0, 0], [1, 0], [0, 0.9]];
      else if (mood === 'dizzy') {
        const ang = animT * 7.5 * (idx === 0 ? 1 : -1);
        pts = [
          [0, 0],
          [Math.cos(ang) * 1.05, Math.sin(ang) * 1.05],
          [Math.cos(ang + 2.1) * 1.05, Math.sin(ang + 2.1) * 1.05],
          [Math.cos(ang + 4.2) * 1.05, Math.sin(ang + 4.2) * 1.05]
        ];
      }
      drawDots(ex, pts);
    }

    if (mood === 'working') {
      const baseX = (leftCx + rightCx) * 0.5 - 4.8;
      const dotY = eyeCy + step * 2.55;
      for (let di = 0; di < 3; di++) {
        const wave = 0.5 + 0.5 * Math.sin(animT * 5.6 - di * 1.05);
        const dr = 1.0 + 0.52 * wave;
        ctx.fillStyle = hexToRgba(pxCol, 0.36 + 0.62 * wave);
        ctx.beginPath();
        ctx.arc(baseX + di * 4.8, dotY - wave * 1.25, dr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawBlushCheeks(ctx, leftCx, rightCx, eyeCy, h, blush);
  }

  function paintEyesPair(ctx, rect, opts) {
    const {
      eyeStyle = 'capsule',
      gx = 0,
      gy = 0,
      blinkL = 1,
      blinkR = 1,
      scaleL = 1,
      scaleR = 1,
      upperLidL = 0,
      upperLidR = 0,
      browL = 0,
      browR = 0,
      smileLift = 0,
      blush = 0,
      bounceY = 0,
      animT = 0,
      mood = 'idle',
      light = true
    } = opts;

    const cx = rect.x + rect.w * 0.5;
    const cy = rect.y + rect.h * 0.5 + bounceY;
    const w = rect.w;
    const h = rect.h;
    const cgx = clamp(gx, -1, 1);
    const cgy = clamp(gy, -1, 1);
    const openL = clamp(blinkL, 0.08, 1.25);
    const openR = clamp(blinkR, 0.08, 1.25);

    // Smooth 3D head-turn parallax & natural gaze shift
    const shiftX = cgx * Math.min(9.5, w * 0.16);
    const shiftY = cgy * Math.min(4.6, h * 0.18);
    let gap = Math.min(23.5, w * 0.36);
    if (mood === 'crossed') gap *= 0.80;
    const leftCx = cx - gap * 0.5 + shiftX;
    const rightCx = cx + gap * 0.5 + shiftX;
    const eyeCy = cy + shiftY;

    const perspL = (1 - 0.075 * cgx) * clamp(scaleL, 0.65, 1.38);
    const perspR = (1 + 0.075 * cgx) * clamp(scaleR, 0.65, 1.38);

    const cols = styleEyeColors(eyeStyle, light);

    if (eyeStyle === 'pixel') {
      paintPixelEyesMimic(ctx, leftCx, rightCx, eyeCy, h, openL, openR, mood, light, animT, blush);
      return;
    }

    // --- Special Symbol Mimics ---
    if (mood === 'love' && Math.min(openL, openR) > 0.30) {
      const pulse = 1 + 0.085 * Math.sin(animT * 6.5);
      const sz = Math.min(13.2, h * 0.56);
      drawHeartEye(ctx, leftCx, eyeCy, sz * perspL, light, pulse);
      drawHeartEye(ctx, rightCx, eyeCy, sz * perspR, light, pulse);
      drawBlushCheeks(ctx, leftCx, rightCx, eyeCy, h, Math.max(blush, 0.78));
      return;
    }

    if (mood === 'starry' && Math.min(openL, openR) > 0.30) {
      const sz = Math.min(13.8, h * 0.60);
      const starTop = eyeStyle === 'capsule' ? '#0EA5E9' : cols.top;
      const starBot = eyeStyle === 'capsule' ? '#0284C7' : cols.bot;
      drawStarEye(ctx, leftCx, eyeCy, sz * perspL, starTop, starBot, light, animT);
      drawStarEye(ctx, rightCx, eyeCy, sz * perspR, starTop, starBot, light, animT + 0.9);
      return;
    }

    if (mood === 'dizzy') {
      const rad = Math.min(6.0, h * 0.25);
      drawSpiralEye(ctx, leftCx, eyeCy, rad * perspL, cols.mid, light, animT, 1);
      drawSpiralEye(ctx, rightCx, eyeCy, rad * perspR, cols.mid, light, animT, -1);
      return;
    }

    if (mood === 'squint' && Math.min(openL, openR) > 0.25) {
      const cw = Math.min(11.4, w * 0.22);
      const ch = Math.min(10.6, h * 0.44);
      drawChevronEye(ctx, leftCx, eyeCy, cw, ch, cols.mid, light, '>');
      drawChevronEye(ctx, rightCx, eyeCy, cw, ch, cols.mid, light, '<');
      drawBlushCheeks(ctx, leftCx, rightCx, eyeCy, h, Math.max(blush, 0.48));
      return;
    }

    if (mood === 'sleepy' && upperLidL > 0.60 && upperLidR > 0.60) {
      // Peaceful closed U-curve sleeping eyes + rising tiny translucent dream bubbles
      const arcW = Math.min(11.6, w * 0.22);
      const arcH = Math.min(6.4, h * 0.27);
      const strokeW = Math.max(2.0, h * 0.105);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = cols.mid;
      ctx.lineWidth = strokeW;
      for (const ex of [leftCx, rightCx]) {
        ctx.beginPath();
        ctx.ellipse(ex, eyeCy - arcH * 0.1, arcW * 0.5, arcH * 0.65, 0, 0.16 * Math.PI, 0.84 * Math.PI);
        ctx.stroke();
      }
      // Rising dream bubble `o`
      const bubU = (animT * 0.55) % 1.0;
      const bubX = rightCx + 4.2 + Math.sin(bubU * Math.PI * 2) * 1.6;
      const bubY = eyeCy - 3.2 - bubU * (h * 0.36);
      const bubA = 0.72 * Math.sin(bubU * Math.PI);
      const br = 1.2 + 1.15 * bubU;
      ctx.strokeStyle = hexToRgba(cols.glow, bubA);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(bubX, bubY, br, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Happy / Shy / Morning Wake smiling arches
    if ((mood === 'happy' || mood === 'shy' || mood === 'morning_wake') && Math.min(openL, openR) > 0.35 && smileLift > 0.55) {
      const arcW = Math.min(11.8, w * 0.23);
      const arcH = Math.min(7.8, h * 0.33);
      if (eyeStyle === 'emo' && mood === 'happy') {
        drawChevronEye(ctx, leftCx, eyeCy, arcW, arcH * 1.18, cols.mid, light, '^');
        drawChevronEye(ctx, rightCx, eyeCy, arcW, arcH * 1.18, cols.mid, light, '^');
      } else {
        const strokeW = Math.max(2.3, h * 0.115);
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = cols.mid;
        ctx.lineWidth = strokeW;
        for (const ex of [leftCx, rightCx]) {
          ctx.beginPath();
          ctx.ellipse(ex, eyeCy + arcH * 0.22, arcW * 0.5, arcH * 0.62, 0, Math.PI * 1.14, Math.PI * 1.86);
          ctx.stroke();
        }
        ctx.restore();
      }
      drawBlushCheeks(ctx, leftCx, rightCx, eyeCy, h, Math.max(blush, mood === 'shy' ? 0.85 : 0.42));
      return;
    }

    // --- Per-Eye Vector Renderer ---
    const eyeSpecs = [
      { isRight: false, ex: leftCx,  ps: perspL, op: openL, ulid: upperLidL, bslant: browL },
      { isRight: true,  ex: rightCx, ps: perspR, op: openR, ulid: upperLidR, bslant: browR }
    ];

    for (const sp of eyeSpecs) {
      const { isRight, ex, ps, op, ulid, bslant } = sp;

      // Playful wink: right eye morphs into crisp `<` chevron (`| <`)
      if (mood === 'wink' && isRight) {
        drawChevronEye(ctx, ex, eyeCy, Math.min(11.2, w * 0.22), Math.min(10.6, h * 0.43), cols.mid, light, '<');
        continue;
      }

      let ew, eh, tilt, shapeType;
      if (eyeStyle === 'capsule') {
        ew = Math.max(4.4, Math.min(6.4, w * 0.105) * ps);
        eh = Math.max(2.5, Math.min(16.6, h * 0.64) * op);
        tilt = cgx * cgy * 4.5;
        shapeType = 'round';
      } else if (eyeStyle === 'cute') {
        ew = Math.max(6.8, Math.min(12.2, w * 0.20) * ps);
        eh = Math.max(2.8, Math.min(15.0, h * 0.60) * op);
        tilt = cgx * 3.8;
        shapeType = 'ellipse';
      } else if (eyeStyle === 'visor') {
        ew = Math.max(6.4, Math.min(11.4, w * 0.19) * ps);
        eh = Math.max(2.8, Math.min(14.8, h * 0.58) * op);
        const baseTilt = isRight ? 11 : -11;
        tilt = baseTilt + cgx * 4.5 + bslant * (isRight ? -8 : 8);
        shapeType = 'ellipse';
      } else {
        // emo
        ew = Math.max(6.0, Math.min(11.4, w * 0.19) * ps);
        eh = Math.max(2.6, Math.min(14.4, h * 0.57) * op);
        tilt = cgx * cgy * 5.8;
        shapeType = 'squircle';
      }

      const traceBase = () => {
        if (shapeType === 'ellipse') {
          ctx.beginPath();
          ctx.ellipse(0, 0, ew * 0.5, eh * 0.5, 0, 0, Math.PI * 2);
        } else {
          const rad = shapeType === 'round' ? Math.min(ew, eh) * 0.48 : Math.min(ew * 0.44, eh * 0.48);
          traceRoundedRect(ctx, -ew * 0.5, -eh * 0.5, ew, eh, rad);
        }
      };

      ctx.save();
      ctx.translate(ex, eyeCy);
      ctx.rotate((tilt * Math.PI) / 180);

      // Alpha-clean eyelid & brow aperture clipping (exact Nelin_Notch technique, zero bg boxes!)
      const hasLid = ulid > 0.02 || Math.abs(bslant) > 0.03 || smileLift > 0.03;
      if (hasLid && eh > 3.6) {
        traceLidClipPath(ctx, ew, eh, ulid, bslant, smileLift, isRight);
        ctx.clip();
      }

      // Soft ambient tint bloom underneath eye
      ctx.save();
      ctx.shadowColor = hexToRgba(cols.glow, eyeStyle === 'capsule' ? 0.22 : 0.42);
      ctx.shadowBlur = eyeStyle === 'capsule' ? 5 : 9;
      traceBase();
      const grad = ctx.createLinearGradient(0, -eh * 0.5, 0, eh * 0.5);
      grad.addColorStop(0, cols.top);
      grad.addColorStop(0.55, cols.mid);
      grad.addColorStop(1, cols.bot);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();

      // Clip inside the actual eye body for catchlights, pupils, specular sheen & thinking wave
      traceBase();
      ctx.clip();

      if (eyeStyle === 'cute' && op > 0.34 && eh > 5.0) {
        const pxO = mood === 'crossed' ? (isRight ? -ew * 0.22 : ew * 0.22) : cgx * ew * 0.22;
        const pyO = mood === 'crossed' ? eh * 0.04 : cgy * eh * 0.20 + ulid * eh * 0.14;
        // On light glass: dark glossy iris with crisp twin catchlights
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(pxO - ew * 0.12, pyO - eh * 0.14, Math.max(1.3, ew * 0.17), Math.max(1.3, eh * 0.16), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.ellipse(pxO + ew * 0.16, pyO + eh * 0.15, Math.max(0.85, ew * 0.09), Math.max(0.85, eh * 0.09), 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (eh > 5.8 && op > 0.45) {
        // Delicate top specular glass reflection inside Capsule / EMO / Almond eyes
        const sheen = ctx.createLinearGradient(0, -eh * 0.46, 0, 0);
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.38)');
        sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = sheen;
        const sy = -eh * 0.42 + ulid * eh * 0.35;
        const sh = eh * 0.34;
        traceRoundedRect(ctx, -ew * 0.36, sy, ew * 0.72, sh, sh * 0.45);
        ctx.fill();
      }

      // Sleek crystalline thinking shimmer gliding smoothly left-eye -> right-eye
      if (mood === 'working' && op > 0.35 && eh > 4.4) {
        const waveU = (animT * 0.85) % 1.35;
        const localU = (waveU - (isRight ? 0.24 : 0.0)) / 0.65;
        if (localU >= 0 && localU <= 1) {
          const sx = -ew * 0.85 + localU * (ew * 1.70);
          const sg = ctx.createLinearGradient(sx - ew * 0.38, -eh * 0.45, sx + ew * 0.38, eh * 0.45);
          sg.addColorStop(0, 'rgba(255,255,255,0)');
          sg.addColorStop(0.5, 'rgba(186,230,253,0.78)');
          sg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = sg;
          ctx.fillRect(-ew * 0.65, -eh * 0.65, ew * 1.3, eh * 1.3);
        }
      }

      // Warm diagnostic spark glint inside eyes during fault/ECU scan
      if (mood === 'alert_scan' && op > 0.35 && eh > 4.2) {
        const spPulse = 0.5 + 0.5 * Math.sin(animT * 9.0 + (isRight ? 0.9 : 0));
        const sparkG = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(ew, eh) * 0.55);
        sparkG.addColorStop(0, `rgba(251, 146, 60, ${(0.55 + 0.32 * spPulse).toFixed(3)})`);
        sparkG.addColorStop(0.55, `rgba(239, 68, 68, ${(0.25 + 0.18 * spPulse).toFixed(3)})`);
        sparkG.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = sparkG;
        ctx.fillRect(-ew * 0.65, -eh * 0.65, ew * 1.3, eh * 1.3);
      }

      ctx.restore();
    }

    // Tiny floating `?` micro-accent when curious
    if (mood === 'curious' && h >= 18) {
      ctx.save();
      ctx.font = `800 ${Math.max(9, Math.round(h * 0.40))}px 'Segoe UI', sans-serif`;
      ctx.fillStyle = hexToRgba(cols.glow, 0.90);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const bob = Math.sin(animT * 5.0) * 1.0;
      ctx.fillText('?', rightCx + 6.5, eyeCy - h * 0.22 + bob);
      ctx.restore();
    }

    // Subtle detective `!` spark during alert_scan
    if (mood === 'alert_scan' && h >= 18) {
      ctx.save();
      ctx.font = `800 ${Math.max(9, Math.round(h * 0.42))}px 'Segoe UI', sans-serif`;
      ctx.fillStyle = 'rgba(234, 88, 12, 0.92)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const bob = Math.sin(animT * 7.5) * 0.8;
      ctx.fillText('!', rightCx + 6.5, eyeCy - h * 0.22 + bob);
      ctx.restore();
    }

    // Minimal 3-dot liquid thinking wave right beneath the eyes while working
    if (mood === 'working') {
      ctx.save();
      const baseX = cx - 5.4;
      const dotY = rect.y + rect.h - 2.0;
      for (let di = 0; di < 3; di++) {
        const wave = 0.5 + 0.5 * Math.sin(animT * 5.6 - di * 1.05);
        const dr = 1.05 + 0.55 * wave;
        ctx.fillStyle = hexToRgba(cols.glow, 0.36 + 0.62 * wave);
        ctx.beginPath();
        ctx.arc(baseX + di * 5.4, dotY - wave * 1.5, dr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawBlushCheeks(ctx, leftCx, rightCx, eyeCy, h, blush);
  }

  // Facial rig targets per mimic expression (exact Nelin_Notch/widgets.py _MIMIC_TARGETS)
  // [scaleL, scaleR, upperLidL, upperLidR, browL, browR, smileLift, blush]
  const MIMIC_TARGETS = {
    idle:         [1.00, 1.00, 0.00, 0.00,  0.00,  0.00, 0.00, 0.00],
    happy:        [1.05, 1.05, 0.00, 0.00,  0.00,  0.00, 0.95, 0.44],
    shy:          [1.00, 1.00, 0.00, 0.00,  0.00,  0.00, 0.95, 0.92],
    love:         [1.08, 1.08, 0.00, 0.00,  0.00,  0.00, 0.00, 0.82],
    starry:       [1.14, 1.14, 0.00, 0.00,  0.00,  0.00, 0.00, 0.18],
    wink:         [1.06, 1.00, 0.00, 0.00,  0.00,  0.00, 0.18, 0.35],
    curious:      [0.84, 1.18, 0.24, 0.00,  0.30, -0.18, 0.00, 0.00],
    surprised:    [1.24, 1.24, 0.00, 0.00,  0.00,  0.00, 0.00, 0.00],
    focused:      [1.03, 1.03, 0.20, 0.20,  0.88,  0.88, 0.00, 0.00],
    working:      [1.03, 1.03, 0.00, 0.00,  0.00,  0.00, 0.00, 0.00],
    sad:          [0.95, 0.95, 0.16, 0.16, -0.92, -0.92, 0.00, 0.00],
    sleepy:       [0.96, 0.96, 0.72, 0.72,  0.00,  0.00, 0.00, 0.00],
    dizzy:        [1.08, 1.08, 0.00, 0.00,  0.00,  0.00, 0.00, 0.25],
    squint:       [1.04, 1.04, 0.00, 0.00,  0.00,  0.00, 0.00, 0.45],
    suspicious:   [0.98, 0.98, 0.46, 0.46,  0.14,  0.14, 0.00, 0.00],
    crossed:      [1.06, 1.06, 0.00, 0.00,  0.00,  0.00, 0.15, 0.20],
    alert_scan:   [1.06, 1.06, 0.26, 0.26,  0.86,  0.86, 0.00, 0.00],
    morning_wake: [1.14, 1.14, 0.00, 0.00, -0.12, -0.12, 0.78, 0.48],
    stream:       [1.04, 1.04, 0.04, 0.04,  0.08, -0.08, 0.00, 0.00]
  };

  const IDLE_AUTO_MIMICS = [
    ['wink',       1.40, 22],
    ['curious',    2.10, 20],
    ['happy',      1.85, 18],
    ['shy',        1.90, 12],
    ['suspicious', 1.95, 12],
    ['starry',     1.55, 10],
    ['love',       1.50,  6],
    ['crossed',    1.45,  6]
  ];

  // =========================================================================
  // 4. LIQUID GLASS SHELL PAINTER (1:1 port of paint_liquid_glass_shell)
  // =========================================================================
  function paintLiquidGlassShell(ctx, opts) {
    const {
      cx, topY, w, h,
      cursorLocal,
      glowStrength = 0,
      glowAngle = 0,
      conicActive = false,
      accent = '#0EA5E9',
      accentAlt = '#8B5CF6',
      hoverAmt = 0
    } = opts;

    const x0 = cx - w * 0.5;
    const y0 = topY;
    const ear = computeNotchEarRadius(w, h);
    const rad = computeNotchBottomRadius(w, h);

    // 1. Soft airy floating shadow (4 subtle layers, never muddy!)
    ctx.save();
    for (let i = 4; i >= 1; i--) {
      const sw = w + i * 2.8;
      const sh = h + i * 2.1;
      traceNotchPath(ctx, cx, y0, sw, sh, false);
      const a = (0.044 * (5 - i)) / 4;
      ctx.fillStyle = `rgba(20, 32, 56, ${a.toFixed(4)})`;
      ctx.fill();
    }
    ctx.restore();

    // 2. Subtle colored outer halo during active AI / Genie states
    if (glowStrength > 0.06) {
      ctx.save();
      traceNotchPath(ctx, cx, y0, w, h, true);
      ctx.strokeStyle = hexToRgba(accent, 0.16 * glowStrength);
      ctx.lineWidth = 6.5;
      ctx.stroke();
      ctx.strokeStyle = hexToRgba(accent, 0.30 * glowStrength);
      ctx.lineWidth = 3.0;
      ctx.stroke();
      ctx.restore();
    }

    // 3. Clipped Liquid Glass interior: crystal milky veil + chromatic bevel + grain + sheen + pointer bloom
    ctx.save();
    traceNotchPath(ctx, cx, y0, w, h, false);
    ctx.clip();

    // Clear-crystal iOS 26 light veil (translucent so live backdrop-filter shows cleanly through!)
    const veil = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
    veil.addColorStop(0.00, `rgba(255, 255, 255, ${(0.58 + hoverAmt * 0.06).toFixed(3)})`);
    veil.addColorStop(0.45, `rgba(238, 245, 255, ${(0.34 + hoverAmt * 0.05).toFixed(3)})`);
    veil.addColorStop(1.00, `rgba(222, 236, 254, ${(0.48 + hoverAmt * 0.06).toFixed(3)})`);
    ctx.fillStyle = veil;
    ctx.fillRect(x0 - ear - 4, y0 - 2, w + ear * 2 + 8, h + 6);

    // Glisse 1.0 convex optical bevel depth ring (subtle edge lensing curve)
    const bevelRing = ctx.createLinearGradient(x0, y0, x0, y0 + h);
    bevelRing.addColorStop(0.00, 'rgba(255, 255, 255, 0.28)');
    bevelRing.addColorStop(0.55, 'rgba(186, 210, 242, 0.06)');
    bevelRing.addColorStop(0.84, 'rgba(148, 178, 222, 0.14)');
    bevelRing.addColorStop(1.00, 'rgba(255, 255, 255, 0.56)');
    ctx.fillStyle = bevelRing;
    ctx.fillRect(x0 - ear - 2, y0, w + ear * 2 + 4, h);

    // Subtle Glisse RGB chromatic edge dispersion along curved bottom bevel
    const chromaL = ctx.createRadialGradient(x0 + rad * 0.65, y0 + h - rad * 0.35, 1, x0 + rad * 0.65, y0 + h - rad * 0.35, rad * 1.45);
    chromaL.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
    chromaL.addColorStop(0.55, 'rgba(125, 211, 252, 0.06)');
    chromaL.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = chromaL;
    ctx.fillRect(x0 - ear, y0, w + ear * 2, h);

    const chromaR = ctx.createRadialGradient(x0 + w - rad * 0.65, y0 + h - rad * 0.35, 1, x0 + w - rad * 0.65, y0 + h - rad * 0.35, rad * 1.45);
    chromaR.addColorStop(0, 'rgba(139, 92, 246, 0.15)');
    chromaR.addColorStop(0.55, 'rgba(236, 72, 153, 0.04)');
    chromaR.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = chromaR;
    ctx.fillRect(x0 - ear, y0, w + ear * 2, h);

    // Delicate etched monochromatic film grain (matching get_film_grain_pixmap at 0.14 opacity)
    const grain = getFilmGrainCanvas();
    if (grain) {
      ctx.save();
      ctx.globalAlpha = 0.15;
      const pat = ctx.createPattern(grain, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(x0 - ear, y0, w + ear * 2, h);
      }
      ctx.restore();
    }

    // Glisse top glass specular sheen (`sheen_h = min(h * 0.46, 36)`)
    const sheenH = Math.min(h * 0.46, 36);
    const sheen = ctx.createLinearGradient(x0, y0, x0, y0 + sheenH);
    sheen.addColorStop(0.00, 'rgba(255, 255, 255, 0.64)');
    sheen.addColorStop(0.48, 'rgba(255, 255, 255, 0.18)');
    sheen.addColorStop(1.00, 'rgba(255, 255, 255, 0.00)');
    ctx.fillStyle = sheen;
    ctx.fillRect(x0 - ear, y0, w + ear * 2, sheenH);

    // Subtle bottom internal bevel bounce highlight (lens magnification rim gleam)
    const botBounce = ctx.createLinearGradient(x0, y0 + h - 8, x0, y0 + h);
    botBounce.addColorStop(0, 'rgba(255, 255, 255, 0)');
    botBounce.addColorStop(1, 'rgba(255, 255, 255, 0.42)');
    ctx.fillStyle = botBounce;
    ctx.fillRect(x0 - ear, y0 + h - 8, w + ear * 2, 8);

    // Subtle accent aurora mist when AI is active or hovered
    const auraLevel = Math.max(glowStrength * 0.85, hoverAmt * 0.35);
    if (auraLevel > 0.04) {
      const ar = Math.max(w, h) * 0.62;
      const aurora = ctx.createRadialGradient(cx, y0 + h * 0.18, 2, cx, y0 + h * 0.18, ar);
      aurora.addColorStop(0, hexToRgba(accent, 0.16 * auraLevel));
      aurora.addColorStop(1, hexToRgba(accent, 0));
      ctx.fillStyle = aurora;
      ctx.fillRect(x0 - ear, y0, w + ear * 2, h);
    }

    // Instant 0.05ms Glisse interactive pointer light bloom
    if (cursorLocal) {
      const gr = Math.max(48, Math.min(110, w * 0.52));
      const glint = ctx.createRadialGradient(cursorLocal.x, cursorLocal.y, 0, cursorLocal.x, cursorLocal.y, gr);
      glint.addColorStop(0.0, 'rgba(255, 255, 255, 0.44)');
      glint.addColorStop(0.55, 'rgba(255, 255, 255, 0.14)');
      glint.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glint;
      ctx.fillRect(x0 - ear, y0, w + ear * 2, h);
    }

    ctx.restore();

    // 4. Razor-sharp 1:1 Vector Rim (open top edge so notch merges seamlessly into top bezel!)
    ctx.save();
    traceNotchPath(ctx, cx, y0, w, h, true);
    if (conicActive && glowStrength > 0.32) {
      // Rotating neon-ice sweep (exact Nelin_Notch active border!)
      let strokeStyle;
      if (typeof ctx.createConicGradient === 'function') {
        const conic = ctx.createConicGradient(glowAngle, cx, y0 + h * 0.5);
        conic.addColorStop(0.00, accent);
        conic.addColorStop(0.25, accentAlt);
        conic.addColorStop(0.55, 'rgba(255, 255, 255, 0.85)');
        conic.addColorStop(0.85, 'rgba(255, 255, 255, 0.30)');
        conic.addColorStop(1.00, accent);
        strokeStyle = conic;
      } else {
        const lg = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
        lg.addColorStop(0, accent);
        lg.addColorStop(0.5, accentAlt);
        lg.addColorStop(1, '#38BDF8');
        strokeStyle = lg;
      }
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = 2.0;
      ctx.stroke();
    } else {
      // Structural hairline contrast + exact iOS 26.1 dual-diagonal `|nx + ny|` specular rim
      ctx.strokeStyle = 'rgba(26, 66, 138, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const rim = ctx.createLinearGradient(x0 - ear, y0, x0 + w + ear, y0 + h);
      rim.addColorStop(0.00, 'rgba(255, 255, 255, 0.96)');
      rim.addColorStop(0.22, 'rgba(255, 255, 255, 0.62)');
      rim.addColorStop(0.50, 'rgba(255, 255, 255, 0.22)');
      rim.addColorStop(0.78, 'rgba(255, 255, 255, 0.58)');
      rim.addColorStop(1.00, 'rgba(255, 255, 255, 0.94)');
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.45;
      ctx.stroke();
    }
    ctx.restore();

    // 5. Delicate inner recessed glass hairline along bottom curve
    ctx.save();
    traceNotchPath(ctx, cx, y0, w - 2.4, h - 1.3, true);
    const inRim = ctx.createLinearGradient(x0, y0, x0, y0 + h);
    inRim.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    inRim.addColorStop(0.45, 'rgba(255, 255, 255, 0.08)');
    inRim.addColorStop(1, 'rgba(255, 255, 255, 0.34)');
    ctx.strokeStyle = inRim;
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // 5. LIVE PIXEL-FAITHFUL SNAPSHOT + 60FPS TRUE MACOS GENIE EFFECT ENGINE
  //    100% file:// safe (zero SVG foreignObject / zero CORS taint!)
  // =========================================================================
  function parseRgbaAlpha(colorStr) {
    if (!colorStr || colorStr === 'transparent') return 0;
    const m = colorStr.match(/rgba?\(([^)]+)\)/);
    if (!m) return 1;
    const parts = m[1].split(',').map((s) => parseFloat(s.trim()));
    return parts.length >= 4 ? parts[3] : 1;
  }

  function parseRadius(cs, w, h) {
    const r = parseFloat(cs.borderTopLeftRadius) || 0;
    return cs.borderTopLeftRadius.endsWith('%') ? Math.min(w, h) * r / 100 : r;
  }

  function paintCssGradientOrBg(ctx, cs, x, y, w, h, rad, el) {
    // Text-clipped gradients belong to the glyphs, never the entire text box.
    if (cs.backgroundClip === 'text') return;
    const bgImg = cs.backgroundImage || '';
    const bgCol = cs.backgroundColor;
    let painted = false;

    // 1. Paint linear-gradient base layer (supports multi-layer backgrounds like #assistantDock!)
    const linIdx = bgImg.indexOf('linear-gradient(');
    if (linIdx !== -1) {
      const slice = bgImg.slice(linIdx);
      let depth = 0, end = slice.length;
      for (let i = 0; i < slice.length; i++) {
        if (slice[i] === '(') depth++;
        else if (slice[i] === ')') { depth--; if (depth === 0) { end = i + 1; break; } }
      }
      const linStr = slice.slice(0, end);
      const colorMatches = linStr.match(/rgba?\([^)]+\)|#[0-9a-fA-F]{3,8}/g);
      if (colorMatches && colorMatches.length >= 2) {
        const g = ctx.createLinearGradient(x, y, x + w * 0.85, y + h);
        const lastIdx = colorMatches.length - 1;
        for (let i = 0; i <= lastIdx; i++) {
          g.addColorStop(i / lastIdx, colorMatches[i]);
        }
        ctx.fillStyle = g;
        traceRoundedRect(ctx, x, y, w, h, rad);
        ctx.fill();
        painted = true;
      }
    }

    // 2. Keep #assistantDock's soft ambient sky-ice radial glow layers faithful to live DOM
    if (el && el.id === 'assistantDock') {
      ctx.save();
      traceRoundedRect(ctx, x, y, w, h, rad);
      ctx.clip();
      if (bgImg.includes('172, 188, 255') || bgImg.includes('158, 219, 255')) {
        const g1 = ctx.createRadialGradient(x + w * 0.14, y + h * 0.56, 0, x + w * 0.14, y + h * 0.56, Math.max(w, h) * 0.65);
        g1.addColorStop(0, 'rgba(158, 219, 255, 0.55)');
        g1.addColorStop(1, 'rgba(158, 219, 255, 0)');
        ctx.fillStyle = g1;
        ctx.fillRect(x, y, w, h);

        const g2 = ctx.createRadialGradient(x + w * 0.20, y + h * 0.94, 0, x + w * 0.20, y + h * 0.94, Math.max(w, h) * 0.52);
        g2.addColorStop(0, 'rgba(172, 188, 255, 0.45)');
        g2.addColorStop(1, 'rgba(172, 188, 255, 0)');
        ctx.fillStyle = g2;
        ctx.fillRect(x, y, w, h);

        const g3 = ctx.createRadialGradient(x + w * 0.85, y + h * 0.20, 0, x + w * 0.85, y + h * 0.20, Math.max(w, h) * 0.58);
        g3.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
        g3.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g3;
        ctx.fillRect(x, y, w, h);
      } else {
        const gc = ctx.createRadialGradient(x + w * 0.5, y + h * 0.44, 0, x + w * 0.5, y + h * 0.44, Math.max(w, h) * 0.65);
        gc.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        gc.addColorStop(0.55, 'rgba(241, 251, 255, 0.55)');
        gc.addColorStop(1, 'rgba(241, 251, 255, 0)');
        ctx.fillStyle = gc;
        ctx.fillRect(x, y, w, h);
      }
      ctx.restore();
    }

    // 3. Keep the companion's dark luminous glass disk (#voiceOrb) intact even inside multi-layer backgrounds!
    const circIdx = bgImg.indexOf('radial-gradient(circle at ');
    if (circIdx !== -1) {
      const slice = bgImg.slice(circIdx);
      let depth = 0, end = slice.length;
      for (let i = 0; i < slice.length; i++) {
        if (slice[i] === '(') depth++;
        else if (slice[i] === ')') { depth--; if (depth === 0) { end = i + 1; break; } }
      }
      const circStr = slice.slice(0, end);
      const center = circStr.match(/at ([\d.]+)% ([\d.]+)%/);
      const stops = [...circStr.matchAll(/(rgba?\([^)]+\)) ([\d.]+)%/g)];
      if (center && stops.length >= 2) {
        if (el && el.id === 'voiceOrb') {
          ctx.save();
          const cx = x + w * 0.5, cy = y + h * 0.5, rOuter = w * 0.62;
          const halo = ctx.createRadialGradient(cx, cy, w * 0.42, cx, cy, rOuter);
          halo.addColorStop(0, 'rgba(112, 163, 255, 0.42)');
          halo.addColorStop(0.55, 'rgba(112, 163, 255, 0.14)');
          halo.addColorStop(1, 'rgba(112, 163, 255, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        const dx = w * Number(center[1]) / 100;
        const dy = h * Number(center[2]) / 100;
        const radius = Math.hypot(Math.max(dx, w - dx), Math.max(dy, h - dy));
        const gradient = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, radius);
        for (const [, color, offset] of stops) gradient.addColorStop(clamp(Number(offset) / 100, 0, 1), color);
        ctx.fillStyle = gradient;
        traceRoundedRect(ctx, x, y, w, h, rad);
        ctx.fill();
        if (el && el.id === 'voiceOrb') {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(x + w * 0.5, y + h * 0.5, w * 0.55, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        painted = true;
      }
    }

    if (!painted && bgCol && parseRgbaAlpha(bgCol) > 0.01) {
      ctx.fillStyle = bgCol;
      traceRoundedRect(ctx, x, y, w, h, rad);
      ctx.fill();
    }
  }

  function paintBorders(ctx, cs, x, y, w, h, rad) {
    const bt = parseFloat(cs.borderTopWidth) || 0;
    const br = parseFloat(cs.borderRightWidth) || 0;
    const bb = parseFloat(cs.borderBottomWidth) || 0;
    const bl = parseFloat(cs.borderLeftWidth) || 0;

    if (bt > 0 && bt === br && bt === bb && bt === bl) {
      if (parseRgbaAlpha(cs.borderTopColor) > 0.01) {
        ctx.strokeStyle = cs.borderTopColor;
        ctx.lineWidth = bt;
        traceRoundedRect(ctx, x + bt * 0.5, y + bt * 0.5, Math.max(0, w - bt), Math.max(0, h - bt), Math.max(0, rad - bt * 0.5));
        ctx.stroke();
      }
      return;
    }
    // Individual borders (e.g., accent right border on DTC / perm / indicator cards or column divider)
    if (bt > 0 && parseRgbaAlpha(cs.borderTopColor) > 0.01) {
      ctx.fillStyle = cs.borderTopColor;
      ctx.fillRect(x, y, w, bt);
    }
    if (bb > 0 && parseRgbaAlpha(cs.borderBottomColor) > 0.01) {
      ctx.fillStyle = cs.borderBottomColor;
      ctx.fillRect(x, y + h - bb, w, bb);
    }
    if (bl > 0 && parseRgbaAlpha(cs.borderLeftColor) > 0.01) {
      ctx.fillStyle = cs.borderLeftColor;
      ctx.fillRect(x, y, bl, h);
    }
    if (br > 0 && parseRgbaAlpha(cs.borderRightColor) > 0.01) {
      ctx.fillStyle = cs.borderRightColor;
      ctx.fillRect(x + w - br, y, br, h);
    }
  }

  // Keep the tab icons and the car's leader lines in the moving sheet. The
  // screen transform accounts for the SVG viewBox, nested groups and rotation.
  function paintSheetVectors(ctx, svg, rootRect) {
    for (const shape of svg.querySelectorAll('path,line,polygon,polyline,circle')) {
      const style = getComputedStyle(shape);
      if (style.display === 'none' || shape.classList.contains('target')) continue;
      const m = shape.getScreenCTM();
      if (!m) continue;
      const path = new Path2D(shape.getAttribute('d') || '');
      if (shape.tagName === 'line') {
        path.moveTo(shape.x1.baseVal.value, shape.y1.baseVal.value);
        path.lineTo(shape.x2.baseVal.value, shape.y2.baseVal.value);
      } else if (shape.tagName === 'circle') {
        path.arc(shape.cx.baseVal.value, shape.cy.baseVal.value, parseFloat(style.r) || 0, 0, Math.PI * 2);
      } else if (shape.points) {
        for (const point of shape.points) path.lineTo(point.x, point.y);
        if (shape.tagName === 'polygon') path.closePath();
      }
      ctx.save();
      ctx.transform(m.a, m.b, m.c, m.d, m.e - rootRect.left, m.f - rootRect.top);
      if (style.fill !== 'none') {
        ctx.fillStyle = style.fill;
        ctx.fill(path);
      }
      if (style.stroke !== 'none') {
        ctx.strokeStyle = style.stroke;
        ctx.lineWidth = parseFloat(style.strokeWidth);
        ctx.lineCap = style.strokeLinecap;
        ctx.lineJoin = style.strokeLinejoin;
        ctx.stroke(path);
      }
      ctx.restore();
    }
  }

  function captureElementSnapshot(rootEl) {
    const rootRect = rootEl.getBoundingClientRect();
    const w = Math.max(1, Math.round(rootRect.width));
    const h = Math.max(1, Math.round(rootRect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const snap = document.createElement('canvas');
    snap.width = Math.round(w * dpr);
    snap.height = Math.round(h * dpr);
    const ctx = snap.getContext('2d',{willReadFrequently:true});
    ctx.scale(dpr, dpr);

    // Base fill
    const surface = ctx.createLinearGradient(0, 0, w, h);
    surface.addColorStop(0, '#d7efff');
    surface.addColorStop(0.65, '#f7fbff');
    surface.addColorStop(1, '#e1eeff');
    ctx.fillStyle = surface;
    ctx.fillRect(0, 0, w, h);

    const range = document.createRange();

    function walk(node, clipBox) {
      if (!node) return;
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.nodeValue;
        if (!text || !text.trim()) return;
        const parent = node.parentElement;
        if (!parent) return;
        const cs = window.getComputedStyle(parent);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.02) return;

        range.selectNodeContents(node);
        const rawRects = Array.from(range.getClientRects()).filter((rr) => rr.width > 0 && rr.height > 0);
        if (!rawRects.length) return;

        // Quick vertical cull against clipBox using overall text bounding box
        const bbox = range.getBoundingClientRect();
        if (bbox.bottom - rootRect.top < clipBox.y || bbox.top - rootRect.top > clipBox.y + clipBox.h) return;

        // Merge bidi fragments (RTL Persian + LTR English/numbers) that share the same visual line!
        const visualLines = [];
        for (const rr of rawRects) {
          let merged = false;
          for (const vl of visualLines) {
            if (Math.abs(rr.top - vl.top) <= 4.5) {
              vl.left = Math.min(vl.left, rr.left);
              vl.right = Math.max(vl.right, rr.right);
              vl.top = Math.min(vl.top, rr.top);
              vl.bottom = Math.max(vl.bottom, rr.bottom);
              merged = true;
              break;
            }
          }
          if (!merged) {
            visualLines.push({ left: rr.left, right: rr.right, top: rr.top, bottom: rr.bottom });
          }
        }
        visualLines.sort((a, b) => a.top - b.top);

        ctx.save();
        ctx.beginPath();
        ctx.rect(clipBox.x, clipBox.y, clipBox.w, clipBox.h);
        ctx.clip();

        ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        ctx.fillStyle = cs.color;
        ctx.textBaseline = 'middle';
        ctx.direction = cs.direction === 'rtl' ? 'rtl' : 'ltr';
        ctx.textAlign = 'center';

        const trimmed = text.trim();
        if (visualLines.length === 1) {
          const vl = visualLines[0];
          const lw = vl.right - vl.left;
          const lh = vl.bottom - vl.top;
          const cxT = (vl.left - rootRect.left) + lw * 0.5;
          const cyT = (vl.top - rootRect.top) + lh * 0.54;
          ctx.fillText(trimmed, cxT, cyT, lw + 6);
        } else {
          // True multi-line text: split words ONLY when vertical top actually jumps to the next line!
          const len = text.length;
          const subRange = document.createRange();
          const lineBox = (from, to) => {
            subRange.setStart(node, from);
            subRange.setEnd(node, to);
            const rs = Array.from(subRange.getClientRects()).filter((rr) => rr.width > 0 && rr.height > 0);
            if (!rs.length) return null;
            let minT = rs[0].top, maxT = rs[0].top, minL = rs[0].left, maxR = rs[0].right, maxB = rs[0].bottom;
            for (const rr of rs) {
              if (rr.top < minT) minT = rr.top;
              if (rr.top > maxT) maxT = rr.top;
              if (rr.left < minL) minL = rr.left;
              if (rr.right > maxR) maxR = rr.right;
              if (rr.bottom > maxB) maxB = rr.bottom;
            }
            return { multi: (maxT - minT) > 4.5, left: minL, right: maxR, top: minT, bottom: maxB };
          };

          let startIdx = 0;
          while (startIdx < len && /\s/.test(text[startIdx])) startIdx++;
          let lineStart = startIdx;
          let prevBox = null;
          let pos = startIdx;

          const flushSeg = (from, to, b) => {
            const seg = text.slice(from, to).trim();
            if (!seg || !b) return;
            const lw = b.right - b.left;
            const lh = b.bottom - b.top;
            const cyL = (b.top - rootRect.top) + lh * 0.54;
            if (cyL + lh < clipBox.y || cyL - lh > clipBox.y + clipBox.h) return;
            const cxL = (b.left - rootRect.left) + lw * 0.5;
            ctx.fillText(seg, cxL, cyL, lw + 6);
          };

          while (pos < len) {
            let nextSpace = text.indexOf(' ', pos);
            if (nextSpace === -1) nextSpace = len;
            else nextSpace += 1;
            const b = lineBox(lineStart, nextSpace);
            if (b && b.multi && pos > lineStart) {
              flushSeg(lineStart, pos, prevBox || lineBox(lineStart, pos));
              lineStart = pos;
              prevBox = lineBox(lineStart, nextSpace);
            } else if (b) {
              prevBox = b;
            }
            pos = nextSpace;
          }
          if (lineStart < len) {
            flushSeg(lineStart, len, lineBox(lineStart, len) || prevBox);
          }
        }
        ctx.restore();
        return;
      }

      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const el = node;
      if (el.hidden) return;
      const cs = window.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.02) return;

      // `display: contents` boxes have 0x0 getBoundingClientRect() but visible children!
      if (cs.display === 'contents') {
        const kids = el.childNodes;
        for (let i = 0; i < kids.length; i++) walk(kids[i], clipBox);
        return;
      }

      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;

      const x = r.left - rootRect.left;
      const y = r.top - rootRect.top;
      const ew = r.width;
      const eh = r.height;

      // Cull outside current clip region
      if (x + ew < clipBox.x || x > clipBox.x + clipBox.w || y + eh < clipBox.y || y > clipBox.y + clipBox.h) {
        return;
      }

      const rad = parseRadius(cs, ew, eh);

      ctx.save();
      ctx.beginPath();
      ctx.rect(clipBox.x, clipBox.y, clipBox.w, clipBox.h);
      ctx.clip();

      const elOpacity = parseFloat(cs.opacity);
      if (!isNaN(elOpacity) && elOpacity < 0.99) ctx.globalAlpha *= elOpacity;

      if (el !== rootEl) {
        paintCssGradientOrBg(ctx, cs, x, y, ew, eh, rad, el);
        paintBorders(ctx, cs, x, y, ew, eh, rad);
      }

      // Live <canvas> charts (Water Temp, RPM, O2 Oscilloscope, FFT, Crank wave) — copy pixel-for-pixel!
      if (el.tagName === 'CANVAS' && el.width > 0 && el.height > 0) {
        try {
          ctx.drawImage(el, x, y, ew, eh);
        } catch (_) {}
      }

      // Inline artwork images (e.g., chat-glass.svg, vehicle.svg)
      if (el.tagName === 'IMG' && el.complete && el.naturalWidth > 0) {
        try {
          ctx.drawImage(el, x, y, ew, eh);
        } catch (_) {}
      }

      // Input placeholder / value
      if (el.tagName === 'INPUT') {
        const val = el.value || el.placeholder || '';
        if (val) {
          ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          ctx.fillStyle = el.value ? cs.color : '#8494ad';
          ctx.direction = 'rtl';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(val, x + ew - 13, y + eh * 0.52);
        }
      }

      if (el.tagName === 'svg' || el.tagName === 'SVG') {
        paintSheetVectors(ctx, el, rootRect);
        ctx.restore();
        return;
      }

      ctx.restore();

      // Intersect clipBox if container clips overflow
      let nextClip = clipBox;
      const ov = cs.overflow + ' ' + cs.overflowY + ' ' + cs.overflowX;
      if (ov.includes('hidden') || ov.includes('auto') || ov.includes('scroll')) {
        const nx0 = Math.max(clipBox.x, x);
        const ny0 = Math.max(clipBox.y, y);
        const nx1 = Math.min(clipBox.x + clipBox.w, x + ew);
        const ny1 = Math.min(clipBox.y + clipBox.h, y + eh);
        nextClip = { x: nx0, y: ny0, w: Math.max(0, nx1 - nx0), h: Math.max(0, ny1 - ny0) };
        if (nextClip.w <= 0 || nextClip.h <= 0) return;
      }

      const kids = el.childNodes;
      for (let i = 0; i < kids.length; i++) {
        walk(kids[i], nextClip);
      }
    }

    walk(rootEl, { x: 0, y: 0, w, h });
    return snap;
  }

  // =========================================================================
  // 6. MAIN NOTCH + GENIE CONTROLLER
  // =========================================================================
  function initNelinDiagNotch() {
    const tabletScreen = document.querySelector('.tablet-screen');
    const screenHome = document.getElementById('screenHome');
    const screenAgent = document.getElementById('screenAgent');
    const notchHost = document.getElementById('nelinNotchHost');
    const notchBackdrop = document.getElementById('nelinNotchBackdrop');
    const notchCanvas = document.getElementById('nelinNotchCanvas');
    const notchHit = document.getElementById('nelinNotchHit');
    const genieCanvas = document.getElementById('genieCanvas');
    const styleMenu = document.getElementById('notchStyleMenu');
    const cloudBubble = document.getElementById('notchCloudBubble');
    const cloudSvg = document.getElementById('notchCloudSvg');
    const cloudText = document.getElementById('notchCloudText');
    const depthScrim = document.getElementById('agentDepthScrim');

    if (!tabletScreen || !notchHost || !notchCanvas || !notchHit || !genieCanvas) return;

    const nctx = notchCanvas.getContext('2d');
    const docked = screenAgent.classList.contains('with-explorer');
    // Keep the warped strips and their source on the same raster backend.
    const gctx = genieCanvas.getContext('2d',{willReadFrequently:true});
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let welcome = null;
    let surfaceWidth, surfaceHeight;
    let genieDpr = 1;
    const leftPts = new Float32Array(166);
    const rightPts = new Float32Array(166);
    const yPts = new Float32Array(166);
    let progress = 1;
    let fadeOnly = false;

    // Load persisted eye style (defaults to 'capsule' matching user's live Nelin_Notch settings!)
    let savedStyle = 'capsule';
    try {
      const s = localStorage.getItem(STORAGE_EYE_STYLE_KEY);
      if (s && VALID_STYLES.includes(s)) savedStyle = s;
    } catch (_) {}

    // Notch host canvas box (generous padding for expanded label showcase + concave ears + soft drop shadow)
    const HOST_W = 300;
    const HOST_H = 74;
    const IDLE_W = 118;
    const IDLE_H = 36;
    const HOVER_W = 136;
    const HOVER_H = 42;
    const ACTIVE_W = 130;
    const ACTIVE_H = 40;
    const LABEL_W = 168;
    const LABEL_H = 38;
    const SLEEP_AFTER = 48;
    // Leave a short clear frame between the eyes and the title in either direction.
    const EYES_OUT = 0.095;
    const TITLE_IN = 0.105;
    const TITLE_OUT = 0.825;
    const EYES_IN = 0.835;

    const CLOUD_MESSAGES = [
      { text: 'برای گفت‌وگو لمس کنید', mood: 'wink' },
      { text: 'کمک می‌خوای؟',           mood: 'curious' }
    ];

    // Damped springs (exact Nelin_Notch feel!)
    const wSpring = new SpringValue(IDLE_W, 340, 24);
    const hSpring = new SpringValue(IDLE_H, 340, 24);
    const hoverSpring = new SpringValue(0, 260, 24, 0.005, 0.01);
    const glowSpring = new SpringValue(0, 190, 22, 0.005, 0.01);

    // State
    const now0 = performance.now() / 1000;
    const st = {
      eyeStyle: savedStyle,
      isOpen: false,
      animatingGenie: false,
      hovered: false,
      cursorLocal: null,
      pointerClient: null,
      prevPointer: null,
      prevVx: 0,
      wiggleScore: 0,
      swooshCooldown: 0,
      lastActivityTs: now0,
      wasSleeping: false,
      // Click-to-look focus target (user request: "جایی که کاربر کلیک میکنه نگاه کنه")
      clickFocus: null, // { x, y, until }
      clickPop: 0,
      rapidClickCount: 0,
      lastClickTs: 0,

      // Eyes facial rig (exact Nelin_Notch/widgets.py)
      baseMood: 'idle',
      renderedMood: 'idle',
      overrideMood: null,
      overrideUntil: 0,
      followupMood: null,
      followupDur: 0,
      gx: 0,
      gy: 0,
      saccadeX: 0,
      saccadeY: 0,
      nextSaccadeTs: now0 + randRange(2.2, 4.4),
      blinkL: 1,
      blinkR: 1,
      blinkPhase: -1,
      doubleBlink: false,
      nextBlinkTs: now0 + randRange(2.4, 4.8),
      scaleL: 1,
      scaleR: 1,
      ulidL: 0,
      ulidR: 0,
      browL: 0,
      browR: 0,
      smileLift: 0,
      blush: 0,
      bounceY: 0,
      bounceVel: 0,
      animT: Math.random() * 20,
      nextAutoMimicTs: now0 + randRange(4.4, 7.6),

      // Liquid Glass conic & accent
      glowAngle: 0,
      conicActive: false,
      accent: '#0EA5E9',
      accentAlt: '#8B5CF6',
      lastFrameTs: now0,

      // Genie state
      genieSnap: null,
      genieTargetRect: null, // { left, top, right, bottom, radius }
      genieMode: null, // 'open' | 'close'
      genieStartMs: 0,
      genieLastMs: 0,
      genieDurationMs: 560,
      genieForcedGazeY: null,

      // Touch optimization state (press, swipe down/up, long-press, liquid ripples, finger pet)
      touchPress: null,
      suppressNextClick: false,
      touchRipples: [], // { x, y, t, dur }
      petRubScore: 0,
      petCooldown: 0,

      // Periodic title and floating thought cloud.
      labelProg: -1,          // -1 = inactive, 0..1 = active showcase
      labelDuration: 4.5,
      cloudVisible: false,
      cloudUntil: 0,
      sleepHint: 'title',
      ambientStep: 0,         // cycles: 0=label, 1=cloud("برای گفت‌وگو لمس کنید"), 2=cloud("کمک می‌خوای؟"), 3=label ...
      nextAmbientTs: now0 + 3.4
    };

    // Configure HiDPI Notch canvas
    function resizeNotchCanvas() {
      const dpr = window.devicePixelRatio || 1;
      notchCanvas.width = Math.round(HOST_W * dpr);
      notchCanvas.height = Math.round(HOST_H * dpr);
      notchCanvas.style.width = HOST_W + 'px';
      notchCanvas.style.height = HOST_H + 'px';
      nctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function resizeGenieCanvas() {
      genieDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      surfaceWidth = tabletScreen.clientWidth;
      surfaceHeight = tabletScreen.clientHeight;
      const w = Math.round(surfaceWidth * genieDpr), h = Math.round(surfaceHeight * genieDpr);
      if (genieCanvas.width !== w) genieCanvas.width = w;
      if (genieCanvas.height !== h) genieCanvas.height = h;
      gctx.setTransform(genieDpr, 0, 0, genieDpr, 0, 0);
    }

    function pickAutoMimic() {
      let total = 0;
      for (const item of IDLE_AUTO_MIMICS) total += item[2];
      let r = Math.random() * total;
      for (const [m, dur, wt] of IDLE_AUTO_MIMICS) {
        r -= wt;
        if (r <= 0) return [m, dur];
      }
      return ['wink', 1.4];
    }

    function triggerReaction(mood, duration = 1.5, bounce = true, followup = null, followupDur = 0.95) {
      if (!MIMIC_TARGETS[mood]) return;
      const now = performance.now() / 1000;
      st.overrideMood = mood;
      st.overrideUntil = now + Math.max(0.35, duration);
      st.followupMood = followup && MIMIC_TARGETS[followup] ? followup : null;
      st.followupDur = Math.max(0.35, followupDur);
      st.wasSleeping = false;
      if (bounce) st.bounceVel = -36;
    }

    function setAssistantMood(mood) {
      const valid = MIMIC_TARGETS[mood] ? mood : 'idle';
      if (st.baseMood !== valid) {
        st.baseMood = valid;
        if (valid !== 'idle') {
          st.overrideMood = null;
          st.bounceVel = -22;
        }
      }
      if (valid === 'working') {
        st.conicActive = true;
        st.accent = '#0EA5E9';
        st.accentAlt = '#8B5CF6';
        glowSpring.setTarget(0.88);
      } else if (valid === 'alert_scan') {
        st.conicActive = true;
        st.accent = '#EA8A00';
        st.accentAlt = '#EF4444';
        glowSpring.setTarget(0.92);
      } else if (valid === 'focused') {
        st.conicActive = true;
        st.accent = '#1A428A';
        st.accentAlt = '#38BDF8';
        glowSpring.setTarget(0.82);
      } else if (valid === 'stream') {
        st.conicActive = true;
        st.accent = '#10B981';
        st.accentAlt = '#0EA5E9';
        glowSpring.setTarget(0.62);
      } else {
        st.conicActive = false;
        st.accent = '#0EA5E9';
        st.accentAlt = '#8B5CF6';
        glowSpring.setTarget(st.isOpen ? 0.25 : 0);
      }
      updateNotchTargetDims();
    }

    function updateNotchTargetDims() {
      if (st.animatingGenie) {
        wSpring.setTarget(ACTIVE_W + 10);
        hSpring.setTarget(ACTIVE_H + 3);
      } else if (st.labelProg >= 0 && st.labelProg < EYES_IN) {
        wSpring.setTarget(LABEL_W);
        hSpring.setTarget(LABEL_H);
      } else if (st.hovered) {
        wSpring.setTarget(HOVER_W);
        hSpring.setTarget(HOVER_H);
      } else if (st.isOpen || st.baseMood !== 'idle') {
        wSpring.setTarget(ACTIVE_W);
        hSpring.setTarget(ACTIVE_H);
      } else {
        wSpring.setTarget(IDLE_W);
        hSpring.setTarget(IDLE_H);
      }
    }

    // =======================================================================
    // PERIODIC TITLE + LIQUID GLASS THOUGHT CLOUD
    // =======================================================================
    function renderCloudSvg(w, h) {
      if (!cloudSvg) return;
      const W = Math.max(96, Math.round(w));
      const H = Math.max(38, Math.round(h));
      const f = (n) => n.toFixed(1);
      // Smooth sculpted fluffy cumulus Liquid Glass cloud path fitting W x H cleanly
      const d = [
        `M ${f(22)} ${f(H - 4)}`,
        `C ${f(6)} ${f(H - 4)}, ${f(2)} ${f(H - 16)}, ${f(5)} ${f(H * 0.48)}`,
        `C ${f(7)} ${f(H * 0.24)}, ${f(20)} ${f(9)}, ${f(W * 0.24)} ${f(10)}`,
        `C ${f(W * 0.28)} ${f(1.5)}, ${f(W * 0.41)} ${f(0.5)}, ${f(W * 0.49)} ${f(5.5)}`,
        `C ${f(W * 0.55)} ${f(-1.5)}, ${f(W * 0.70)} ${f(-0.5)}, ${f(W * 0.76)} ${f(9.5)}`,
        `C ${f(W - 18)} ${f(7.5)}, ${f(W - 5)} ${f(H * 0.24)}, ${f(W - 4)} ${f(H * 0.50)}`,
        `C ${f(W - 2)} ${f(H - 14)}, ${f(W - 8)} ${f(H - 4)}, ${f(W - 22)} ${f(H - 4)}`,
        `C ${f(W * 0.72)} ${f(H - 1.2)}, ${f(W * 0.56)} ${f(H - 2)}, ${f(W * 0.48)} ${f(H - 4)}`,
        `C ${f(W * 0.36)} ${f(H - 1.2)}, ${f(W * 0.26)} ${f(H - 2)}, ${f(22)} ${f(H - 4)} Z`
      ].join(' ');

      const topSheenD = [
        `M ${f(20)} ${f(H * 0.46)}`,
        `C ${f(24)} ${f(12)}, ${f(W * 0.36)} ${f(4)}, ${f(W * 0.52)} ${f(5)}`,
        `C ${f(W * 0.68)} ${f(3)}, ${f(W - 22)} ${f(12)}, ${f(W - 18)} ${f(H * 0.44)}`,
        `C ${f(W * 0.68)} ${f(H * 0.30)}, ${f(W * 0.32)} ${f(H * 0.30)}, ${f(20)} ${f(H * 0.46)} Z`
      ].join(' ');

      cloudSvg.setAttribute('viewBox', `0 -3 ${W} ${H + 5}`);
      cloudSvg.innerHTML = `
        <defs>
          <linearGradient id="cloudGlassFill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.93" />
            <stop offset="50%" stop-color="#EEF5FF" stop-opacity="0.82" />
            <stop offset="100%" stop-color="#DCEBFF" stop-opacity="0.88" />
          </linearGradient>
          <linearGradient id="cloudRimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.98" />
            <stop offset="50%" stop-color="#BAE6FD" stop-opacity="0.58" />
            <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.95" />
          </linearGradient>
          <linearGradient id="cloudTopSheen" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.78" />
            <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.0" />
          </linearGradient>
        </defs>
        <path d="${d}" fill="url(#cloudGlassFill)" stroke="rgba(26,66,138,0.14)" stroke-width="1.2" />
        <path d="${topSheenD}" fill="url(#cloudTopSheen)" />
        <path d="${d}" fill="none" stroke="url(#cloudRimGrad)" stroke-width="1.45" />
      `;
    }

    function showCloudBubble(msgObj, durationSec = 4.4) {
      if (!cloudBubble || !cloudText || st.isOpen || st.animatingGenie) return;
      if (st.labelProg >= 0) cancelLabelShowcase();
      const item = typeof msgObj === 'string'
        ? { text: msgObj, mood: 'curious' }
        : (msgObj || CLOUD_MESSAGES[0]);
      cloudText.textContent = item.text;
      cloudBubble.setAttribute('aria-hidden', 'false');
      cloudBubble.tabIndex = 0;

      // Measure unscaled layout size cleanly (unaffected by scale(0.82) hidden transform)
      const mainEl = cloudBubble.querySelector('.notch-cloud-main');
      if (mainEl) {
        void mainEl.offsetWidth;
        renderCloudSvg(mainEl.offsetWidth || 168, mainEl.offsetHeight || 44);
      }
      cloudBubble.style.right = `calc(50% + ${Math.round(wSpring.value * 0.5 + 16)}px)`;

      cloudBubble.classList.add('visible');
      st.cloudVisible = true;
      st.cloudUntil = performance.now() / 1000 + durationSec;

      // Charming eye reaction coordinated with the cloud!
      if (st.baseMood === 'idle' && !st.wasSleeping) {
        triggerReaction(item.mood || 'curious', 1.45, true);
      }
    }

    function hideCloudBubble() {
      if (!cloudBubble || !st.cloudVisible) return;
      cloudBubble.classList.remove('visible');
      cloudBubble.setAttribute('aria-hidden', 'true');
      cloudBubble.tabIndex = -1;
      st.cloudVisible = false;
      st.cloudUntil = 0;
    }

    function startLabelShowcase() {
      if (st.isOpen || st.animatingGenie || st.labelProg >= 0) return;
      hideCloudBubble();
      st.labelProg = 0;
      st.accent = '#0EA5E9';
      st.accentAlt = '#38BDF8';
      glowSpring.setTarget(0.32);
      updateNotchTargetDims();
    }

    function cancelLabelShowcase() {
      if (st.labelProg < 0) return;
      st.labelProg = -1;
      if (!st.isOpen && st.baseMood === 'idle') glowSpring.setTarget(0);
      updateNotchTargetDims();
    }

    // Offscreen glyph-masked canvas so diagonal light sheen shines STRICTLY on text strokes (zero box edge!)
    let _labelOff = null;
    function paintLabelShowcaseOverlay(ctx, curW, curH, u) {
      if (u <= TITLE_IN || u >= TITLE_OUT) return;
      const enter = easeOutCubic(clamp((u - TITLE_IN) / 0.125, 0, 1));
      const leave = easeInOutQuad(clamp((u - 0.72) / (TITLE_OUT - 0.72), 0, 1));
      const alpha = enter * (1 - leave);
      const scaleF = 0.93 + 0.07 * alpha;

      const cx = HOST_W * 0.5;
      const cy = curH * 0.5 + 0.5 + 4 * (1 - enter - leave);

      const offW = 148;
      const offH = 38;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (!_labelOff) _labelOff = document.createElement('canvas');
      if (_labelOff.width !== Math.round(offW * dpr) || _labelOff.height !== Math.round(offH * dpr)) {
        _labelOff.width = Math.round(offW * dpr);
        _labelOff.height = Math.round(offH * dpr);
      }
      const octx = _labelOff.getContext('2d');
      octx.setTransform(dpr, 0, 0, dpr, 0, 0);
      octx.clearRect(0, 0, offW, offH);

      const oCy = offH * 0.5;
      const oSpX = offW - 9;
      const oLabelX = offW - 19;

      // 1. Delicate twinkling 4-point cyan spark right next to "دستیار هوشمند"
      const spPulse = 0.86 + 0.22 * Math.sin(st.animT * 6.0);
      const sr = 4.6 * spPulse;
      const si = 1.3 * spPulse;
      octx.save();
      octx.beginPath();
      octx.moveTo(oSpX, oCy - 0.5 - sr);
      octx.quadraticCurveTo(oSpX + si * 0.5, oCy - 0.5 - si * 0.5, oSpX + sr * 0.85, oCy - 0.5);
      octx.quadraticCurveTo(oSpX + si * 0.5, oCy - 0.5 + si * 0.5, oSpX, oCy - 0.5 + sr);
      octx.quadraticCurveTo(oSpX - si * 0.5, oCy - 0.5 + si * 0.5, oSpX - sr * 0.85, oCy - 0.5);
      octx.quadraticCurveTo(oSpX - si * 0.5, oCy - 0.5 - si * 0.5, oSpX, oCy - 0.5 - sr);
      octx.closePath();
      const spG = octx.createLinearGradient(oSpX, oCy - sr, oSpX, oCy + sr);
      spG.addColorStop(0, '#38BDF8');
      spG.addColorStop(1, '#0284C7');
      octx.fillStyle = spG;
      octx.fill();
      octx.restore();

      // 2. Crisp Vazirmatn Persian typography with NegarKhodro-blue-to-cyan gradient ink
      octx.font = "800 14px 'Vazirmatn', 'IRANSans', 'Segoe UI', Tahoma, sans-serif";
      octx.direction = 'rtl';
      octx.textAlign = 'right';
      octx.textBaseline = 'middle';
      const inkG = octx.createLinearGradient(oLabelX - 104, oCy - 8, oLabelX, oCy + 8);
      inkG.addColorStop(0.0, '#0284C7');
      inkG.addColorStop(0.45, '#1A428A');
      inkG.addColorStop(1.0, '#122954');
      octx.fillStyle = inkG;
      const title = 'دستیار هوشمند';
      const inkCenter = (oLabelX - octx.measureText(title).width + oSpX + 4) / 2;
      octx.fillText(title, oLabelX, oCy + 0.5);

      // 3. Diagonal crystalline sheen masked STRICTLY to the glyphs (zero rectangular box artifact!)
      if (u >= 0.32 && u <= 0.66) {
        const shU = (u - 0.32) / 0.34;
        const bx = (offW + 16) - shU * (offW + 32);
        octx.save();
        octx.globalCompositeOperation = 'source-atop';
        const beam = octx.createLinearGradient(bx - 18, 0, bx + 18, offH);
        beam.addColorStop(0, 'rgba(255, 255, 255, 0)');
        beam.addColorStop(0.5, 'rgba(255, 255, 255, 0.88)');
        beam.addColorStop(1, 'rgba(255, 255, 255, 0)');
        octx.fillStyle = beam;
        octx.fillRect(0, 0, offW, offH);
        octx.restore();
      }

      ctx.save();
      traceNotchPath(ctx, cx, 0, curW, curH, false);
      ctx.clip();
      ctx.globalAlpha = alpha;

      const aura = ctx.createRadialGradient(cx, cy, 2, cx, cy, 60);
      aura.addColorStop(0, 'rgba(14, 165, 233, 0.11)');
      aura.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, 60, 0, Math.PI * 2);
      ctx.fill();

      // Blit glyph-masked title cleanly
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scaleF, scaleF);
      // Avoid subpixel resampling during the still portion of the title.
      const offsetX = Math.round(inkCenter * dpr) / dpr;
      const offsetY = alpha === 1 ? Math.round((cy - oCy) * dpr) / dpr - cy : -oCy;
      ctx.drawImage(_labelOff, -offsetX, offsetY, offW, offH);
      ctx.restore();

      // Delicate expanding specular underline ribbon beneath "دستیار هوشمند" (0.24..0.72)
      if (u >= 0.24 && u <= 0.72) {
        const rU = (u - 0.24) / 0.48;
        const rEnv = Math.sin(rU * Math.PI);
        const ribW = 82 * (0.45 + 0.55 * easeOutCubic(Math.min(1, rU * 1.7)));
        const ribCx = cx;
        const ribY = curH - 4.0;
        const rg = ctx.createLinearGradient(ribCx - ribW * 0.5, ribY, ribCx + ribW * 0.5, ribY);
        rg.addColorStop(0, 'rgba(14, 165, 233, 0)');
        rg.addColorStop(0.5, `rgba(14, 165, 233, ${(0.55 * rEnv).toFixed(3)})`);
        rg.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = rg;
        traceRoundedRect(ctx, ribCx - ribW * 0.5, ribY - 0.9, ribW, 1.8, 0.9);
        ctx.fill();
      }

      ctx.restore();
    }

    function activeMood(now) {
      if (st.overrideMood !== null) {
        if (now < st.overrideUntil) return st.overrideMood;
        if (st.followupMood !== null) {
          st.overrideMood = st.followupMood;
          st.overrideUntil = now + st.followupDur;
          st.followupMood = null;
          st.bounceVel = -20;
          return st.overrideMood;
        }
        st.overrideMood = null;
      }
      return st.baseMood;
    }

    // =======================================================================
    // MACOS GENIE EFFECT OPEN / CLOSE INTO FLOATING 3D ASSISTANT SHEET
    // =======================================================================
    function measureAgentFloatingRect() {
      const tr = tabletScreen.getBoundingClientRect();
      const ar = screenAgent.getBoundingClientRect();
      const cs = window.getComputedStyle(screenAgent);
      const rad = parseFloat(cs.borderTopLeftRadius) || 28;
      return {
        left: Math.max(0, ar.left - tr.left),
        top: Math.max(26, ar.top - tr.top),
        right: Math.min(tr.width, ar.right - tr.left),
        bottom: Math.min(tr.height, ar.bottom - tr.top),
        radius: rad
      };
    }

    function replayTasksReveal() {
      if (!screenAgent || screenAgent.classList.contains('in-session')) return;
      screenAgent.classList.remove('tasks-reveal', 'tasks-pre-reveal');
      void screenAgent.offsetWidth;
      screenAgent.classList.add('tasks-reveal');
    }

    // The dock always opens on the same reset welcome page. Prepare that
    // texture once, before a tap, and pre-upload it to GPU memory so Tap #1
    // has ZERO capture or texture-allocation pause.
    function prepareWelcome() {
      if (!docked || welcome || st.isOpen || st.animatingGenie || reducedMotion.matches) return;
      screenAgent.classList.add('genie-measuring');
      try {
        const rect = measureAgentFloatingRect();
        const snap = captureElementSnapshot(screenAgent);
        welcome = { rect, snap };
      } finally {
        screenAgent.classList.remove('genie-measuring');
      }
    }

    let primeFrame = 0;
    function endPrime() {
      if (!primeFrame) return;
      cancelAnimationFrame(primeFrame);
      primeFrame = 0;
      screenAgent.classList.remove('genie-prime');
      genieCanvas.classList.remove('genie-prime');
      gctx.clearRect(0,0,surfaceWidth,surfaceHeight);
    }

    function moveDock(mode) {
      endPrime();
      const opening = mode === 'open';
      fadeOnly = reducedMotion.matches;
      if (!fadeOnly) {
        if (opening) prepareWelcome();
        st.genieTargetRect = opening ? welcome.rect : measureAgentFloatingRect();
        st.genieSnap = opening ? welcome.snap : captureElementSnapshot(screenAgent);
        genieCanvas.style.opacity = '1';
        genieCanvas.classList.add('visible');
      }
      progress = opening ? 1 : 0;
      st.animatingGenie = true;
      st.genieMode = mode;
      // Anchor clock on the first painted rAF AFTER synchronous click/FLIP commit so Frame 0 NEVER skips!
      st.genieStartMs = null;
      st.genieDurationMs = fadeOnly ? 115 : opening ? 620 : 540;
      st.genieForcedGazeY = 0.72;
      if (opening) {
        st.conicActive = true;
        st.accent = '#0EA5E9';
        st.accentAlt = '#8B5CF6';
        glowSpring.setTarget(0.92);
        hSpring.impulse(75);
        wSpring.impulse(95);
        triggerReaction('starry', 0.60, true, 'happy', 0.55);
      } else {
        st.conicActive = true;
        st.accent = '#1A428A';
        st.accentAlt = '#38BDF8';
        glowSpring.setTarget(0.85);
        triggerReaction('surprised', 0.48, false);
      }

      screenAgent.inert = false;
      screenAgent.classList.add('active', 'is-morphing');
      screenAgent.classList.toggle('is-opening', opening);
      if (opening) {
        screenAgent.style.opacity = '0';
        screenAgent.style.visibility = 'hidden';
      } else {
        // Immediately hand pixel ownership to genieCanvas at p=0 (0ms visual pop!)
        if (!fadeOnly) {
          drawSheet(st.genieSnap, st.genieTargetRect, 0);
          screenAgent.style.opacity = '0';
          screenAgent.style.visibility = 'hidden';
        }
        depthScrim?.classList.remove('visible');
      }
      window.dispatchEvent(new CustomEvent(opening ? 'nelin-agent-will-open' : 'nelin-agent-will-close', {
        detail: { sync: !fadeOnly }
      }));
      updateNotchTargetDims();
    }

    function startGenie(mode) {
      if (docked && st.animatingGenie && mode === 'close' && st.genieMode === 'open') {
        // Reverse from the last displayed position seamlessly, even during the handoff.
        st.genieMode = 'close';
        st.genieDurationMs = fadeOnly ? 115 : 540;
        screenAgent.classList.remove('is-opening');
        window.dispatchEvent(new CustomEvent('nelin-agent-will-close', { detail: { reverse: true } }));
        st.genieLastMs = performance.now();
        st.genieStartMs = st.genieLastMs - progress * st.genieDurationMs;
        return;
      }
      if (st.animatingGenie) return;
      if (mode === 'open' && st.isOpen) return;
      if (mode === 'close' && !st.isOpen) return;

      closeStyleMenu();
      hideCloudBubble();
      cancelLabelShowcase();
      // Ensure living eyes are visible inside the Notch as the Genie pours out.
      // The invisible trigger must not intercept taps or keyboard focus above the sheet.
      notchHost.inert = true;
      clearNotchPress();
      st.suppressNextClick = false;
      st.hovered = false;
      hoverSpring.setTarget(0);
      st.lastActivityTs = performance.now() / 1000;
      if (docked) return moveDock(mode);
      resizeGenieCanvas();

      // Prepare #screenAgent so we can capture its exact crisp floating 3D card state!
      if (mode === 'open') {
        const isWelcome = !screenAgent.classList.contains('in-session');
        screenAgent.classList.remove('tasks-reveal');
        if (isWelcome) screenAgent.classList.add('tasks-pre-reveal');
        screenAgent.classList.add('active', 'genie-measuring');
        // Force synchronous layout so getBoundingClientRect() is 100% accurate
        void screenAgent.offsetHeight;
        st.genieTargetRect = measureAgentFloatingRect();
        st.genieSnap = captureElementSnapshot(screenAgent);
        screenAgent.classList.remove('genie-measuring');
        screenAgent.classList.add('genie-hidden');

        if (depthScrim) depthScrim.classList.add('visible');
        if (screenHome) screenHome.classList.add('depth-receded');

        // Excited Notch choreography on open!
        st.conicActive = true;
        st.accent = '#0EA5E9';
        st.accentAlt = '#8B5CF6';
        glowSpring.setTarget(0.95);
        hSpring.impulse(120);
        wSpring.impulse(140);
        triggerReaction('starry', 0.65, true, 'happy', 0.65);
        st.genieForcedGazeY = 0.72;
      } else {
        // Notify app.js to pause live timers cleanly on minimize
        window.dispatchEvent(new CustomEvent('nelin-agent-will-close'));
        st.genieTargetRect = measureAgentFloatingRect();
        st.genieSnap = captureElementSnapshot(screenAgent);
        screenAgent.classList.add('genie-hidden');
        screenAgent.classList.remove('tasks-reveal', 'tasks-pre-reveal');

        // Smoothly release 3D depth scrim & bring Home dashboard forward!
        if (depthScrim) depthScrim.classList.remove('visible');
        if (screenHome) screenHome.classList.remove('depth-receded');

        // Notch watches the floating card suck right back up into it!
        st.conicActive = true;
        st.accent = '#1A428A';
        st.accentAlt = '#38BDF8';
        glowSpring.setTarget(0.85);
        st.genieForcedGazeY = 0.80;
        triggerReaction('surprised', 0.42, false);
      }

      st.animatingGenie = true;
      st.genieMode = mode;
      st.genieStartMs = null;
      st.genieDurationMs = mode === 'open' ? 600 : 520;
      genieCanvas.style.opacity = '1';
      genieCanvas.classList.add('visible');
      updateNotchTargetDims();
    }

    function renderGenieFrame(nowMs) {
      if (st.genieStartMs === null) {
        st.genieStartMs = st.genieLastMs = nowMs;
      }
      // Preserve intermediate poses after a slow first paint. Normal frames
      // use the actual display interval, including on high-refresh screens.
      if (docked && !fadeOnly) {
        st.genieStartMs += Math.max(0, nowMs - st.genieLastMs - 34);
        st.genieLastMs = nowMs;
        window.dispatchEvent(new CustomEvent('nelin-genie-time',{detail:nowMs-st.genieStartMs}));
      }
      const rawU = clamp((nowMs - st.genieStartMs) / st.genieDurationMs, 0, 1);
      const isOpening = st.genieMode === 'open';
      // Zero is the live panel, one is tucked fully inside the mouth of the notch.
      const p = progress = isOpening ? 1 - rawU : rawU;

      if (docked) {
        // Keep the Notch fully visible while the Genie stream pours out of / vacuums
        // into its lip (p >= 0.34); smoothly yield & lift away as the rounded top blooms rightward.
        const shellAlpha = fadeOnly ? p : easeInOutSine(clamp((p - 0.06) / 0.28, 0, 1));
        notchHost.style.opacity = shellAlpha.toFixed(3);
        notchHost.style.visibility = shellAlpha <= 0.002 ? 'hidden' : 'visible';
        notchHost.style.transform = `translateX(-50%) translateY(${((1 - shellAlpha) * -10).toFixed(1)}px)`;

        // On Open: crossfade into live panel ONLY once the S-curve has settled (< 4px from rect).
        // On Close: genieCanvas immediately owns 100% of pixels so rectangular DOM never ghosts behind curve!
        const live = fadeOnly
          ? 1 - p
          : isOpening
            ? 1 - easeInOutSine(clamp(p / 0.065, 0, 1))
            : 0;
        screenAgent.style.visibility = live > 0.002 ? 'visible' : 'hidden';
        screenAgent.style.opacity = live.toFixed(3);
        genieCanvas.style.opacity = (1 - live).toFixed(3);
      }

      if (rawU >= 1) {
        finishGenie(isOpening, nowMs);
      } else if (!fadeOnly) {
        drawSheet(st.genieSnap, st.genieTargetRect, p);
      }
    }

    function drawSheet(snap, tgt, p) {
      const W = surfaceWidth, H = surfaceHeight;
      // Anchor the Genie throat cleanly INSIDE the Notch's lower flat lip (zero corner overhang!)
      const notchMouthY = Math.max(14, hSpring.value - 15);
      const notchHalfW = clamp(wSpring.value * 0.28, 28, 38);
      const notchLeft = W * 0.5 - notchHalfW;
      const notchRight = W * 0.5 + notchHalfW;

      gctx.setTransform(genieDpr, 0, 0, genieDpr, 0, 0);
      gctx.clearRect(0, 0, W, H);
      if (p >= 0.999) return;

      // TRUE APPLE macOS GENIE TWO-PHASE KINEMATICS:
      // Phase 1 (Pinch, p: 0.00 -> 0.38): Straight vertical walls gracefully morph into
      //   the iconic vertical-tangent cosine S-curve funnel connecting Notch <-> Panel.
      //   Keeping pPinch === 1 for p >= 0.38 keeps the clipped neck locked inside the Notch
      //   until virtualTop clears notchMouthY with full rounded top corners!
      // Phase 2 (Vacuum Slide, p: 0.22 -> 1.00): The panel glides smoothly along those
      //   stationary S-curve rails into/out of the Notch mouth.
      const pPinch = easeInOutSine(clamp(p / 0.38, 0, 1));
      const pSlide = easeInOutSine(clamp((p - 0.22) / 0.78, 0, 1));

      const winH = Math.max(1, tgt.bottom - tgt.top);
      const curBot = lerp(tgt.bottom, notchMouthY, pSlide);
      // Gentle authentic macOS suction compression (~18% near the mouth), keeping text crisp & legible
      const effectiveH = winH * (1 - 0.18 * pSlide);
      const virtualTop = curBot - effectiveH;
      const visTop = Math.max(notchMouthY, virtualTop);
      const visBot = curBot;
      const visH = visBot - visTop;

      if (visH < 1.5) return;

      const spanY = Math.max(40, tgt.bottom - notchMouthY);
      // Affine-sheared parallelogram strips follow the exact S-curve tangent (ZERO sawtooth text tearing!)
      const SLICES = clamp(Math.ceil(visH / 4), 24, 165);

      const vBot = clamp((visBot - notchMouthY) / spanY, 0, 1);
      const botSpread = lerp(1, 0.5 * (1 - Math.cos(Math.PI * vBot)), pPinch);
      const radBot = tgt.radius * lerp(0.32, 1, botSpread);
      const radTop = tgt.radius * lerp(1, 0.42, pPinch);

      for (let i = 0; i <= SLICES; i++) {
        const y = visTop + (i / SLICES) * visH;
        const v = clamp((y - notchMouthY) / spanY, 0, 1);
        // Stationary vertical-tangent cosine S-curve guide rails (s'(0) = s'(1) = 0)
        const sCurve = 0.5 * (1 - Math.cos(Math.PI * v));
        // Route the neck above the first row of dashboard icons. Keep the
        // original expansion profile and vertical tangents at both ends.
        const bend = v / (v + .105 * (1-v));
        const offset = docked ? Math.max(0,tgt.left-notchLeft) *
          (.5 - .5*Math.cos(Math.PI*bend) - sCurve) : 0;
        const railL = lerp(notchLeft, tgt.left, sCurve) + offset;
        const railR = lerp(notchRight, tgt.right, sCurve) + offset;
        let xL = lerp(tgt.left, railL, pPinch);
        let xR = lerp(tgt.right, railR, pPinch);

        // Preserve sleek rounded window corners ONLY on real top/bottom window edges
        const dTop = y - virtualTop;
        const dBot = visBot - y;
        let inset = 0;
        if (dTop >= 0 && dTop < radTop && radTop > 1.5) {
          const dy = radTop - dTop;
          inset = Math.max(inset, radTop - Math.sqrt(Math.max(0, radTop * radTop - dy * dy)));
        }
        if (dBot >= 0 && dBot < radBot && radBot > 1.5) {
          const dy = radBot - dBot;
          inset = Math.max(inset, radBot - Math.sqrt(Math.max(0, radBot * radBot - dy * dy)));
        }
        if (inset > 0) {
          const maxInset = (xR - xL) * 0.42;
          inset = Math.min(inset, maxInset);
          xL += inset;
          xR -= inset;
        }

        leftPts[i] = xL;
        rightPts[i] = xR;
        yPts[i] = y;
      }

      const traceSilhouette = (ox, oy) => {
        gctx.beginPath();
        gctx.moveTo(leftPts[0] + ox, yPts[0] + oy);
        for (let i = 1; i <= SLICES; i++) gctx.lineTo(leftPts[i] + ox, yPts[i] + oy);
        for (let i = SLICES; i >= 0; i--) gctx.lineTo(rightPts[i] + ox, yPts[i] + oy);
        gctx.closePath();
      };

      const fadeEdge = p > 0.90 ? clamp((1 - p) / 0.10, 0, 1) : 1;
      const midWarp = Math.sin(pPinch * Math.PI);

      // 1. Ultra-fast zero-stall layered elevation shadow (replaces expensive shadowBlur:46!)
      if (visH > 10) {
        gctx.save();
        const baseA = lerp(0.11, 0.04, p) * fadeEdge;
        gctx.fillStyle = `rgba(18, 50, 102, ${(baseA * 0.42).toFixed(3)})`;
        traceSilhouette(0, 13);
        gctx.fill();
        gctx.fillStyle = `rgba(18, 50, 102, ${(baseA * 0.65).toFixed(3)})`;
        traceSilhouette(0, 6);
        gctx.fill();
        gctx.fillStyle = `rgba(18, 50, 102, ${(baseA * 0.85).toFixed(3)})`;
        traceSilhouette(0, 2.5);
        gctx.fill();
        gctx.restore();
      }

      // 2. Razor-sharp clipped affine-sheared Genie mesh strips (ZERO staircase, ZERO double-vision!)
      gctx.save();
      gctx.globalAlpha = fadeEdge;
      traceSilhouette(0, 0);
      gctx.clip();

      gctx.imageSmoothingEnabled = true;
      // Bilinear sampling keeps the moving strips sharp without mipmap work
      // for each narrow, differently scaled source rectangle.
      gctx.imageSmoothingQuality = 'low';

      const snapW = snap.width;
      const snapH = snap.height;
      const invEffH = 1 / effectiveH;

      for (let i = 0; i < SLICES; i++) {
        const y0 = yPts[i];
        const y1 = yPts[i + 1];
        const dy = y1 - y0;
        if (dy <= 0.05) continue;

        const u0 = clamp((y0 - virtualTop) * invEffH, 0, 1);
        const u1 = clamp((y1 - virtualTop) * invEffH, 0, 1);
        const padY = i === SLICES-1 ? 0 : 1/genieDpr;
        const sy = u0 * snapH;
        const sh = Math.max(0.5, Math.min(snapH - sy, (u1 - u0) * snapH + (padY * invEffH) * snapH));

        const L0 = leftPts[i], R0 = rightPts[i];
        const L1 = leftPts[i + 1], R1 = rightPts[i + 1];
        const c0 = (L0 + R0) * 0.5;
        const c1 = (L1 + R1) * 0.5;
        const wMax = Math.max(1, Math.max(R0 - L0, R1 - L1) + 1.2);
        const k = (c1 - c0) / dy; // exact local S-curve tangent shear!
        const xStart = c0 - wMax * 0.5;

        // Parallelogram affine transform: tilts text & borders smoothly along the curved rails
        gctx.setTransform(genieDpr, 0, 0, genieDpr, 0, 0);
        gctx.transform(1, 0, k, 1, xStart - k * y0, 0);
        gctx.drawImage(snap, 0, sy, snapW, sh, 0, y0, wMax, dy + padY);
      }
      gctx.setTransform(genieDpr, 0, 0, genieDpr, 0, 0);

      // 3. Subtle 3D curved-glass fold specular highlight along the S-bend inflection
      if (visH > 18 && (midWarp > 0.03 || pSlide > 0.04)) {
        const bendIntensity = Math.max(midWarp, Math.sin(pSlide * Math.PI) * 0.85);
        const foldY = visTop + visH * (0.26 + 0.26 * (1 - pSlide));
        const sheen = gctx.createLinearGradient(0, foldY - 95, 0, foldY + 95);
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
        sheen.addColorStop(0.48, `rgba(255, 255, 255, ${(0.20 * bendIntensity).toFixed(3)})`);
        sheen.addColorStop(1, 'rgba(26, 66, 138, 0)');
        gctx.fillStyle = sheen;
        gctx.fillRect(0, visTop, W, visH);

        // Soft top-mouth depth shadow right where the sheet emerges from behind the Notch lip
        if (virtualTop < notchMouthY + 14) {
          const lip = gctx.createLinearGradient(0, notchMouthY, 0, notchMouthY + 34);
          lip.addColorStop(0, `rgba(24, 62, 128, ${(0.14 * fadeEdge).toFixed(3)})`);
          lip.addColorStop(0.45, `rgba(14, 165, 233, ${(0.06 * fadeEdge).toFixed(3)})`);
          lip.addColorStop(1, 'rgba(255, 255, 255, 0)');
          gctx.fillStyle = lip;
          gctx.fillRect(0, notchMouthY, W, 34);
        }
      }
      gctx.restore();

      // 4. Crisp 1.2px crystal white rim matching #assistantDock's inset white border
      if (visH > 10) {
        gctx.save();
        traceSilhouette(0, 0);
        gctx.strokeStyle = `rgba(255, 255, 255, ${(0.88 * fadeEdge).toFixed(3)})`;
        gctx.lineWidth = 1.25;
        gctx.stroke();
        gctx.restore();
      }
    }

    function finishGenie(isOpening, nowMs) {
      if (docked) window.dispatchEvent(new CustomEvent('nelin-genie-time',{detail:st.genieDurationMs}));
      gctx.clearRect(0, 0, surfaceWidth, surfaceHeight);
      genieCanvas.classList.remove('visible');
      genieCanvas.style.removeProperty('opacity');
      if (docked) {
        screenAgent.classList.remove('is-opening', 'is-morphing');
        screenAgent.style.removeProperty('opacity');
        screenAgent.style.removeProperty('visibility');
        if (isOpening) {
          screenAgent.inert = false;
          notchHost.style.visibility = 'hidden';
          notchHost.style.opacity = '0';
          notchHost.style.transform = 'translateX(-50%) translateY(-10px)';
        } else {
          screenAgent.inert = true;
          notchHost.style.removeProperty('transform');
        }
      }
      st.animatingGenie = false;
      st.genieSnap = null;
      st.genieForcedGazeY = null;

      if (isOpening) {
        st.isOpen = true;
        cancelLabelShowcase();
        screenAgent.classList.remove('genie-hidden');
        screenAgent.classList.add('active');
        notchHit.setAttribute('aria-expanded', 'true');
        notchHit.title = 'بستن دستیار هوشمند (جمع شدن در ناچ) • نگه داشتن / کلیک راست: تغییر مدل چشم';
        if (st.baseMood === 'idle') {
          st.conicActive = false;
          glowSpring.setTarget(0.22);
        }
        // Trigger buttery staggered cascade of the 6 diagnostic group cards!
        if (!docked && !screenAgent.classList.contains('in-session')) {
          requestAnimationFrame(() => {
            screenAgent.classList.remove('tasks-pre-reveal');
            void screenAgent.offsetWidth;
            screenAgent.classList.add('tasks-reveal');
          });
        }
        window.dispatchEvent(new CustomEvent('nelin-agent-opened'));
      } else {
        st.isOpen = false;
        notchHost.inert = false;
        notchHost.style.removeProperty('opacity');
        notchHost.style.removeProperty('visibility');
        notchHost.style.removeProperty('transform');
        screenAgent.classList.remove('active', 'genie-hidden', 'tasks-reveal', 'tasks-pre-reveal');
        if (depthScrim) depthScrim.classList.remove('visible');
        if (screenHome) screenHome.classList.remove('depth-receded');
        notchHit.setAttribute('aria-expanded', 'false');
        notchHit.title = 'لمس یا کشیدن به پایین: باز کردن دستیار هوشمند • نگه داشتن: تغییر مدل چشم';
        st.baseMood = 'idle';
        st.conicActive = false;
        glowSpring.setTarget(0);
        // Satisfied elastic gulp + playful wink right as window finishes collapsing into the Notch!
        wSpring.impulse(-130);
        hSpring.impulse(95);
        triggerReaction('wink', 1.15, true);
        st.lastActivityTs = nowMs / 1000;
        st.nextAmbientTs = performance.now() / 1000 + randRange(7.5, 11.5);
        window.dispatchEvent(new CustomEvent('nelin-agent-closed'));
      }
      updateNotchTargetDims();
    }

    // =======================================================================
    // DISCREET RIGHT-CLICK EYE STYLE PICKER (ALL 5 NELIN NOTCH EYE STYLES!)
    // =======================================================================
    function renderStyleMenu() {
      if (!styleMenu) return;
      styleMenu.innerHTML = VALID_STYLES.map((k) => {
        const m = STYLE_LABELS[k];
        const active = st.eyeStyle === k ? 'active' : '';
        return `<button type="button" class="notch-style-opt ${active}" data-eye-style="${k}">
          <strong>${m.title}</strong>
          <span>${m.sub}</span>
        </button>`;
      }).join('');
      styleMenu.querySelectorAll('[data-eye-style]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          setStyle(btn.getAttribute('data-eye-style'));
          closeStyleMenu();
        });
      });
    }

    function openStyleMenu() {
      if (!styleMenu) return;
      hideCloudBubble();
      cancelLabelShowcase();
      renderStyleMenu();
      styleMenu.hidden = false;
      triggerReaction('curious', 1.1, true);
    }

    function closeStyleMenu() {
      if (styleMenu && !styleMenu.hidden) styleMenu.hidden = true;
    }

    function setStyle(style) {
      if (!VALID_STYLES.includes(style)) return;
      st.eyeStyle = style;
      try { localStorage.setItem(STORAGE_EYE_STYLE_KEY, style); } catch (_) {}
      triggerReaction('happy', 1.1, true);
    }

    // =======================================================================
    // POINTER, CLICK-TO-LOOK, SWOOSH, WIGGLE & KEYBOARD EVENTS
    // =======================================================================
    function getNotchViewportCenter() {
      const r = notchHost.getBoundingClientRect();
      return { x: r.left + HOST_W * 0.5, y: r.top + hSpring.value * 0.5 };
    }

    window.addEventListener('pointermove', (e) => {
      const now = performance.now() / 1000;
      const cx = e.clientX;
      const cy = e.clientY;

      const hr = notchHost.getBoundingClientRect();
      const localX = cx - hr.left;
      const localY = cy - hr.top;
      const curW = wSpring.value;
      const curH = hSpring.value;
      const pad = 16;
      const nearBox =
        localX >= HOST_W * 0.5 - curW * 0.5 - pad &&
        localX <= HOST_W * 0.5 + curW * 0.5 + pad &&
        localY >= -pad &&
        localY <= curH + pad;
      st.cursorLocal = nearBox ? { x: localX, y: localY } : null;

      // Velocity, swoosh & wiggle-tease detection (exact Nelin_Notch/widgets.py!)
      if (!st.prevPointer) st.lastActivityTs = now;
      if (st.prevPointer) {
        const dt = Math.max(0.008, now - st.prevPointer.t);
        const mdx = cx - st.prevPointer.x;
        const mdy = cy - st.prevPointer.y;
        const stepD = Math.hypot(mdx, mdy);
        const vx = mdx / dt;
        const speed = stepD / dt;

        if (stepD >= 2.5) {
          st.lastActivityTs = now;
          // If pointer moved noticeably away from clickFocus, smoothly release lock
          if (st.clickFocus && Math.hypot(cx - st.clickFocus.x, cy - st.clickFocus.y) > 48) {
            st.clickFocus = null;
          }
          if (st.wasSleeping) {
            st.wasSleeping = false;
            triggerReaction('morning_wake', 0.85, true);
            st.blinkPhase = 0;
          }
        }

        const nc = getNotchViewportCenter();
        const dist = Math.hypot(cx - nc.x, cy - nc.y);

        if (st.baseMood === 'idle' && !st.animatingGenie) {
          st.wiggleScore = Math.max(0, st.wiggleScore - dt * 2.1);
          st.petRubScore = Math.max(0, st.petRubScore - dt * 65);
          if (e.pointerType === 'touch' && dist < 130 && stepD < 28 && now >= st.petCooldown) {
            st.petRubScore += stepD;
            if (st.petRubScore > 85) {
              st.petRubScore = 0;
              st.petCooldown = now + 2.6;
              triggerReaction('love', 1.45, true, 'happy', 0.9);
            }
          } else if (dist < 240 && Math.abs(vx) > 460 && vx * st.prevVx < 0) {
            st.wiggleScore += 1.35;
            if (st.wiggleScore >= 4.0 && st.overrideMood !== 'dizzy') {
              st.wiggleScore = 0;
              triggerReaction('dizzy', 1.65, true, 'squint', 1.0);
            }
          } else if (dist < 210 && speed > 1750 && now >= st.swooshCooldown && st.overrideMood === null) {
            st.swooshCooldown = now + 3.0;
            triggerReaction(Math.random() < 0.48 ? 'starry' : 'surprised', 0.85, true);
          }
        }
        st.prevVx = vx;
      }

      // Live finger drag anywhere on screen keeps gaze smoothly locked onto the finger!
      if (e.pointerType === 'touch') {
        st.clickFocus = { x: cx, y: cy, until: now + 1.2 };
      }

      st.prevPointer = { x: cx, y: cy, t: now };
      st.pointerClient = { x: cx, y: cy };
    }, { passive: true });

    // CLICK / TAP ANYWHERE -> Eyes immediately snap-look right where the user touched/clicked!
    window.addEventListener('pointerdown', (e) => {
      const now = performance.now() / 1000;
      st.lastActivityTs = now;

      // Dismiss style menu if tapping/clicking outside it
      if (styleMenu && !styleMenu.hidden && !styleMenu.contains(e.target) && !notchHost.contains(e.target)) {
        closeStyleMenu();
      }

      // Skip click-look reaction if touching the Notch, Cloud Bubble, or dimmed depth scrim
      if (
        notchHost.contains(e.target) ||
        (cloudBubble && cloudBubble.contains(e.target)) ||
        (depthScrim && depthScrim.contains(e.target))
      ) return;

      st.pointerClient = { x: e.clientX, y: e.clientY };
      st.clickFocus = { x: e.clientX, y: e.clientY, until: now + (e.pointerType === 'touch' ? 2.1 : 1.85) };
      st.clickPop = 1.0;

      if (st.wasSleeping) {
        st.wasSleeping = false;
        triggerReaction('surprised', 0.65, true);
        st.blinkPhase = 0;
        return;
      }

      // Lively attentive micro-hop + curious/excited glance on taps
      st.bounceVel = Math.min(st.bounceVel, e.pointerType === 'touch' ? -24 : -20);
      if (now - st.lastClickTs < 0.75) {
        st.rapidClickCount++;
      } else {
        st.rapidClickCount = 1;
      }
      st.lastClickTs = now;

      if (st.baseMood === 'idle' && !st.animatingGenie) {
        if (st.rapidClickCount >= 4) {
          st.rapidClickCount = 0;
          triggerReaction('starry', 1.05, true, 'happy', 0.75);
        } else if (e.target && e.target.closest && e.target.closest('.tool, .nav-item, .link-state, .tasks button, .starter-card, .q-btn')) {
          triggerReaction('curious', 0.9, false);
        }
      }
    }, { passive: true });

    function spawnTouchRipple(clientX, clientY) {
      const hr = notchHost.getBoundingClientRect();
      const lx = clamp(clientX - hr.left, HOST_W * 0.5 - wSpring.value * 0.48, HOST_W * 0.5 + wSpring.value * 0.48);
      const ly = clamp(clientY - hr.top, 4, hSpring.value - 4);
      st.touchRipples.push({ x: lx, y: ly, t: 0, dur: 0.48 });
    }

    function clearNotchPress() {
      if (st.touchPress && st.touchPress.longTimer) {
        clearTimeout(st.touchPress.longTimer);
      }
      st.touchPress = null;
    }

    // Hover ONLY for mouse/pen (prevents touch taps from getting stuck in hover!)
    notchHit.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch' || notchHost.inert) return;
      st.hovered = true;
      hoverSpring.setTarget(1);
      // The title can expand under a stationary cursor. Only real input wakes the eyes.
      if (!st.wasSleeping) hideCloudBubble();
      updateNotchTargetDims();
    });

    notchHit.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      st.hovered = false;
      st.cursorLocal = null;
      hoverSpring.setTarget(0);
      updateNotchTargetDims();
    });

    // Tactile Touch & Press Gesture Engine on Notch (Squish + Ripple + Swipe Down/Up + Long-Press!)
    notchHit.addEventListener('pointerdown', (e) => {
      if (e.button === 2) return;
      e.stopPropagation();
      st.lastActivityTs = performance.now() / 1000;
      if (st.wasSleeping) st.wasSleeping = false;

      // Immediate juicy Liquid Glass tactile squish + ripple right under finger!
      wSpring.impulse(125);
      hSpring.impulse(68);
      spawnTouchRipple(e.clientX, e.clientY);
      const hr = notchHost.getBoundingClientRect();
      st.cursorLocal = { x: e.clientX - hr.left, y: e.clientY - hr.top };
      if (!st.animatingGenie) {
        triggerReaction('starry', 0.55, true);
      }

      clearNotchPress();
      const press = {
        id: e.pointerId,
        type: e.pointerType,
        startX: e.clientX,
        startY: e.clientY,
        swiped: false,
        longPressed: false,
        longTimer: null
      };

      // Long-press (520ms) opens the 5-style eye picker cleanly on touchscreens!
      press.longTimer = setTimeout(() => {
        if (!st.touchPress || st.touchPress.swiped) return;
        st.touchPress.longPressed = true;
        st.suppressNextClick = true;
        spawnTouchRipple(press.startX, press.startY);
        wSpring.impulse(90);
        if (styleMenu && !styleMenu.hidden) closeStyleMenu();
        else openStyleMenu();
      }, 520);

      st.touchPress = press;
      try { notchHit.setPointerCapture(e.pointerId); } catch (_) {}
    });

    notchHit.addEventListener('pointermove', (e) => {
      if (!st.touchPress || e.pointerId !== st.touchPress.id) return;
      const dx = e.clientX - st.touchPress.startX;
      const dy = e.clientY - st.touchPress.startY;
      const hr = notchHost.getBoundingClientRect();
      st.cursorLocal = { x: e.clientX - hr.left, y: e.clientY - hr.top };

      if (Math.hypot(dx, dy) > 10 && st.touchPress.longTimer) {
        clearTimeout(st.touchPress.longTimer);
        st.touchPress.longTimer = null;
      }

      if (!st.touchPress.swiped && !st.touchPress.longPressed && !st.animatingGenie) {
        // Swipe down on Notch -> pull Smart Assistant sheet open!
        if (!st.isOpen && dy > 24 && Math.abs(dy) > Math.abs(dx) * 0.9) {
          st.touchPress.swiped = true;
          st.suppressNextClick = true;
          startGenie('open');
        } else if (st.isOpen && dy < -20 && Math.abs(dy) > Math.abs(dx) * 0.9) {
          // Swipe up on Notch -> tuck Smart Assistant sheet back into Notch!
          st.touchPress.swiped = true;
          st.suppressNextClick = true;
          startGenie('close');
        }
      }
    });

    const onNotchPointerEnd = (e) => {
      if (!st.touchPress || e.pointerId !== st.touchPress.id) return;
      const wasTouch = st.touchPress.type === 'touch';
      const handled = st.touchPress.swiped || st.touchPress.longPressed;
      clearNotchPress();
      try { notchHit.releasePointerCapture(e.pointerId); } catch (_) {}
      if (wasTouch) {
        st.hovered = false;
        st.cursorLocal = null;
        hoverSpring.setTarget(0);
        updateNotchTargetDims();
      }
      if (handled) {
        setTimeout(() => { st.suppressNextClick = false; }, 120);
      }
    };
    notchHit.addEventListener('pointerup', onNotchPointerEnd);
    notchHit.addEventListener('pointercancel', onNotchPointerEnd);

    if (cloudBubble) {
      cloudBubble.addEventListener('click', (e) => {
        e.stopPropagation();
        hideCloudBubble();
        if (!st.isOpen) startGenie('open');
      });
    }

    if (depthScrim && !screenAgent.classList.contains('with-explorer')) {
      depthScrim.addEventListener('click', (e) => {
        e.stopPropagation();
        if (st.isOpen && !st.animatingGenie) startGenie('close');
      });
    }

    notchHit.addEventListener('click', (e) => {
      e.stopPropagation();
      if (st.suppressNextClick) {
        st.suppressNextClick = false;
        return;
      }
      if (st.isOpen) startGenie('close');
      else startGenie('open');
    });

    notchHit.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (styleMenu && !styleMenu.hidden) closeStyleMenu();
      else openStyleMenu();
    });

    notchHit.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (st.isOpen) startGenie('close');
        else startGenie('open');
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (styleMenu && !styleMenu.hidden) {
          closeStyleMenu();
        } else if ((st.isOpen && !st.animatingGenie) || (docked && st.animatingGenie && st.genieMode === 'open')) {
          startGenie('close');
        }
      }
    });

    window.addEventListener('resize', () => {
      endPrime();
      if (st.animatingGenie) finishGenie(st.genieMode === 'open',performance.now());
      welcome = null;
      resizeNotchCanvas();
      resizeGenieCanvas();
      requestAnimationFrame(prepareWelcome);
    });

    // Ambient hints never count as user input. During sleep keep just the title
    // and the help cloud, with enough time between them to see the sleeping face.
    function updateHomeHints(now, dt, sleeping) {
      if (sleeping && !st.wasSleeping) {
        st.sleepHint = st.labelProg >= 0 ? 'help' : 'title';
        if (!st.cloudVisible && st.labelProg < 0) st.nextAmbientTs = now + 3.4;
      }
      st.wasSleeping = sleeping;
      if (st.cloudVisible && now >= st.cloudUntil) hideCloudBubble();
      if (st.labelProg >= 0) {
        const previous = st.labelProg;
        st.labelProg += dt / st.labelDuration;
        if (previous < EYES_IN && st.labelProg >= EYES_IN) {
          updateNotchTargetDims();
          if (st.baseMood === 'idle') glowSpring.setTarget(0);
        }
        if (st.labelProg >= 1) {
          cancelLabelShowcase();
          st.nextAmbientTs = now + randRange(5.0, 7.2);
        }
        return;
      }
      if (st.cloudVisible || st.touchPress || (!sleeping && st.hovered) ||
          st.baseMood !== 'idle' || (styleMenu && !styleMenu.hidden) || now < st.nextAmbientTs) return;

      if (sleeping) {
        if (st.sleepHint === 'title') {
          st.sleepHint = 'help';
          startLabelShowcase();
        } else {
          st.sleepHint = 'title';
          showCloudBubble(CLOUD_MESSAGES[1], 4.3);
          st.nextAmbientTs = now + 4.3 + randRange(5.5, 8.0);
        }
        return;
      }
      const step = st.ambientStep++ % 3;
      if (step === 0) {
        startLabelShowcase();
      } else {
        const duration = step === 1 ? 4.5 : 4.3;
        showCloudBubble(CLOUD_MESSAGES[step-1], duration);
        st.nextAmbientTs = now + duration + randRange(5.0, 7.2);
      }
    }

    // =======================================================================
    // 60 FPS UNIFIED ANIMATION LOOP (NOTCH SPRINGS + EYES + LIQUID GLASS + GENIE)
    // =======================================================================
    function tick(nowMs) {
      if (docked && st.isOpen && !st.animatingGenie) {
        st.lastFrameTs = nowMs / 1000;
        requestAnimationFrame(tick);
        return;
      }
      const now = nowMs / 1000;
      const dt = clamp(now - st.lastFrameTs, 0.004, 0.045);
      st.lastFrameTs = now;
      st.animT += dt;

      // Step springs
      const curW = wSpring.step(dt);
      const curH = hSpring.step(dt);
      const hoverAmt = hoverSpring.step(dt);
      const glowStrength = glowSpring.step(dt);
      if (st.conicActive || glowStrength > 0.1) {
        st.glowAngle = (st.glowAngle + dt * 2.45) % (Math.PI * 2);
      }
      if (st.clickPop > 0.001) {
        st.clickPop = Math.max(0, st.clickPop - dt * 4.4);
      }

      // Sync exact border-radius pill for hardware-accelerated GPU backdrop-filter (zero concave-clip bbox bleed!)
      if (notchBackdrop) {
        const rad = computeNotchBottomRadius(curW, curH);
        notchBackdrop.style.width = `${curW.toFixed(1)}px`;
        notchBackdrop.style.height = `${curH.toFixed(1)}px`;
        notchBackdrop.style.borderRadius = `0 0 ${rad.toFixed(1)}px ${rad.toFixed(1)}px`;
      }
      notchHit.style.width = `${Math.round(curW + 22)}px`;
      notchHit.style.height = `${Math.round(curH + 6)}px`;
      if (cloudBubble && st.cloudVisible) {
        cloudBubble.style.right = `calc(50% + ${Math.round(curW * 0.5 + 16)}px)`;
      }

      // Pause the hidden face. Keep the existing spring state ready for the return.
      if (st.isOpen && !st.animatingGenie) {
        requestAnimationFrame(tick);
        return;
      }

      let mood = activeMood(now);
      const idleSecs = now - st.lastActivityTs;
      const isSleepingNow = !st.animatingGenie && mood === 'idle' && idleSecs >= SLEEP_AFTER;
      if (!st.animatingGenie) {
        updateHomeHints(now, dt, isSleepingNow);
        mood = activeMood(now);
      }
      let tx = 0;
      let ty = 0;
      let proximityCurious = false;

      if (st.genieForcedGazeY !== null) {
        tx = 0;
        ty = st.genieForcedGazeY;
      } else if (mood === 'working') {
        tx = 0.62 * Math.sin(st.animT * 2.15) + 0.14 * Math.sin(st.animT * 4.30);
        ty = -0.10 + 0.14 * Math.cos(st.animT * 2.15);
      } else if (mood === 'alert_scan') {
        tx = 0.60 * Math.sin(st.animT * 4.6);
        ty = 0.10 * Math.sin(st.animT * 2.3);
      } else if (mood === 'focused') {
        tx = Math.sin(st.animT * 3.6) * 0.68;
        ty = 0.14 * Math.cos(st.animT * 2.1);
      } else if (mood === 'stream') {
        // Calmly watching live charts on the left side of the tablet
        tx = -0.34 + 0.24 * Math.sin(st.animT * 1.45);
        ty = 0.36 + 0.08 * Math.cos(st.animT * 2.0);
      } else {
        const nc = getNotchViewportCenter();

        // 1) Explicit Click-to-Look takes top priority for ~1.85s!
        if (st.clickFocus && now < st.clickFocus.until) {
          const dx = st.clickFocus.x - nc.x;
          const dy = st.clickFocus.y - nc.y;
          tx = Math.tanh(dx / 220);
          ty = Math.tanh(dy / 175);
        } else if (isSleepingNow) {
          ty = 0.25;
        } else if (st.labelProg >= 0) {
          ty = 0;
        } else if (st.cloudVisible) {
          // Glance gently leftward toward the floating thought cloud!
          tx = -0.58;
          ty = 0.08;
        } else {
          st.clickFocus = null;
          if (st.baseMood === 'idle' && st.overrideMood === null && !st.animatingGenie) {
            if (st.hovered && idleSecs < 4.5) {
              proximityCurious = true;
            } else if (now >= st.nextAutoMimicTs) {
              const [mName, mDur] = pickAutoMimic();
              triggerReaction(mName, mDur, mName === 'wink' || mName === 'starry' || mName === 'love');
              st.nextAutoMimicTs = now + randRange(5.0, 9.0);
              mood = activeMood(now);
            }
          }

          if (idleSecs > 3.6 && st.baseMood === 'idle') {
            if (now >= st.nextSaccadeTs) {
              st.saccadeX = randRange(-0.78, 0.78);
              st.saccadeY = randRange(-0.22, 0.46);
              st.nextSaccadeTs = now + randRange(1.7, 3.6);
            }
            tx = st.saccadeX;
            ty = st.saccadeY;
          } else if (st.pointerClient) {
            const dx = st.pointerClient.x - nc.x;
            const dy = st.pointerClient.y - nc.y;
            tx = Math.tanh(dx / 290);
            ty = Math.tanh(dy / 220);
          }
        }
      }

      if (mood === 'idle') {
        if (isSleepingNow) mood = 'sleepy';
        else if (proximityCurious) mood = 'curious';
      }

      // Smooth damped gaze (snappier when click-focusing!)
      const gazeSpeed = st.clickFocus ? 18.0 : (mood === 'working' ? 8.5 : 12.5);
      const alphaG = Math.min(1, dt * gazeSpeed);
      st.gx += (tx - st.gx) * alphaG;
      st.gy += (ty - st.gy) * alphaG;

      // Elastic bounce physics
      if (mood === 'working') {
        st.bounceVel = 0;
        st.bounceY = -0.65 * Math.sin(st.animT * 3.2) - 1.0;
      } else {
        st.bounceVel += (-195 * st.bounceY - 16.5 * st.bounceVel) * dt;
        st.bounceY += st.bounceVel * dt;
        if (Math.abs(st.bounceY) < 0.02 && Math.abs(st.bounceVel) < 0.1) {
          st.bounceY = 0;
          st.bounceVel = 0;
        }
      }

      // Interpolate facial rig channels smoothly
      const tgt = MIMIC_TARGETS[mood] || MIMIC_TARGETS.idle;
      const breath = (mood === 'sleepy' || mood === 'dizzy') ? 0 : 0.028 * Math.sin(st.animT * 2.4);
      const clickPopScale = st.clickPop * 0.12;
      const alphaM = Math.min(1, dt * (mood === 'sleepy' ? 5.5 : 13.5));

      st.scaleL += (tgt[0] + breath + clickPopScale - st.scaleL) * alphaM;
      st.scaleR += (tgt[1] + breath + clickPopScale - st.scaleR) * alphaM;
      st.ulidL += (tgt[2] - st.ulidL) * alphaM;
      st.ulidR += (tgt[3] - st.ulidR) * alphaM;
      st.browL += (tgt[4] - st.browL) * alphaM;
      st.browR += (tgt[5] - st.browR) * alphaM;
      st.smileLift += (tgt[6] - st.smileLift) * alphaM;
      st.blush += (tgt[7] - st.blush) * alphaM;

      // Natural single/double blink scheduling
      if (mood === 'sleepy' || mood === 'dizzy' || mood === 'wink' || mood === 'squint') {
        st.blinkPhase = -1;
        st.blinkL = 1;
        st.blinkR = 1;
      } else if (st.blinkPhase >= 0) {
        st.blinkPhase += dt / 0.145;
        if (st.blinkPhase >= 1) {
          if (st.doubleBlink) {
            st.doubleBlink = false;
            st.blinkPhase = 0;
            st.blinkL = 1;
            st.blinkR = 1;
          } else {
            st.blinkPhase = -1;
            st.blinkL = 1;
            st.blinkR = 1;
            st.nextBlinkTs = now + randRange(2.6, 5.2);
          }
        } else {
          const op = 1 - 0.92 * Math.sin(st.blinkPhase * Math.PI);
          st.blinkL = op;
          st.blinkR = op;
        }
      } else if (now >= st.nextBlinkTs) {
        st.blinkPhase = 0;
        st.doubleBlink = mood !== 'working' && Math.random() < 0.24;
      }

      st.renderedMood = mood;

      // Paint Notch Liquid Glass Shell + Tactile Touch Ripples + Living Eyes
      nctx.clearRect(0, 0, HOST_W, HOST_H);
      paintLiquidGlassShell(nctx, {
        cx: HOST_W * 0.5,
        topY: 0,
        w: curW,
        h: curH,
        cursorLocal: st.cursorLocal,
        glowStrength,
        glowAngle: st.glowAngle,
        conicActive: st.conicActive,
        accent: st.accent,
        accentAlt: st.accentAlt,
        hoverAmt
      });

      // Expanding tactile Liquid Glass touch ripple rings inside the clipped Notch
      if (st.touchRipples.length) {
        nctx.save();
        traceNotchPath(nctx, HOST_W * 0.5, 0, curW, curH, false);
        nctx.clip();
        for (let ri = st.touchRipples.length - 1; ri >= 0; ri--) {
          const rp = st.touchRipples[ri];
          rp.t += dt;
          const u = rp.t / rp.dur;
          if (u >= 1) {
            st.touchRipples.splice(ri, 1);
            continue;
          }
          const e = easeOutCubic(u);
          const rad = 6 + e * Math.max(curW * 0.55, 58);
          const alpha = (1 - u) * 0.52;
          const rg = nctx.createRadialGradient(rp.x, rp.y, rad * 0.55, rp.x, rp.y, rad);
          rg.addColorStop(0, 'rgba(56, 189, 248, 0)');
          rg.addColorStop(0.75, `rgba(14, 165, 233, ${(alpha * 0.55).toFixed(3)})`);
          rg.addColorStop(1, `rgba(255, 255, 255, ${(alpha * 0.85).toFixed(3)})`);
          nctx.fillStyle = rg;
          nctx.beginPath();
          nctx.arc(rp.x, rp.y, rad, 0, Math.PI * 2);
          nctx.fill();
        }
        nctx.restore();
      }

      // Fade and gently tuck the entire expression away, including sleeping
      // bubbles, brows and blush. Never paint eyes behind the title.
      const u = st.labelProg;
      const eyeOpacity = u < 0 ? 1 : u < EYES_OUT
        ? 1 - easeInOutQuad(u / EYES_OUT)
        : easeOutCubic(clamp((u - EYES_IN) / (1 - EYES_IN), 0, 1));
      if (eyeOpacity > 0) {
        const eyeCenterX = HOST_W * 0.5;
        const eyeBoxW = Math.min(76, curW - 22);
        const eyeBoxH = Math.min(30, curH - 6);
        nctx.save();
        nctx.globalAlpha = eyeOpacity;
        nctx.translate(eyeCenterX, curH * 0.5);
        nctx.scale(0.9 + 0.1 * eyeOpacity, 0.48 + 0.52 * eyeOpacity);
        nctx.translate(-eyeCenterX, -curH * 0.5);
        paintEyesPair(nctx, {
          x: eyeCenterX - eyeBoxW * 0.5,
          y: (curH - eyeBoxH) * 0.5 + 0.5,
          w: eyeBoxW,
          h: eyeBoxH
        }, {
          eyeStyle: st.eyeStyle,
          gx: st.gx,
          gy: st.gy,
          blinkL: st.blinkL,
          blinkR: st.blinkR,
          scaleL: st.scaleL,
          scaleR: st.scaleR,
          upperLidL: st.ulidL,
          upperLidR: st.ulidR,
          browL: st.browL,
          browR: st.browR,
          smileLift: st.smileLift,
          blush: st.blush,
          bounceY: st.bounceY,
          animT: st.animT,
          mood: st.renderedMood,
          light: true
        });
        nctx.restore();
      }

      // Paint "دستیار هوشمند" inside expanded Liquid Glass Notch during showcase
      if (st.labelProg >= 0) {
        paintLabelShowcaseOverlay(nctx, curW, curH, st.labelProg);
      }

      // Render Genie Transition frame if active
      if (st.animatingGenie) {
        renderGenieFrame(nowMs);
      }

      requestAnimationFrame(tick);
    }

    // Boot
    resizeNotchCanvas();
    resizeGenieCanvas();
    if (docked) screenAgent.inert = true;
    notchHit.setAttribute('aria-expanded', 'false');
    // Subtle welcoming wake-up blink on load & paint Frame 0 synchronously so Notch never flashes blank!
    triggerReaction('happy', 1.1, true);
    tick(performance.now());

    // Prepare the actual clipped mesh and the live panel for two paints.
    // The trigger stays available and a tap can take over on either frame.
    if (docked) {
      const artwork = Array.from(screenHome.querySelectorAll('img'), img => img.decode?.().catch(() => {}));
      Promise.all([document.fonts.ready,...artwork]).then(() => {
        welcome = null;
        prepareWelcome();
        if (!welcome) return;
        screenAgent.classList.add('genie-prime');
        genieCanvas.classList.add('genie-prime');
        drawSheet(welcome.snap,welcome.rect,.42);
        primeFrame = requestAnimationFrame(() => {
          drawSheet(welcome.snap,welcome.rect,.28);
          primeFrame = requestAnimationFrame(endPrime);
        });
      });
    }
    // Public API for app.js
    window.NelinDiagNotch = {
      openAssistant: () => startGenie('open'),
      closeAssistant: () => startGenie('close'),
      toggleAssistant: () => startGenie(st.isOpen || st.animatingGenie ? 'close' : 'open'),
      isOpen: () => st.isOpen,
      setAssistantMood,
      triggerReaction,
      setStyle,
      showLabelShowcase: () => startLabelShowcase(),
      showCloud: (msg, dur = 4.4) => showCloudBubble(msg, dur),
      hideCloud: () => hideCloudBubble(),
      replayTasksReveal
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNelinDiagNotch);
  } else {
    initNelinDiagNotch();
  }
})();
