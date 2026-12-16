/* ============================================================
   PRELOADER script  —  vanilla JS, no dependencies
   ============================================================ */
(function () {
  const el    = document.getElementById('preloader');
  const cv    = document.getElementById('pl-canvas');
  const label = document.getElementById('pl-label');
  const fill  = document.getElementById('pl-fill');
  const pct   = document.getElementById('pl-pct');
  const ctx   = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.documentElement.style.overflow = 'hidden';

  /* ---------- fit to small screens (design size = 1918x820 recording) ---------- */
  function fit() {
    const k = Math.min(1, innerWidth / 620, innerHeight / 780);
    el.style.setProperty('--pl-k', k);
  }
  fit(); addEventListener('resize', fit);

  /* ---------- progress timeline (sampled from the recording, seconds → %) ---------- */
  const KEYS = [
    [0,0],[.15,8],[.45,14.5],[.65,15.7],[.75,21],[1.05,26.8],[1.35,28.2],[1.45,31],[1.55,35],
    [1.85,40],[2.05,41.2],[2.35,51.4],[2.65,55],[2.85,55.5],[3.05,60.8],[3.45,66],[3.75,68.7],
    [4.05,77.8],[4.35,79.7],[4.55,79.9],[4.75,85.5],[5.05,89],[5.55,89.7],[5.85,94.8],
    [6.35,95.1],[6.55,95.8],[6.75,98.4],[7.05,99.8],[7.45,99.8],[7.6,100]
  ];
  function timeline(t) {
    if (t <= 0) return 0;
    for (let i = 1; i < KEYS.length; i++) {
      if (t <= KEYS[i][0]) {
        const [t0,p0] = KEYS[i-1], [t1,p1] = KEYS[i];
        return p0 + (p1 - p0) * (t - t0) / (t1 - t0);
      }
    }
    return 100;
  }

  /* ---------- status text thresholds (read off the recording) ---------- */
  const STAGES = [
    [0,'Initializing'],[20,'Loading Assets'],[30,'Compiling'],[40,'Rendering'],
    [55,'Syncing'],[70,'Optimizing'],[80,'Finalizing'],[91,'Almost Done'],[98,'Complete']
  ];
  const stageFor = p => { let s = STAGES[0][1]; for (const [t,n] of STAGES) if (p >= t) s = n; return s; };

  /* ---------- particle sphere ---------- */
  const MOBILE = Math.min(innerWidth, innerHeight) < 700 || (navigator.hardwareConcurrency || 8) <= 4;
  const R = 137, N = MOBILE ? 1500 : 2800, CAM = 620;
  const DPR = Math.min(devicePixelRatio || 1, MOBILE ? 1.5 : 2);
  cv.width = cv.height = 400 * DPR;
  ctx.scale(DPR, DPR);

  const pts = [];
  for (let i = 0; i < N; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u*u);
    pts.push({
      x: s * Math.cos(a), y: u, z: s * Math.sin(a),          // unit direction
      r: 1 - Math.random() * 0.09,                            // thin shell
      size: .55 + Math.random() * .75,
      ph: Math.random() * 6.283, fq: .6 + Math.random() * 1.4,
      dust: Math.random() < .42 ? Math.random() : -1,          // ~40% drift outward as loading advances
      reveal: Math.random()
    });
  }
  /* sphere intensity vs progress (point count + brightness both grow) */
  const INT = [[0,0],[.11,.10],[.29,.45],[.6,.87],[1,1]];
  const intensity = p => {
    for (let i = 1; i < INT.length; i++) if (p <= INT[i][0]) {
      const [a,b] = INT[i-1], [c,d] = INT[i]; return b + (d-b) * (p-a) / (c-a);
    }
    return 1;
  };

  function drawSphere(time, prog, fade) {
    ctx.clearRect(0, 0, 400, 400);
    const I = intensity(prog) * fade;
    const rot = reduce ? 0 : -time * 0.39;                   // front moves left, ≈0.39 rad/s, Y axis
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const out = [];
    for (const p of pts) {
      if (p.reveal > .25 + .75 * Math.min(1, I * 1.3)) continue;      // progressive reveal
      let rad = R * p.r;
      if (p.dust >= 0) rad += R * .6 * Math.pow(p.dust, 2.2) * Math.pow(prog, 1.8) * (.7 + .3 * Math.sin(time * .8 + p.ph));
      const j = reduce ? 0 : 1.1 * Math.sin(time * p.fq + p.ph);
      const x0 = p.x * rad + j, y0 = p.y * rad + j * .7, z0 = p.z * rad;
      const x = x0 * cr + z0 * sr, z = -x0 * sr + z0 * cr;
      const sc = CAM / (CAM - z);
      out.push({ sx: 200 + x * sc, sy: 200 + y0 * sc, z, sc, size: p.size });
    }
    out.sort((a, b) => a.z - b.z);
    for (const o of out) {
      const depth = (o.z + R) / (2 * R);                     // 0 back … 1 front
      const alpha = (0.28 + 0.72 * Math.max(0, Math.min(1, depth))) * Math.min(1, .25 + I * .9);
      ctx.fillStyle = `rgba(8,68,250,${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(o.sx, o.sy, 1.7 * o.size * o.sc, 0, 6.2832);
      ctx.fill();
    }
  }

  /* ---------- main loop ---------- */
  let started = performance.now(), shown = 0, loaded = document.readyState === 'complete';
  let doneAt = 0, finished = false;
  addEventListener('load', () => { loaded = true; });

  function frame(now) {
    const t = (now - started) / 1000;
    // never claim >95% before the page has really finished loading
    let target = timeline(t);
    if (!loaded) target = Math.min(target, 95);
    shown += (target - shown) * .18;                          // smooth catch-up
    if (target >= 99.95 && Math.abs(100 - shown) < .05) shown = 100;
    const p = Math.max(0, Math.min(100, shown));

    fill.style.width = p + '%';
    pct.textContent = Math.round(p) + '%';
    const name = stageFor(p);
    if (label.textContent !== name) label.textContent = name;

    let fade = 1;
    if (p >= 100) {
      if (!doneAt) doneAt = now;
      const held = now - doneAt;
      if (held > 650 && !finished) {                         // hold "COMPLETE 100%" briefly, then reveal
        finished = true;
        el.classList.add('is-done');
        document.documentElement.style.overflow = '';
        document.dispatchEvent(new CustomEvent('preloader:done'));
        setTimeout(() => el.remove(), 700);
      }
    }
    if (!finished || el.isConnected) drawSphere(t, p / 100, fade);
    if (el.isConnected) requestAnimationFrame(frame);
  }

  // wait for the font so the label never flashes in a fallback face
  const go = () => { started = performance.now(); requestAnimationFrame(frame); };
  if (document.fonts && document.fonts.load) {
    Promise.race([document.fonts.load("16px Orbitron"), new Promise(r => setTimeout(r, 1200))]).then(go);
  } else go();
})();
