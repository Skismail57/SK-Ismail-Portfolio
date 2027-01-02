'use client';

/**
 * Preloader — port of public/preloader.js (the loader animation itself).
 *
 * The whole vanilla implementation is preserved 1:1: the sphere of dots, the
 * progress timeline, the stage labels + scramble, the bar sparks, the
 * `logo-burst` exit and the `preloader:done` hand-over. The only change is the
 * wrapper — it now runs from a null-rendering client component (mounted in
 * app/page.tsx) instead of an `afterInteractive` <Script>. The pre-paint
 * `pl-lock` guard stays inline in app/layout.tsx, so nothing is visible until
 * the loader hands over, exactly as before.
 *
 * `assets`/timing are unchanged: PRELOADER_TAG, PRELOADER_LOGO and
 * PRELOADER_CONFIG below are the originals. Renders nothing of its own.
 */

import { useEffect } from 'react';

const PRELOADER_TAG = 'S K ISMAIL · PORTFOLIO'; // small text under the bar (shows after 60%)
const PRELOADER_LOGO = 'S K Ismail'; // text the dots form at the end
const PRELOADER_CONFIG: PreloaderConfig = {
  exit: 'logo-burst', // 'logo-burst' | 'explode' | 'logo' | 'curtain' | 'fade'
  duration: 2.6, // seconds (original recording was 7.6)
  glow: true,
  lines: true,
  cursor: true,
  flash: true,
  sparks: true,
  tag: true,
  mouse: false,
  ripple: false,
  ring: false,
  scramble: false,
  skip: false,
};

type PreloaderConfig = {
  exit: 'logo-burst' | 'explode' | 'logo' | 'curtain' | 'fade';
  duration: number;
  glow: boolean;
  lines: boolean;
  cursor: boolean;
  flash: boolean;
  sparks: boolean;
  tag: boolean;
  mouse: boolean;
  ripple: boolean;
  ring: boolean;
  scramble: boolean;
  skip: boolean;
};

type Particle = {
  x: number;
  y: number;
  z: number;
  r: number;
  size: number;
  ph: number;
  fq: number;
  dust: number;
  reveal: number;
};

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number };

type ProjectedPoint = {
  sx: number;
  sy: number;
  z: number;
  sc: number;
  size: number;
  boost: number;
  a?: number;
  col?: string;
};

