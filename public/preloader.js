// preloader.js — fully ported. This file no longer contains any behaviour.
//
// The loader (sphere of dots, progress timeline, stage labels + scramble, bar
// sparks, `logo-burst` exit and the `preloader:done` hand-over) now runs as a
// React client component, so nothing in this file executes and there is no risk
// of the loader running twice. Kept as a tombstone so the previous owner stays
// traceable:
//
//   createPreloader() + the auto-start IIFE
//     → components/Preloader.tsx
//
// app/layout.tsx no longer loads this file (the <Script id="preloader-script">
// tag was removed) and the pre-paint `pl-lock` guard now lives only in the
// inline beforeInteractive script in app/layout.tsx.
