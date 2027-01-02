'use client';

/**
 * ThreeScenes — port of public/three-scenes.js (the Phase 11 WebGL 3D layer).
 *
 * The whole module is preserved: feature-gating (reduced motion + WebGL),
 * the lazy per-section renderer with a single shared rAF loop that only
 * touches on-screen scenes, the About lock hook (`window.__lock3DUnlock`) and
 * the Contact holographic globe/satellites/streams. The only changes are the
 * wrapper — it now runs from a null-rendering client component (mounted in
 * app/page.tsx) instead of an inline idle-loader <Script> plus a /public ES
 * module — and that the vendored Three.js (r186.1, /vendor/three.module.js) is
 * still loaded lazily at runtime, so the ~2 MB never enters the main bundle.
 * Renders nothing of its own.
 */

import { useEffect } from 'react';

// The vendored Three.js is served from /public and pulled in at runtime; typing
// it as `any` keeps this a faithful, untyped 1:1 port of the original. The URL
// is held in a variable so neither TypeScript nor the bundler tries to resolve
// it at build time (the ignore comments below keep Turbopack/webpack from
// rewriting the specifier) — the ~2 MB module is only ever fetched on demand.
const THREE_MODULE_URL = '/vendor/three.module.js';

type Three = any;

type Entry = {
  canvas: HTMLCanvasElement;
  renderer: any;
  scene: any;
  camera: any;
  update?: (dt: number, elapsed: number) => void;
  visible: boolean;
  dead: boolean;
  resize?: () => void;
  ro?: ResizeObserver;
  io?: IntersectionObserver;
  onLost?: (e: Event) => void;
  winResize?: boolean;
};

