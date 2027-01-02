// three-d-effects.js — fully ported. This file no longer contains any behaviour.
//
// Every block that used to live here now runs as a React client component, so
// nothing in this file executes and there is no risk of a behaviour running
// twice. Kept as a tombstone so the previous owners stay traceable:
//
//   Hero-name tilt + skills-card tilt (bindTilt, the --mx/--my/--sh-x/--sh-y
//   writer)
//     → components/TiltEffects.tsx
//   Gallery coverflow (galleryCoverflow, buildGalleryItem, teardownGalleryItem,
//   initGallery3D; the --cf-* writer)
//     → components/Gallery3DEffects.tsx
//   Projects cover parallax (initProjectCovers; the --cov-* writer)
//     → components/ProjectCoverEffects.tsx
//   Contact avatar tilt (initContactAvatar; the --av-rx/--av-ry writer)
//     → components/ContactAvatarTilt.tsx
//   Contact particle burst (initContactParticles; sets window.__contactBurst,
//   which ContactSection.handleSubmit still calls)
//     → components/ContactParticles.tsx
//
// Nothing loads this file any more: app/layout.tsx no longer emits a <script>
// tag for it, so it is never even requested. See the migration notes in
// app/page.tsx.