function createPreloader(o: PreloaderConfig): { destroy: () => void } {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = document.createElement('div');
  el.id = 'preloader';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-label', 'Loading');
  if (o.cursor) el.classList.add('cursor-on');
  if (o.exit === 'curtain') el.classList.add('no-bg');
  el.innerHTML =
    (o.exit === 'curtain' ? '<div class="pl-half t"></div><div class="pl-half b"></div>' : '') +
    '<div class="pl-stack">' +
    '<canvas class="pl-main pl-part" width="400" height="400"></canvas>' +
    '<div class="pl-label pl-part"><span class="txt"></span></div>' +
    '<div class="pl-track pl-part"><div class="pl-fill"></div></div>' +
    '<canvas class="pl-sparks pl-part"></canvas>' +
    '<div class="pl-pct pl-part">0%</div>' +
    '<div class="pl-tag pl-part"></div>' +
    '</div>' +
    (o.skip ? '<button class="pl-skip pl-part">SKIP ›</button>' : '');
  document.body.prepend(el);
  document.documentElement.classList.add('pl-lock');
  document.documentElement.style.overflow = 'hidden';
  document.body.classList.remove('site-in');

  const $ = (s: string) => el.querySelector(s);
  const cv = $('.pl-main') as HTMLCanvasElement;
  const ctx = cv.getContext('2d') as CanvasRenderingContext2D;
  const label = $('.pl-label .txt') as HTMLElement;
  const fill = $('.pl-fill') as HTMLElement;
  const pct = $('.pl-pct') as HTMLElement;
  const tag = $('.pl-tag') as HTMLElement;
  const spk = $('.pl-sparks') as HTMLCanvasElement;
  const sctx = spk.getContext('2d') as CanvasRenderingContext2D;
  tag.textContent = PRELOADER_TAG;
  let alive = true;
  let k = 1;

  function fit() {
    k = Math.min(1, innerWidth / 620, innerHeight / 780);
    el.style.setProperty('--pl-k', String(k));
  }
  fit();
  addEventListener('resize', fit);

  /* ---- progress timeline (seconds in the original 7.6s run → %) ---- */
  const KEYS: [number, number][] = [
    [0, 0], [0.15, 8], [0.45, 14.5], [0.65, 15.7], [0.75, 21], [1.05, 26.8], [1.35, 28.2], [1.45, 31],
    [1.55, 35], [1.85, 40], [2.05, 41.2], [2.35, 51.4], [2.65, 55], [2.85, 55.5], [3.05, 60.8], [3.45, 66],
    [3.75, 68.7], [4.05, 77.8], [4.35, 79.7], [4.55, 79.9], [4.75, 85.5], [5.05, 89], [5.55, 89.7],
    [5.85, 94.8], [6.35, 95.1], [6.55, 95.8], [6.75, 98.4], [7.05, 99.8], [7.45, 99.8], [7.6, 100],
  ];
  const timeline = (t: number) => {
    if (t <= 0) return 0;
    for (let i = 1; i < KEYS.length; i++) {
      if (t <= KEYS[i][0]) {
        const [a, p] = KEYS[i - 1];
        const [b, q] = KEYS[i];
        return p + ((q - p) * (t - a)) / (b - a);
      }
    }
    return 100;
  };
  const STAGES: [number, string][] = [
    [0, 'Initializing'], [20, 'Loading Assets'], [30, 'Compiling'], [40, 'Rendering'], [55, 'Syncing'],
    [70, 'Optimizing'], [80, 'Finalizing'], [91, 'Almost Done'], [98, 'Complete'],
  ];
  const stageFor = (p: number) => {
    let s = STAGES[0][1];
    for (const [t, n] of STAGES) if (p >= t) s = n;
    return s;
  };
  const timeScale = 7.6 / o.duration;

  /* ---- text scramble ---- */
  const GLYPHS = '01#%$&*<>/\\|=+';
  let scr: { text: string; start: number; dur: number } | null = null;
  function setLabel(text: string, animate: boolean) {
    if (!animate) {
      label.textContent = text;
      return;
    }
    const start = performance.now();
    const dur = 420;
    scr = { text, start, dur };
  }
  function tickScramble(now: number) {
    if (!scr) return;
    const f = (now - scr.start) / scr.dur;
    if (f >= 1) {
      label.textContent = scr.text;
      scr = null;
      return;
    }
    const n = scr.text.length;
    const fixed = Math.floor(f * n);
    let s = '';
    for (let i = 0; i < n; i++) {
      const ch = scr.text[i];
      s += i < fixed || ch === ' ' ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    label.textContent = s;
  }

  /* ---- sphere ---- */
  const MOBILE = Math.min(innerWidth, innerHeight) < 700 || (navigator.hardwareConcurrency || 8) <= 4;
  const R = 137;
  const N = MOBILE ? 1500 : 2800;
  const CAM = 620;
  const DPR = Math.min(devicePixelRatio || 1, MOBILE ? 1.5 : 2);
  cv.width = cv.height = 400 * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  spk.width = 594 * DPR;
  spk.height = 120 * DPR;
  sctx.setTransform(DPR, 0, 0, DPR, 0, 0);

  const pts: Particle[] = [];
  for (let i = 0; i < N; i++) {
    const u = Math.random() * 2 - 1;
    const a = Math.random() * 6.2832;
    const s = Math.sqrt(1 - u * u);
    pts.push({
      x: s * Math.cos(a), y: u, z: s * Math.sin(a),
      r: 1 - Math.random() * 0.09, size: 0.55 + Math.random() * 0.75,
      ph: Math.random() * 6.283, fq: 0.6 + Math.random() * 1.4,
      dust: Math.random() < 0.42 ? Math.random() : -1, reveal: Math.random(),
    });
  }
  const INT: [number, number][] = [[0, 0], [0.11, 0.1], [0.29, 0.45], [0.6, 0.87], [1, 1]];
  const intensity = (p: number) => {
    for (let i = 1; i < INT.length; i++) {
      if (p <= INT[i][0]) {
        const [a, b] = INT[i - 1];
        const [c, d] = INT[i];
        return b + ((d - b) * (p - a)) / (c - a);
      }
    }
    return 1;
  };

  /* orbit ring points */
  const RING: number[] = [];
  for (let i = 0; i < 220; i++) RING.push((i / 220) * 6.2832);

  /* mouse / touch */
  let mx = 0, my = 0, tmx = 0, tmy = 0, px = -999, py = -999;
  function onMove(e: PointerEvent) {
    tmx = (e.clientX / innerWidth) * 2 - 1;
    tmy = (e.clientY / innerHeight) * 2 - 1;
    const r = cv.getBoundingClientRect();
    const s = r.width / 400;
    px = (e.clientX - r.left) / s;
    py = (e.clientY - r.top) / s;
  }
  const onLeave = () => {
    tmx = tmy = 0;
    px = py = -999;
  };
  if (o.mouse) {
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
  }

  let rippleAt = -10;
  let lastOut: ProjectedPoint[] = [];

  function drawSphere(time: number, prog: number) {
    ctx.clearRect(0, 0, 400, 400);
    const I = intensity(prog);
    mx += (tmx - mx) * 0.06;
    my += (tmy - my) * 0.06;

    if (o.glow) {
      const g = ctx.createRadialGradient(200, 200, R * 0.2, 200, 200, R * 1.45);
      g.addColorStop(0, `rgba(30,70,255,${(0.16 * I).toFixed(3)})`);
      g.addColorStop(0.6, `rgba(20,50,230,${(0.07 * I).toFixed(3)})`);
      g.addColorStop(1, 'rgba(10,30,200,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 400, 400);
    }

    const rot = reduce ? 0 : -time * 0.39 + (o.mouse ? mx * 0.6 : 0);
    const tilt = o.mouse ? my * 0.45 : 0;
    const cr = Math.cos(rot), sr = Math.sin(rot), ct = Math.cos(tilt), st = Math.sin(tilt);
    const wave = o.ripple ? (time - rippleAt) / 0.9 : 9;
    const wpos = -1 + 2 * wave;
    const out: ProjectedPoint[] = [];
    for (const p of pts) {
      if (p.reveal > 0.25 + 0.75 * Math.min(1, I * 1.3)) continue;
      let rad = R * p.r;
      let boost = 0;
      if (p.dust >= 0) rad += R * 0.6 * Math.pow(p.dust, 2.2) * Math.pow(prog, 1.8) * (0.7 + 0.3 * Math.sin(time * 0.8 + p.ph));
      if (wave >= 0 && wave <= 1.3) {
        const d = (p.y - wpos) / 0.22;
        boost = Math.exp(-d * d);
        rad += R * 0.07 * boost;
      }
      const j = reduce ? 0 : 1.1 * Math.sin(time * p.fq + p.ph);
      const x0 = p.x * rad + j, y0 = p.y * rad + j * 0.7, z0 = p.z * rad;
      const x1 = x0 * cr + z0 * sr, z1 = -x0 * sr + z0 * cr;
      const y = y0 * ct - z1 * st, z = y0 * st + z1 * ct;
      const sc = CAM / (CAM - z);
      let sx = 200 + x1 * sc;
      let sy = 200 + y * sc;
      if (o.mouse) {
        const dx = sx - px, dy = sy - py, d2 = dx * dx + dy * dy;
        if (d2 < 5600) {
          const d = Math.sqrt(d2) || 1;
          const f = (75 - d) * 0.55;
          sx += (dx / d) * f;
          sy += (dy / d) * f;
        }
      }
      out.push({ sx, sy, z, sc, size: p.size, boost });
    }
    out.sort((a, b) => a.z - b.z);

    /* orbit ring behind-then-front is approximated by drawing it with depth alpha */
    if (o.ring) {
      const ra = time * 0.55, rtilt = 1.15, cs = Math.cos(rtilt), sn = Math.sin(rtilt);
      for (const a of RING) {
        const aa = a + ra, X = Math.cos(aa) * R * 1.32, Z0 = Math.sin(aa) * R * 1.32;
        const Y = Z0 * sn, Z = Z0 * cs;
        const x1 = X * cr * 0.6 + Z * sr * 0.6 + X * 0.4;
        const z1 = -X * sr * 0.6 + Z * cr * 0.6 + Z * 0.4;
        const sc = CAM / (CAM - z1);
        const alpha = (0.12 + (0.5 * (z1 + R * 1.3)) / (2.6 * R)) * Math.min(1, I * 1.5);
        ctx.fillStyle = `rgba(120,185,255,${Math.max(0, alpha).toFixed(3)})`;
        ctx.fillRect(200 + x1 * sc, 200 + Y * sc * 0.55, 1.4 * sc, 1.4 * sc);
      }
    }

    /* connecting lines between the nearest front points */
    if (o.lines && prog > 0.05) {
      const front: ProjectedPoint[] = [];
      for (let i = out.length - 1; i >= 0 && front.length < 170; i--) if (out[i].z > R * 0.25) front.push(out[i]);
      ctx.lineWidth = 0.7;
      for (let i = 0; i < front.length; i++) for (let j = i + 1; j < front.length; j++) {
        const dx = front[i].sx - front[j].sx, dy = front[i].sy - front[j].sy, d = dx * dx + dy * dy;
        if (d < 1500) {
          ctx.strokeStyle = `rgba(60,120,255,${((1 - d / 1500) * 0.32 * I).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(front[i].sx, front[i].sy);
          ctx.lineTo(front[j].sx, front[j].sy);
          ctx.stroke();
        }
      }
    }

    for (const o2 of out) {
      const depth = Math.max(0, Math.min(1, (o2.z + R) / (2 * R)));
      let a = (0.28 + 0.72 * depth) * Math.min(1, 0.25 + I * 0.9);
      let col = '8,68,250';
      if (o2.boost > 0.05) {
        a = Math.min(1, a + o2.boost * 0.6);
        col = `${8 + Math.round(o2.boost * 110)},${68 + Math.round(o2.boost * 120)},255`;
      }
      o2.a = a;
      o2.col = col;
      ctx.fillStyle = `rgba(${col},${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(o2.sx, o2.sy, 1.7 * o2.size * o2.sc, 0, 6.2832);
      ctx.fill();
    }
    lastOut = out;
  }

  /* ---- sparks on the bar head ---- */
  const sparks: Spark[] = [];
  function sparkStep(dt: number, headX: number, moving: boolean) {
    sctx.clearRect(0, 0, 594, 120);
    if (!o.sparks) return;
    if (moving) for (let i = 0; i < 3; i++) {
      sparks.push({
        x: headX + 20, y: 57 + (Math.random() - 0.5) * 6,
        vx: -20 - Math.random() * 70, vy: (Math.random() - 0.5) * 110,
        life: 0, max: 0.35 + Math.random() * 0.4,
      });
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life += dt;
      if (s.life > s.max) {
        sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 40 * dt;
      const a = 1 - s.life / s.max;
      sctx.fillStyle = `rgba(170,220,255,${a.toFixed(2)})`;
      sctx.fillRect(s.x, s.y, 1.8, 1.8);
    }
  }

  /* ---- main loop ---- */
  let started = performance.now(), last = started, shown = 0, prevInt = -1, prevStage = '', doneAt = 0;
  let exiting = false, skipped = false;
  let loaded = document.readyState === 'complete';
  const onLoad = () => {
    loaded = true;
  };
  addEventListener('load', onLoad);
  const skipBtn = $('.pl-skip') as HTMLButtonElement | null;
  if (skipBtn) skipBtn.addEventListener('click', () => { skipped = true; });

  function frame(now: number) {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - started) / 1000;
    let target = timeline(t * timeScale);
    if (!loaded) target = Math.min(target, 95);
    if (skipped) target = 100;
    const prevShown = shown;
    shown += (target - shown) * (skipped ? 0.3 : 0.18);
    if (target >= 99.95 && Math.abs(100 - shown) < 0.05) shown = 100;
    const p = Math.max(0, Math.min(100, shown));

    fill.style.width = p + '%';
    const ip = Math.round(p);
    if (ip !== prevInt) {
      pct.textContent = ip + '%';
      if (o.flash && prevInt >= 0 && ip % 2 === 0 && pct.animate)
        pct.animate(
          [{ color: '#a9c9ff', textShadow: '0 0 12px #4a8bff' }, { color: '#4273d2', textShadow: '0 0 0 transparent' }],
          260,
        );
      prevInt = ip;
    }
    const name = stageFor(p);
    if (name !== prevStage) {
      setLabel(name, o.scramble && prevStage !== '');
      if (prevStage !== '') rippleAt = t;
      prevStage = name;
    }
    tickScramble(now);
    if (o.tag && p > 60) tag.classList.add('show');
    sparkStep(dt, (p / 100) * 554, p - prevShown > 0.02 && p < 100);

    if (!exiting) drawSphere(t, p / 100);

    if (p >= 100 && !exiting) {
      if (!doneAt) doneAt = now;
      if (now - doneAt > (skipped || o.duration < 2 ? 150 : o.duration < 4 ? 350 : 650)) {
        exiting = true;
        runExit();
      }
    }
    if (alive) requestAnimationFrame(frame);
  }

  /* ---- exits ---- */
  let exitDone = false;
  function siteIn() {
    document.documentElement.classList.remove('pl-lock');
    document.body.classList.add('site-in');
    document.documentElement.style.overflow = '';
    document.dispatchEvent(new CustomEvent('preloader:done'));
  }
  function finish(ms: number) {
    setTimeout(() => destroy(), ms);
  }

  function makeFx() {
    const c = document.createElement('canvas');
    c.className = 'pl-fx';
    const d = Math.min(devicePixelRatio || 1, 2);
    c.width = innerWidth * d;
    c.height = innerHeight * d;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.setTransform(d, 0, 0, d, 0, 0);
    el.appendChild(c);
    return g;
  }
  function runExit() {
    el.classList.add('leaving');
    const geo = (() => {
      const r = cv.getBoundingClientRect();
      return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, s: r.width / 400, l: r.left, t: r.top };
    })();
    const P = lastOut.map((q) => ({
      x: geo.l + q.sx * geo.s, y: geo.t + q.sy * geo.s, sz: 1.7 * q.size * q.sc * geo.s, a: q.a, col: q.col,
    }));

    if (o.exit === 'fade') {
      siteIn();
      el.classList.add('is-done');
      finish(700);
      return;
    }

    if (o.exit === 'curtain') {
      cv.style.visibility = 'hidden';
      setTimeout(() => {
        siteIn();
        el.classList.add('open');
      }, 300);
      finish(1500);
      return;
    }

    cv.style.visibility = 'hidden';
    const g = makeFx();
    const T0 = performance.now();

    if (o.exit === 'explode') {
      el.classList.add('no-bg');
      siteIn();
      const V = P.map((q) => {
        const dx = q.x - geo.cx, dy = q.y - geo.cy;
        const d = Math.hypot(dx, dy) || 1;
        return { dx: dx / d, dy: dy / d, v: 500 + Math.random() * 1500 };
      });
      (function step(now: number) {
        if (!alive) return;
        const f = (now - T0) / 1100;
        g.clearRect(0, 0, innerWidth, innerHeight);
        if (f >= 1) {
          exitDone = true;
          destroy();
          return;
        }
        const e = f * (0.55 + f);
        for (let i = 0; i < P.length; i++) {
          const q = P[i], v = V[i];
          const a = (q.a || 0) * Math.pow(1 - f, 1.4);
          g.fillStyle = `rgba(${q.col},${a.toFixed(3)})`;
          g.beginPath();
          g.arc(q.x + v.dx * v.v * e, q.y + v.dy * v.v * e, q.sz * (1 + f * 1.2), 0, 6.2832);
          g.fill();
        }
        requestAnimationFrame(step);
      })(performance.now());
      return;
    }

    if (o.exit === 'logo' || o.exit === 'logo-burst') {
      const burst = o.exit === 'logo-burst';
      const portrait = innerWidth < 600;
      const lines = portrait ? ['S K', 'Ismail'] : [PRELOADER_LOGO];
      const FS = 200, LH = FS * 1.15, FONT = `900 ${FS}px Orbitron, 'Arial Black', sans-serif`;
      const tc = document.createElement('canvas');
      const tg = tc.getContext('2d') as CanvasRenderingContext2D;
      tg.font = FONT;
      const wmax = Math.max(...lines.map((l) => tg.measureText(l).width));
      const cw = Math.ceil(wmax + 60), ch = Math.ceil(LH * lines.length + 40);
      tc.width = cw;
      tc.height = ch;
      tg.font = FONT;
      tg.fillStyle = '#fff';
      tg.textAlign = 'center';
      tg.textBaseline = 'middle';
      lines.forEach((l, i) => tg.fillText(l, cw / 2, 20 + LH * (i + 0.5)));
      const d = tg.getImageData(0, 0, cw, ch).data;
      const T: [number, number][] = [];
      for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw; x += 2) if (d[(y * cw + x) * 4 + 3] > 128) T.push([x - cw / 2, y - ch / 2]);
      for (let i = T.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [T[i], T[j]] = [T[j], T[i]];
      }
      const sc = Math.min(
        Math.min(innerWidth * (portrait ? 0.82 : 0.74), 880) / wmax,
        (innerHeight * 0.5) / (LH * lines.length),
      );
      const M = Math.min(T.length, MOBILE ? 2600 : 5200);
      const cx0 = innerWidth / 2, cy0 = innerHeight / 2;
      const rad = Math.max(0.85, Math.min(1.6, sc * 2.4));
      const S: { x: number; y: number; col?: string; a?: number }[] = [];
      const X: { x: number; y: number; dl: number; v: number }[] = [];
      for (let i = 0; i < M; i++) {
        const q = P[i % P.length];
        const jit = i < P.length ? 0 : 7;
        S.push({ x: q.x + (Math.random() - 0.5) * jit, y: q.y + (Math.random() - 0.5) * jit, col: q.col, a: q.a });
        X.push({ x: cx0 + T[i][0] * sc, y: cy0 + T[i][1] * sc, dl: Math.random() * 0.3, v: 350 + Math.random() * 1300 });
      }
      const FORM = 1100, HOLD = 450, BURST = 950;
      let revealed = false;
      (function step(now: number) {
        if (!alive) return;
        const ms = now - T0;
        g.clearRect(0, 0, innerWidth, innerHeight);
        const fb = burst ? Math.max(0, (ms - FORM - HOLD) / BURST) : 0;
        if (burst && fb > 0 && !revealed) {
          revealed = true;
          el.classList.add('no-bg');
          siteIn();
        }
        for (let i = 0; i < M; i++) {
          const q = S[i], t = X[i];
          let f = Math.max(0, Math.min(1, (ms / FORM - t.dl) / (1 - t.dl)));
          f = f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
          const wob = ms > FORM && fb === 0 ? Math.sin(ms * 0.012 + i) * 0.45 : 0;
          let x = q.x + (t.x - q.x) * f + wob;
          let y = q.y + (t.y - q.y) * f + wob;
          let a = Math.min(1, (q.a || 0) + f * 0.55);
          let r = rad * (1 + (1 - f) * 0.3);
          if (fb > 0) {
            const dx = x - cx0, dy = y - cy0, dd = Math.hypot(dx, dy) || 1, e = fb * (0.55 + fb);
            x += (dx / dd) * t.v * e;
            y += (dy / dd) * t.v * e;
            a *= Math.pow(Math.max(0, 1 - fb), 1.4);
            r *= 1 + fb * 1.1;
          }
          g.fillStyle = `rgba(${f > 0.9 ? '85,155,255' : q.col},${a.toFixed(3)})`;
          g.beginPath();
          g.arc(x, y, r, 0, 6.2832);
          g.fill();
        }
        if (burst) {
          if (fb >= 1) {
            destroy();
            return;
          }
        } else if (ms > FORM + HOLD + 250 && !revealed) {
          revealed = true;
          siteIn();
          el.classList.add('is-done');
          finish(650);
        }
        requestAnimationFrame(step);
      })(performance.now());
    }
  }

  function destroy() {
    if (!alive) return;
    alive = false;
    removeEventListener('resize', fit);
    removeEventListener('load', onLoad);
    el.remove();
    document.documentElement.classList.remove('pl-lock');
    document.documentElement.style.overflow = '';
  }

  const go = () => {
    started = performance.now();
    last = started;
    requestAnimationFrame(frame);
  };
  if (document.fonts && document.fonts.load)
    Promise.race([
      Promise.all([document.fonts.load('16px Orbitron'), document.fonts.load('900 40px Orbitron')]),
      new Promise<void>((r) => setTimeout(r, 1200)),
    ]).then(go);
  else go();

  return { destroy };
}

export default function Preloader() {
  useEffect(() => {
    const pre = createPreloader(PRELOADER_CONFIG);
    return () => pre.destroy();
  }, []);

  return null;
}