function init(THREE: Three): () => void {
  const finePointer =
    window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isMobile = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
  const MAX_DPR = isMobile ? 1.5 : 2; // cap the backbuffer so mobile GPUs keep up

  // Neon palette shared with style.css / the SVG lock.
  const C = {
    purple: 0xa855ff,
    cyan: 0x31dcff,
    deep: 0x080a25,
    pink: 0xf1dfff,
  };

  // ---- Scene registry + shared animation loop ------------------------------
  const scenes: Entry[] = [];
  let running = false;
  let last = 0;
  let rafId = 0;

  function start() {
    if (running) return;
    running = true;
    last = 0;
    rafId = requestAnimationFrame(loop);
  }

  function loop(now: number) {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    const elapsed = now / 1000;
    let anyVisible = false;

    for (let i = 0; i < scenes.length; i++) {
      const s = scenes[i];
      if (s.dead || !s.visible) continue;
      anyVisible = true;
      try {
        if (s.update) s.update(dt, elapsed);
        s.renderer.render(s.scene, s.camera);
      } catch (e) {
        /* never let one scene break the loop */
      }
    }

    if (anyVisible) rafId = requestAnimationFrame(loop);
    else {
      running = false; // everything off-screen: sleep until re-entered
      rafId = 0;
    }
  }

  /**
   * Mount a WebGL scene on a canvas.
   */
  function mount(canvas: HTMLCanvasElement, opts: any): Entry | null {
    if (!canvas) return null;

    let renderer: any;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch (e) {
      return null;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
    renderer.setClearAlpha(0);
    renderer.setSize(1, 1, false);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);

    const api = opts.build({ THREE: THREE, scene: scene, camera: camera, renderer: renderer }) || {};

    const entry: Entry = {
      canvas: canvas,
      renderer: renderer,
      scene: scene,
      camera: camera,
      update: api.update,
      visible: false,
      dead: false,
    };

    function resize() {
      const r = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width));
      const h = Math.max(1, Math.round(r.height));
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (api.resize) api.resize(w, h);
    }

    if (window.ResizeObserver) {
      entry.ro = new ResizeObserver(resize);
      entry.ro.observe(canvas);
    } else {
      window.addEventListener('resize', resize);
      entry.winResize = true;
    }
    resize();

    // Exposed so a scene can re-measure once its layout has settled (e.g. the
    // contact card's entrance animation, which scales the whole card).
    entry.resize = resize;

    entry.onLost = function (e: Event) {
      e.preventDefault();
      entry.dead = true;
      canvas.style.display = 'none';
      if (opts.onLost) opts.onLost();
    };
    canvas.addEventListener('webglcontextlost', entry.onLost, false);

    const io = new IntersectionObserver(
      function (entries) {
        let vis = false;
        for (let j = 0; j < entries.length; j++) vis = vis || entries[j].isIntersecting;
        entry.visible = vis;
        if (vis) start();
      },
      { threshold: 0.02 },
    );
    io.observe(canvas);
    entry.io = io;

    scenes.push(entry);
    if (opts.onReady) opts.onReady(entry);
    return entry;
  }

  // ---- About: 3D cryptographic lock ---------------------------------------
  function roundedRectShape(w: number, h: number, r: number) {
    const s = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  function buildLock() {
    const host = document.getElementById('encryptionLock');
    const canvas = document.getElementById('lockCanvas') as HTMLCanvasElement | null;
    if (!host || !canvas) return;

    // Use the SVG lock (matches the reference decryption-lock graphic).
    // WebGL 3D lock is intentionally disabled so the SVG shows.
    // host.classList.add('lock-3d-on');

    const unlock = { active: false, t: 0, boosted: false, done: false };
    let shackleGroup: any = null;
    let bodyGroup: any = null;
    let coreMat: any = null;
    const allMats: any[] = [];
    const sh = { y: 0, vy: 0 };
    const G = -13; // gravity for the shackle spring (world units / s^2)

    mount(canvas, {
      onLost: function () {
        host.classList.remove('lock-3d-on');
      },

      build: function (ctx: any) {
        const scene = ctx.scene;
        const camera = ctx.camera;

        camera.position.set(0, 0.25, 4.4);
        camera.lookAt(0, 0.15, 0);

        scene.add(new THREE.AmbientLight(0x554488, 1.1));

        const key = new THREE.PointLight(C.purple, 40, 18, 2.2);
        key.position.set(-2.2, 2.2, 3);
        scene.add(key);

        const rim = new THREE.PointLight(C.cyan, 34, 18, 2.2);
        rim.position.set(2.6, -1.2, 2.4);
        scene.add(rim);

        const fill = new THREE.DirectionalLight(0xffffff, 0.7);
        fill.position.set(1.5, 3, 4);
        scene.add(fill);

        const root = new THREE.Group();
        scene.add(root);

        // --- Body: beveled rounded slab ---
        bodyGroup = new THREE.Group();
        root.add(bodyGroup);

        const bodyMat = new THREE.MeshStandardMaterial({
          color: C.deep,
          metalness: 0.85,
          roughness: 0.32,
          emissive: new THREE.Color(C.purple),
          emissiveIntensity: 0.12,
        });
        allMats.push(bodyMat);
        const bodyGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.5, 1.55, 0.24), {
          depth: 0.5,
          bevelEnabled: true,
          bevelThickness: 0.09,
          bevelSize: 0.09,
          bevelSegments: 4,
          curveSegments: 10,
        });
        bodyGeo.center();
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        bodyGroup.add(body);

        // --- Trim frame (thin emissive outline plate) ---
        const trimMat = new THREE.MeshStandardMaterial({
          color: 0x2a1560,
          metalness: 0.9,
          roughness: 0.25,
          emissive: new THREE.Color(C.cyan),
          emissiveIntensity: 0.5,
        });
        allMats.push(trimMat);
        const trimGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.72, 1.77, 0.3), {
          depth: 0.14,
          bevelEnabled: true,
          bevelThickness: 0.03,
          bevelSize: 0.03,
          bevelSegments: 2,
          curveSegments: 10,
        });
        trimGeo.center();
        const trim = new THREE.Mesh(trimGeo, trimMat);
        trim.position.z = -0.06;
        bodyGroup.add(trim);

        // --- Core ring + keyhole on the front face ---
        coreMat = new THREE.MeshStandardMaterial({
          color: 0x0b0a2a,
          emissive: new THREE.Color(C.pink),
          emissiveIntensity: 0.9,
          metalness: 0.3,
          roughness: 0.4,
        });
        allMats.push(coreMat);

        const ringGeo = new THREE.TorusGeometry(0.34, 0.055, 14, 40);
        const ring = new THREE.Mesh(ringGeo, coreMat);
        ring.position.z = 0.36;
        bodyGroup.add(ring);

        const dashGeo = new THREE.TorusGeometry(0.44, 0.016, 8, 48);
        const dashMat = new THREE.MeshStandardMaterial({
          color: 0x0b0a2a,
          emissive: new THREE.Color(C.cyan),
          emissiveIntensity: 1.1,
        });
        allMats.push(dashMat);
        const dash = new THREE.Mesh(dashGeo, dashMat);
        dash.position.z = 0.36;
        bodyGroup.add(dash);

        const keyhole = new THREE.Group();
        const khHead = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.09, 0.06, 18),
          new THREE.MeshStandardMaterial({
            color: 0xf6ecff,
            emissive: new THREE.Color(C.pink),
            emissiveIntensity: 0.7,
            metalness: 0.2,
            roughness: 0.5,
          }),
        );
        khHead.rotation.x = Math.PI / 2;
        const khSlot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.24, 0.05), khHead.material);
        khSlot.position.y = -0.14;
        allMats.push(khHead.material);
        keyhole.add(khHead, khSlot);
        keyhole.position.z = 0.37;
        bodyGroup.add(keyhole);

        // --- Shackle: half torus hinged on the left, physics-driven ---
        shackleGroup = new THREE.Group();
        shackleGroup.position.set(0, 0.78, 0);
        root.add(shackleGroup);

        const shackleMat = new THREE.MeshStandardMaterial({
          color: 0xd9c8ff,
          metalness: 0.95,
          roughness: 0.18,
          emissive: new THREE.Color(C.purple),
          emissiveIntensity: 0.45,
        });
        allMats.push(shackleMat);
        const shackleGeo = new THREE.TorusGeometry(0.5, 0.085, 18, 56, Math.PI);
        const shackle = new THREE.Mesh(shackleGeo, shackleMat);
        shackleGroup.add(shackle);

        // hinge block on the left so the shackle reads as a real hinge
        const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 14), shackleMat);
        hinge.position.set(-0.5, 0, 0);
        hinge.rotation.z = Math.PI / 2;
        hinge.rotation.y = Math.PI / 2;
        shackleGroup.add(hinge);

        root.rotation.x = -0.08;

        const baseRootY = 0;

        function update(dt: number, elapsed: number) {
          // idle: gentle sway + rim glow pulse
          const pulse = 0.9 + Math.sin(elapsed * 1.9) * 0.35;
          coreMat.emissiveIntensity = pulse;
          dash.scale.setScalar(1 + Math.sin(elapsed * 1.9) * 0.04);

          if (!unlock.active) {
            root.rotation.y = Math.sin(elapsed * 0.5) * 0.45;
            root.position.y = baseRootY + Math.sin(elapsed * 0.8) * 0.015;
            return;
          }

          // --- unlock physics ---
          unlock.t += dt;

          sh.vy += G * dt;
          sh.y += sh.vy * dt;
          if (sh.y <= 0 && sh.vy < 0) {
            sh.y = 0;
            sh.vy = -sh.vy * 0.42; // restitution
            if (Math.abs(sh.vy) < 0.55) sh.vy = 0;
          }
          if (unlock.t > 0.8 && !unlock.boosted) {
            unlock.boosted = true;
            sh.vy = 6.4; // final launch impulse
          }

          shackleGroup.position.y = 0.78 + sh.y;
          shackleGroup.rotation.z =
            -0.38 * Math.min(1, unlock.t / 0.55) - 0.9 * Math.max(0, unlock.t - 0.8);
          shackleGroup.rotation.x = 0.2 * Math.max(0, unlock.t - 0.8);

          // body recoil + spin once the shackle is thrown clear
          const spin = Math.max(0, unlock.t - 0.85);
          root.rotation.y = Math.sin(Math.min(unlock.t, 0.5) * 2) * 0.08 + spin * 1.1;
          bodyGroup.rotation.z = -0.12 * Math.min(1, unlock.t / 0.6);

          // flash then fade everything out
          const flash = Math.max(0, 1 - Math.abs(unlock.t - 0.9) / 0.35);
          for (let i = 0; i < allMats.length; i++) {
            const m = allMats[i];
            m.transparent = true;
            m.opacity = Math.max(0, 1 - Math.max(0, unlock.t - 0.95) * 1.8);
            m.emissiveIntensity = (m.userData.base || m.emissiveIntensity) + flash * 0.9;
          }
          root.scale.setScalar(1 - 0.22 * Math.max(0, unlock.t - 0.9));
        }

        return { update: update };
      },
    });

    // The unlock is driven by the encryption-lock component, which calls this and
    // then reveals the About content after the returned duration.
    (window as any).__lock3DUnlock = function () {
      if (unlock.active) return 0;
      unlock.active = true;
      start();
      return 1500;
    };
  }

  // ---- Contact: holographic globe, orbiting satellites, data streams ------
  //
  // Everything is built inside `.contact-left`, behind the text, so the card
  // keeps its existing colours and layout. The camera is set up so one world
  // unit equals one CSS pixel at z = 0, which lets the globe be anchored to the
  // real position of the profile circle at any breakpoint.
  const BLR = { lat: 12.9716, lon: 77.5946 }; // Bengaluru

  let contactHost: HTMLElement | null = null;
  let contactOnMove: ((e: PointerEvent) => void) | null = null;
  let contactOnLeave: (() => void) | null = null;
  const contactTimers: number[] = [];

  function buildContact() {
    const host = document.querySelector<HTMLElement>('#contact .contact-left');
    const canvas = document.getElementById('contactCanvas') as HTMLCanvasElement | null;
    if (!host || !canvas) return;

    const circleEl = host.querySelector('.profile-circle');

    // Ring inclinations / radii. TILT[k] is the same angle the ring mesh is
    // rotated by about X, so the orbit maths below matches the drawn ring.
    const RING_R = [1.12, 1.24, 1.36];
    const TILT = [0, 0.42, -0.6];
    const RING_COLOR = [C.cyan, C.purple, C.pink];
    const SAT_COLOR = [0x0a66c2, 0x9aa6b8, 0x31dcff, 0x25d366]; // in / gh / mail / wa
    const TRAIL = 12;

    const STREAMS = isMobile ? 70 : 150;
    const CHANNELS = isMobile ? 6 : 9;
    const RAILS = CHANNELS;

    let viewW = 1;
    let viewH = 1;
    let radius = 120;
    let haloBase = 360;
    let aimX = 0;
    let aimY = 0;
    let curX = 0;
    let curY = 0;

    let root: any = null;
    let sphereGroup: any = null;
    let orbitGroup: any = null;
    let halo: any = null;
    let markerRing: any = null;
    let markerRingMat: any = null;
    const sats: any[] = [];
    let streamGeo: any = null;
    let streamPos: any = null;
    let streamData: any = null;
    let railGeo: any = null;
    let railPos: any = null;
    const tmpV = new THREE.Vector3();

    // Unit-sphere position of a point on an inclined orbit. With TILT = 0 the
    // ring lies flat in the XZ plane, exactly like the mesh built below.
    function orbitPos(angle: number, ring: number, out: any) {
      const r = RING_R[ring];
      const tx = TILT[ring];
      out.set(
        Math.cos(angle) * r,
        -Math.sin(angle) * r * Math.sin(tx),
        Math.sin(angle) * r * Math.cos(tx),
      );
      return out;
    }

    function spherePoint(latDeg: number, lonDeg: number, scale: number) {
      const lat = (latDeg * Math.PI) / 180;
      const lon = (lonDeg * Math.PI) / 180;
      const cl = Math.cos(lat);
      return new THREE.Vector3(
        cl * Math.sin(lon) * scale,
        Math.sin(lat) * scale,
        cl * Math.cos(lon) * scale,
      );
    }

    // A soft radial glow so the globe reads as a projection rather than a ball.
    function makeHaloTexture() {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const g = c.getContext('2d') as CanvasRenderingContext2D;
      const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      grd.addColorStop(0, 'rgba(168, 85, 255, 0.40)');
      grd.addColorStop(0.42, 'rgba(49, 220, 255, 0.20)');
      grd.addColorStop(1, 'rgba(49, 220, 255, 0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 256);
      return new THREE.CanvasTexture(c);
    }

    function buildDataStreams(scene: any) {
      streamData = [];
      streamPos = new Float32Array(STREAMS * 3);
      const colors = new Float32Array(STREAMS * 3);

      const cyan = new THREE.Color(C.cyan);
      const purple = new THREE.Color(C.purple);
      const pink = new THREE.Color(C.pink);

      for (let i = 0; i < STREAMS; i++) {
        // Packets are grouped into evenly spaced channels so the cloud reads as
        // a set of vertical streams rather than random noise.
        const ch = i % CHANNELS;
        streamData.push({
          u: (ch + 0.5) / CHANNELS + (Math.random() - 0.5) * 0.02,
          v: Math.random() * 1.12 - 0.06,
          z: -170 + Math.random() * 150,
          sp: 0.05 + Math.random() * 0.15,
        });

        const col = i % 5 === 0 ? pink : i % 3 === 0 ? purple : cyan;
        colors[i * 3] = col.r;
        colors[i * 3 + 1] = col.g;
        colors[i * 3 + 2] = col.b;
      }

      streamGeo = new THREE.BufferGeometry();
      streamGeo.setAttribute('position', new THREE.BufferAttribute(streamPos, 3));
      streamGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      scene.add(
        new THREE.Points(
          streamGeo,
          new THREE.PointsMaterial({
            size: 2.6,
            vertexColors: true,
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
            sizeAttenuation: true,
          }),
        ),
      );

      // Faint rails behind the packets give the streams a visible channel.
      railPos = new Float32Array(RAILS * 6);
      for (let k = 0; k < RAILS; k++) {
        railPos[k * 6 + 2] = -60;
        railPos[k * 6 + 5] = -60;
      }
      railGeo = new THREE.BufferGeometry();
      railGeo.setAttribute('position', new THREE.BufferAttribute(railPos, 3));
      scene.add(
        new THREE.LineSegments(
          railGeo,
          new THREE.LineBasicMaterial({
            color: C.cyan,
            transparent: true,
            opacity: 0.13,
            depthWrite: false,
          }),
        ),
      );
    }

    function buildGlobe(scene: any) {
      root = new THREE.Group();
      scene.add(root);

      halo = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: makeHaloTexture(),
          transparent: true,
          depthWrite: false,
          depthTest: false,
        }),
      );
      root.add(halo);

      // --- the globe itself: a translucent body + a bright graticule ---
      sphereGroup = new THREE.Group();
      root.add(sphereGroup);

      sphereGroup.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(1, 28, 20),
          new THREE.MeshBasicMaterial({
            color: 0x0a1230,
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
          }),
        ),
      );

      sphereGroup.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(1.002, 28, 20),
          new THREE.MeshBasicMaterial({
            color: C.cyan,
            wireframe: true,
            transparent: true,
            opacity: 0.2,
            depthWrite: false,
          }),
        ),
      );

      const equator = new THREE.Mesh(
        new THREE.TorusGeometry(1.003, 0.007, 6, 96),
        new THREE.MeshBasicMaterial({
          color: C.cyan,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        }),
      );
      equator.rotation.x = Math.PI / 2; // bright equator band
      sphereGroup.add(equator);

      // --- Bengaluru marker: pin + dot + pulsing ring + beam ---
      const m = spherePoint(BLR.lat, BLR.lon, 1);
      const up = new THREE.Vector3(0, 1, 0);
      const fwd = new THREE.Vector3(0, 0, 1);

      const pin = new THREE.Mesh(
        new THREE.ConeGeometry(0.05, 0.12, 12),
        new THREE.MeshBasicMaterial({ color: C.pink, transparent: true, opacity: 0.95 }),
      );
      pin.position.copy(m).multiplyScalar(1.08);
      pin.quaternion.setFromUnitVectors(up, m);
      sphereGroup.add(pin);

      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xfff0ff, transparent: true, opacity: 1 }),
      );
      dot.position.copy(m).multiplyScalar(1.02);
      sphereGroup.add(dot);

      markerRingMat = new THREE.MeshBasicMaterial({
        color: C.pink,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      markerRing = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.085, 28), markerRingMat);
      markerRing.position.copy(m).multiplyScalar(1.03);
      markerRing.quaternion.setFromUnitVectors(fwd, m);
      sphereGroup.add(markerRing);

      const beamGeo = new THREE.BufferGeometry().setFromPoints([
        m.clone().multiplyScalar(1.0),
        m.clone().multiplyScalar(1.42),
      ]);
      sphereGroup.add(
        new THREE.Line(
          beamGeo,
          new THREE.LineBasicMaterial({
            color: C.pink,
            transparent: true,
            opacity: 0.6,
            depthWrite: false,
          }),
        ),
      );

      // --- orbits + satellites ---
      orbitGroup = new THREE.Group();
      root.add(orbitGroup);

      for (let k = 0; k < RING_R.length; k++) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(RING_R[k] - 0.004, RING_R[k] + 0.004, 96),
          new THREE.MeshBasicMaterial({
            color: RING_COLOR[k],
            transparent: true,
            opacity: 0.22,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        ring.rotation.x = Math.PI / 2 + TILT[k];
        orbitGroup.add(ring);
      }

      for (let i = 0; i < SAT_COLOR.length; i++) {
        const node = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.055, 0),
          new THREE.MeshBasicMaterial({ color: SAT_COLOR[i], transparent: true, opacity: 0.95 }),
        );
        orbitGroup.add(node);

        const tpos = new Float32Array(TRAIL * 3);
        const tgeo = new THREE.BufferGeometry();
        tgeo.setAttribute('position', new THREE.BufferAttribute(tpos, 3));
        const trail = new THREE.Line(
          tgeo,
          new THREE.LineBasicMaterial({
            color: SAT_COLOR[i],
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
          }),
        );
        orbitGroup.add(trail);

        sats.push({
          node: node,
          trail: trail,
          tpos: tpos,
          ring: i % RING_R.length,
          phase: (i / SAT_COLOR.length) * Math.PI * 2,
          spd: 0.42 + i * 0.07,
          gap: 0.05,
        });
      }
    }

    function measureAnchor() {
      const nr = canvas!.getBoundingClientRect();
      const w = nr.width;
      const h = nr.height;
      if (!w || !h) return;

      if (circleEl) {
        const cr = circleEl.getBoundingClientRect();
        const cy = h / 2 - (cr.top - nr.top + cr.height / 2);

        // Keep the bottom of the globe above the first line of body copy so the
        // hologram never sits behind the text.
        let floor = -h / 2;
        const copy = host!.querySelector('.contact-info > p');
        if (copy) {
          const cpr = copy.getBoundingClientRect();
          floor = h / 2 - (cpr.top - nr.top);
        }

        radius = Math.min(cr.width * 0.8, w * 0.34, Math.max(36, cy - floor));

        root.position.x = cr.left - nr.left + cr.width / 2 - w / 2;
        root.position.y = cy;
      } else {
        radius = Math.min(w * 0.34, h * 0.2);
        root.position.set(0, h * 0.26, 0);
      }

      const r = Math.max(10, radius);
      sphereGroup.scale.setScalar(r);
      orbitGroup.scale.setScalar(r);
      haloBase = r * 2.5;
      halo.scale.set(haloBase, haloBase, 1);
      halo.position.z = -r * 0.3;
    }

    mount(canvas, {
      onLost: function () {
        host.classList.remove('contact-3d-on');
      },

      build: function (ctx: any) {
        const scene = ctx.scene;
        const camera = ctx.camera;

        buildDataStreams(scene);
        buildGlobe(scene);

        // The visitor can nudge the globe by moving the pointer over the column;
        // drag is deliberately avoided so text selection keeps working.
        if (finePointer) {
          contactOnMove = function (e: PointerEvent) {
            const r = host.getBoundingClientRect();
            if (!r.width || !r.height) return;
            aimX = ((e.clientX - r.left) / r.width - 0.5) * 2;
            aimY = ((e.clientY - r.top) / r.height - 0.5) * 2;
            if (aimX > 1) aimX = 1;
            else if (aimX < -1) aimX = -1;
            if (aimY > 1) aimY = 1;
            else if (aimY < -1) aimY = -1;
          };
          contactOnLeave = function () {
            aimX = 0;
            aimY = 0;
          };
          host.addEventListener('pointermove', contactOnMove, { passive: true });
          host.addEventListener('pointerleave', contactOnLeave, { passive: true });
        }

        return {
          resize: function (w: number, h: number) {
            viewW = w;
            viewH = h;

            // 1 world unit === 1 CSS pixel at z = 0.
            const dist = h / 2 / Math.tan(((camera.fov * Math.PI) / 180) / 2);
            camera.position.set(0, 0, dist);
            camera.near = Math.max(1, dist * 0.2);
            camera.far = dist * 3;
            camera.updateProjectionMatrix();

            measureAnchor();

            for (let i = 0; i < RAILS; i++) {
              const u = (i + 0.5) / RAILS;
              const x = (u - 0.5) * w;
              railPos[i * 6] = x;
              railPos[i * 6 + 1] = -h / 2;
              railPos[i * 6 + 3] = x;
              railPos[i * 6 + 4] = h / 2;
            }
            railGeo.attributes.position.needsUpdate = true;
          },

          update: function (dt: number, elapsed: number) {
            let i;

            // --- falling data packets ---
            for (i = 0; i < STREAMS; i++) {
              const s = streamData[i];
              s.v += s.sp * dt;
              if (s.v > 1.08) s.v -= 1.16;
              streamPos[i * 3] = (s.u - 0.5) * viewW;
              streamPos[i * 3 + 1] = (0.5 - s.v) * viewH;
              streamPos[i * 3 + 2] = s.z;
            }
            streamGeo.attributes.position.needsUpdate = true;

            // --- pointer easing ---
            const k = Math.min(1, dt * 4);
            curX += (aimX - curX) * k;
            curY += (aimY - curY) * k;
            root.rotation.y = curX * 0.5;
            root.rotation.x = curY * 0.28;

            // --- globe: rock gently around Bengaluru so the marker stays
            //     on the near side instead of spinning out of view ---
            sphereGroup.rotation.y = -((BLR.lon * Math.PI) / 180) + Math.sin(elapsed * 0.25) * 0.5;

            // --- marker pulse ---
            const p = (elapsed % 1.8) / 1.8;
            markerRing.scale.setScalar(1 + p * 1.6);
            markerRingMat.opacity = 0.85 * (1 - p);

            // --- satellites ---
            for (i = 0; i < sats.length; i++) {
              const st = sats[i];
              const a = st.phase + elapsed * st.spd;
              orbitPos(a, st.ring, tmpV);
              st.node.position.copy(tmpV);
              st.node.rotation.y += dt * 1.4;
              st.node.rotation.x += dt * 0.9;

              for (let j = 0; j < TRAIL; j++) {
                orbitPos(a - j * st.gap, st.ring, tmpV);
                st.tpos[j * 3] = tmpV.x;
                st.tpos[j * 3 + 1] = tmpV.y;
                st.tpos[j * 3 + 2] = tmpV.z;
              }
              st.trail.geometry.attributes.position.needsUpdate = true;
            }

            halo.scale.set(
              haloBase * (1 + Math.sin(elapsed * 1.1) * 0.035),
              haloBase * (1 + Math.sin(elapsed * 1.1) * 0.035),
              1,
            );
          },
        };
      },

      onReady: function (entry: any) {
        // Only now is there a live context behind the canvas, so reveal the
        // hologram (CSS keys every Phase 11 contact rule on this class).
        host.classList.add('contact-3d-on');

        // The card runs a `scaleIn` entrance; re-measure once it has finished
        // so the globe anchor and the drawing buffer match the final layout.
        contactTimers.push(window.setTimeout(function () { entry.resize(); }, 500));
        contactTimers.push(window.setTimeout(function () { entry.resize(); }, 1600));
      },
    });

    contactHost = host;
  }

  // ---- Boot ---------------------------------------------------------------
  function boot() {
    buildLock();
    buildContact();
  }

  boot();

  // ---- Teardown (dev/StrictMode remount safety) ---------------------------
  return function teardown() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    running = false;
    for (const s of scenes) {
      try {
        if (s.ro) s.ro.disconnect();
      } catch (e) {
        /* ignore */
      }
      try {
        if (s.io) s.io.disconnect();
      } catch (e) {
        /* ignore */
      }
      try {
        if (s.onLost) s.canvas.removeEventListener('webglcontextlost', s.onLost);
      } catch (e) {
        /* ignore */
      }
      try {
        if (s.winResize && s.resize) window.removeEventListener('resize', s.resize);
      } catch (e) {
        /* ignore */
      }
      try {
        s.renderer.dispose();
      } catch (e) {
        /* ignore */
      }
    }
    scenes.length = 0;

    if (contactHost) {
      if (contactOnMove) contactHost.removeEventListener('pointermove', contactOnMove);
      if (contactOnLeave) contactHost.removeEventListener('pointerleave', contactOnLeave);
      contactHost.classList.remove('contact-3d-on');
    }
    contactTimers.forEach((t) => window.clearTimeout(t));
    contactTimers.length = 0;

    delete (window as any).__lock3DUnlock;
    const lockHost = document.getElementById('encryptionLock');
    if (lockHost) lockHost.classList.remove('lock-3d-on');
  };
}

