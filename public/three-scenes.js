// three-scenes.js — fully ported. This file no longer contains any behaviour.
//
// The whole WebGL 3D layer now runs as a React client component, so nothing in
// this file executes and there is no risk of the scenes being built twice. Kept
// as a tombstone so the previous owner stays traceable:
//
//   the Phase 11 WebGL layer (capability gating, the shared rAF scene registry,
//   mount(), the About lock hook window.__lock3DUnlock and the Contact hologram)
//     → components/ThreeScenes.tsx
//
// app/layout.tsx no longer loads this file: both the ES module and the inline
// idle-loader <Script> that imported it (/three-scenes.js?v=4) were removed, and
// components/ThreeScenes.tsx now fetches the vendored Three.js directly from
// ./vendor/three.module.js at runtime, under the same reduced-motion/WebGL gate.
// ./vendor/three.module.js and ./vendor/three.core.js are still required.
