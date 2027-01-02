// script.js — fully ported. This file no longer contains any behaviour.
//
// Every block that used to live here now runs as a React client component, so
// nothing in this file executes and there is no risk of a behaviour running
// twice. Kept as a tombstone so the previous owners stay traceable:
//
//   lazyBackgroundVideos() + heroVideoVisibility()
//     → components/BackgroundVideos.tsx
//   anchorNavFocus()
//     → components/AnchorNavFocus.tsx
//   Encryption Lock Logic (and the About typing it starts)
//     → components/EncryptionLock.tsx
//   Hero intro (window.startHeroIntro / the 'preloader:done' listener)
//     → components/TypingEffects.tsx
//   Optimized Unified Scroll Handler (active-section highlight, #homeArrow,
//   progress circle)
//     → components/ScrollEffects.tsx
//   Reveal Animation (Single Observer) + initMain()
//     → components/RevealObserver.tsx
//   Smooth Scrolling
//     → components/SmoothScroll.tsx
//   Experience/Qualification glow cards, Lottie and card-column stagger
//     → components/GlowEffects.tsx
//   setupTypingEffect / roles / aboutRoles
//     → components/typing-effect.ts
//   Tech-Stack icon entrance (staggerSkillIcons)
//     → components/TechStackSection.tsx
//   Projects renderer
//     → components/ProjectsSection.tsx
//   Mobile menu toggle + header scrolled state
//     → components/Navbar.tsx (sole owner of the `scrolled` class)
//
// Nothing loads this file any more: app/layout.tsx no longer emits a <script>
// tag for it, so it is never even requested. See the migration notes in
// app/page.tsx.