export default function ThreeScenes() {
  useEffect(() => {
    // Capability gating, verbatim from the original module top: leave the static
    // design untouched under reduced motion or when WebGL is unavailable.
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    function hasWebGL() {
      try {
        const c = document.createElement('canvas');
        return !!(
          window.WebGLRenderingContext &&
          (c.getContext('webgl2') || c.getContext('webgl'))
        );
      } catch (e) {
        return false;
      }
    }
    if (!hasWebGL()) return;

    let disposed = false;
    let teardown: (() => void) | null = null;
    let idleHandle = 0;
    let timer = 0;

    const load = () => {
      // The vendored Three.js lives in /public and is fetched at runtime, so the
      // ~2 MB never enters the bundle (the magic comments stop the bundler from
      // rewriting the specifier). Matches the original idle `import()`.
      import(/* turbopackIgnore: true */ /* webpackIgnore: true */ THREE_MODULE_URL)
        .then((mod) => {
          if (disposed) return;
          teardown = init((mod as any).default ?? (mod as any));
        })
        .catch(() => {
          /* WebGL/Three failed to load: keep the static fallbacks */
        });
    };

    if (window.requestIdleCallback) idleHandle = window.requestIdleCallback(load, { timeout: 2500 });
    else timer = window.setTimeout(load, 1200);

    return () => {
      disposed = true;
      if (idleHandle && window.cancelIdleCallback) window.cancelIdleCallback(idleHandle);
      if (timer) window.clearTimeout(timer);
      if (teardown) teardown();
    };
  }, []);

  return null;
}
