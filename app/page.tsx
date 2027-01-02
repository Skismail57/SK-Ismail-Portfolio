import Navbar from '../components/Navbar';
import AboutSection from '../components/AboutSection';
import ExperienceSection from '../components/ExperienceSection';
import TechStackSection from '../components/TechStackSection';
import SkillsSection from '../components/SkillsSection';
import QualificationSection from '../components/QualificationSection';
import ProjectsSection from '../components/ProjectsSection';
import GallerySection from '../components/GallerySection';
import ContactSection from '../components/ContactSection';
import FooterSection from '../components/FooterSection';
import BackgroundVideos from '../components/BackgroundVideos';
import GlowEffects from '../components/GlowEffects';
import TypingEffects from '../components/TypingEffects';
import Preloader from '../components/Preloader';
import EncryptionLock from '../components/EncryptionLock';
import AnchorNavFocus from '../components/AnchorNavFocus';
import ScrollEffects from '../components/ScrollEffects';
import RevealObserver from '../components/RevealObserver';
import SmoothScroll from '../components/SmoothScroll';
import TiltEffects from '../components/TiltEffects';
import Gallery3DEffects from '../components/Gallery3DEffects';
import ProjectCoverEffects from '../components/ProjectCoverEffects';
import ContactAvatarTilt from '../components/ContactAvatarTilt';
import ContactParticles from '../components/ContactParticles';
import ThreeScenes from '../components/ThreeScenes';
import AboutReadMore from '../components/AboutReadMore';
import ProjectsChips from '../components/ProjectsChips';
import RumBeacon from '../components/RumBeacon';
import ServiceWorkerRegistration from '../components/ServiceWorkerRegistration';

// The single-page route, assembled in the exact DOM order of the original
// index.html: header → hero → About → Experience → Tech-Stack → My Skills →
// Qualification → Projects → Gallery → Contact → footer, then the two global
// floating widgets (scroll-progress ring and back-to-top arrow). Every section
// is a markup-only port; the galaxy layer lives in app/layout.tsx and every 3D
// behaviour now runs as a React client component (public/three-d-effects.js is a
// no-op tombstone).
// ProjectsSection, GallerySection, TechStackSection and ContactSection are the
// client components: they own the projects renderer, the gallery, the tech-icon
// entrance/tooltips and the contact form. BackgroundVideos owns the deferred
// background clips and the hero clip; GlowEffects owns the Experience/
// Qualification glow, Lottie and stagger; TypingEffects owns the hero typewriter;
// Preloader owns the full-screen loader;
// EncryptionLock owns the About lock; AnchorNavFocus owns in-page focus;
// ScrollEffects owns the scroll-progress ring, the back-to-top arrow and the
// active-section highlight; RevealObserver owns the reveal animations;
// SmoothScroll owns in-page smooth scrolling; TiltEffects owns the hero-name and
// skills-card 3D tilt; Gallery3DEffects owns the gallery coverflow carousel;
// ProjectCoverEffects owns the Projects cover parallax; ContactAvatarTilt owns
// the Contact avatar tilt; ContactParticles owns the Contact message-particle
// burst (window.__contactBurst); ThreeScenes owns the WebGL 3D layer (the About
// lock hook and the Contact hologram); AboutReadMore owns the phone "Read more"
// toggle; ProjectsChips owns the "+N" chip and sticky-stack fit; RumBeacon owns
// the /api/rum Core Web Vitals beacon; ServiceWorkerRegistration registers
// /sw.js in production.
export default function Page() {
  return (
    <>
      <Navbar />

      {/* Home Section */}
      <section id="home" className="hero">
        {/* Galaxy / black-hole background video. blackhole.webm is 3840x2160, far
            beyond what a phone can decode at 30fps, so small screens take the
            1280x720 re-encode instead. It ships with preload="none" and no
            autoplay because a 4K full-viewport layer is the single heaviest thing
            on the page; BackgroundVideos starts it once the hero is on screen. */}
        <video className="hero-galaxy" muted loop playsInline preload="none" aria-hidden="true">
          <source media="(max-width: 1023px)" src="/videos/blackhole-sm.webm" type="video/webm" />
          <source src="/videos/blackhole.webm" type="video/webm" />
        </video>

        {/* Hero artwork: one portfolio, two photos, picked by the browser from the
            viewport width — no JavaScript and no second page involved.
              >= 1024px → the upper-body crop, pinned to the bottom-right corner.
              <  1024px → the whole photo, desk and legs included. */}
        <div className="hero-bg-image">
          <picture>
            <source
              media="(min-width: 1024px)"
              type="image/webp"
              srcSet="/images/hero-desktop.webp"
              width="1528"
              height="1252"
            />
            <source media="(min-width: 1024px)" srcSet="/images/hero-desktop.png" width="1528" height="1252" />
            <source type="image/webp" srcSet="/images/bg-hero.webp" />
            <img
              src="/images/bg-hero.png"
              alt="S K Ismail working at a desk"
              fetchPriority="high"
              decoding="async"
              width="1664"
              height="2496"
            />
          </picture>
        </div>

        {/* Hero Text Content */}
        <div className="hero-text-container">
          <p className="hero-greeting">Hello, I am</p>
          <h1 className="hero-name">S K Ismail</h1>
          <h3 className="hero-role">
            <span className="hero-role-prefix">And I am a</span>{' '}
            <span className="animated-role" aria-live="polite"></span>
          </h3>
          <p className="hero-description">
            I build fast, secure web applications with Python and Django, from clean user interfaces to
            powerful backend APIs, and add smart AI features when needed.
          </p>
          <div className="hero-buttons">
            <a href="#contact" className="btn btn--primary">
              <img
                className="hero-btn-icon"
                src="/icons/nav/paper-plane.png"
                alt=""
                width="20"
                height="13"
                decoding="async"
              />{' '}
              Contact Me
            </a>
            <a href="#projects" className="btn btn--secondary">
              <i className="fas fa-layer-group" aria-hidden="true"></i> View My Work
            </a>
            <a
              href="/resume/S_K_Ismail_Resume.pdf"
              download="S_K_Ismail_Resume.pdf"
              className="btn btn--secondary"
              aria-label="Download S K Ismail resume as PDF"
            >
              <i className="fas fa-download" aria-hidden="true"></i> Resume
            </a>
          </div>
          <div className="hero-meta" style={{ opacity: 0, animation: 'fadeInUp 1s ease-out 1.55s forwards' }}>
            <span className="hero-meta__location">
              <img
                className="hero-meta__icon"
                src="/icons/nav/map-pin.png"
                alt=""
                width="18"
                height="18"
                decoding="async"
              />{' '}
              Bengaluru, India
            </span>
            <a
              className="hero-meta__link"
              href="https://github.com/Skismail57"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                className="hero-meta__icon"
                src="/icons/nav/github.png"
                alt=""
                width="18"
                height="18"
                decoding="async"
              />{' '}
              GitHub
            </a>
            <a
              className="hero-meta__link"
              href="https://www.linkedin.com/in/s-k-ismail-b5ba942b7"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                className="hero-meta__icon"
                src="/icons/nav/linkedin.png"
                alt=""
                width="18"
                height="18"
                decoding="async"
              />{' '}
              LinkedIn
            </a>
          </div>
        </div>

        {/* Availability status chip. A direct child of the hero (not of the text
            column) so the same markup serves both layouts: absolutely anchored to
            the hero's top-right on desktop, and re-ordered into the stacked
            text → image → chip → cue flow by the <=1023px rules. */}
        <a className="hero-availability" href="#contact" aria-label="Open to full-time roles. Contact me">
          <span className="hero-availability__dot" aria-hidden="true"></span>
          <span>Open to full-time roles</span>
          <i className="fas fa-arrow-up-right-from-square" aria-hidden="true"></i>
        </a>

        <a className="hero-scroll-cue" href="#about" aria-label="Scroll down to About">
          <span className="hero-scroll-cue__label">Scroll</span>
          <span className="hero-scroll-cue__track" aria-hidden="true"></span>
        </a>
      </section>

      <AboutSection />
      <ExperienceSection />
      <TechStackSection />
      <SkillsSection />
      <QualificationSection />
      <ProjectsSection />
      <GallerySection />
      <ContactSection />
      <FooterSection />

      {/* Circular Progress Indicator - Global (Outside all sections) */}
      <div className="progress-circle">
        <svg width="70" height="70" viewBox="0 0 70 70">
          <circle cx="35" cy="35" r="32" className="progress-bar" />
        </svg>
        <div className="progress-text">
          <span className="scroll-percentage">0</span>
        </div>
      </div>

      {/* Home Arrow / Back to Top */}
      <a href="#home" className="home-arrow" id="homeArrow" aria-label="Back to Top">
        <i className="fas fa-arrow-up"></i>
      </a>

      {/* Page-wide behaviour: fetches and plays the deferred background clips
          (About / Technical Skills / Tech-Stack) and the hero clip. Renders
          nothing of its own. */}
      <BackgroundVideos />

      {/* Page-wide behaviour: the pointer-tracked glow, the isometric Lottie
          illustrations and the card-column stagger of the Experience and
          Qualification sections. Renders nothing of its own. */}
      <GlowEffects />

      {/* Page-wide behaviour: the hero role typewriter, started when the loader
          dispatches 'preloader:done'. Renders nothing of its own. */}
      <TypingEffects />

      {/* Page-wide behaviour: the full-screen loader. Owns the #preloader DOM and
          hands the page over by dispatching 'preloader:done'. Renders nothing of
          its own. */}
      <Preloader />

      {/* Page-wide behaviour: focus management for in-page `#` navigation.
          Renders nothing of its own. */}
      <AnchorNavFocus />

      {/* About section behaviour: the encryption lock that gates #aboutContent
          and starts its typewriter on unlock. Renders nothing of its own. */}
      <EncryptionLock />

      {/* Page-wide behaviour: the scroll-progress ring, the back-to-top arrow and
          the active-section highlight. Renders nothing of its own. */}
      <ScrollEffects />

      {/* Page-wide behaviour: the reveal animations for sections, skill cards and
          gallery items. Renders nothing of its own. */}
      <RevealObserver />

      {/* Page-wide behaviour: smooth in-page scrolling for `#` anchors. Renders
          nothing of its own. */}
      <SmoothScroll />

      {/* Page-wide behaviour: the pointer-tracked 3D tilt on the hero name and
          the skills cards. Renders nothing of its own. */}
      <TiltEffects />

      {/* Gallery behaviour: the coverflow carousel layered over the gallery
          items. Mounted after GallerySection so the carousel is set up first,
          matching the original script.js → three-d-effects.js order. Renders
          nothing of its own. */}
      <Gallery3DEffects />

      {/* Projects behaviour: the pointer-tracked 3D parallax on each project
          cover, delegated from #stack so it survives the search/filter
          re-renders. Renders nothing of its own. */}
      <ProjectCoverEffects />

      {/* Contact behaviour: tilts the holographic avatar towards the cursor
          across the left column. Only writes --av-rx/--av-ry; the section's
          3D state class (.contact-3d-on) stays owned by ThreeScenes.
          Renders nothing of its own. */}
      <ContactAvatarTilt />

      {/* Contact behaviour: the message-particle burst released on a successful
          submit. Publishes window.__contactBurst, which ContactSection calls.
          Renders nothing of its own. */}
      <ContactParticles />

      {/* Page-wide behaviour: the WebGL 3D layer (About lock hook + Contact
          hologram). Boots once the browser is idle and fetches the vendored
          Three.js lazily, under the same reduced-motion/WebGL gate as the
          original public/three-scenes.js. Renders nothing of its own. */}
      <ThreeScenes />

      {/* About behaviour: clamps the copy and wires the phone "Read more"
          toggle. Renders nothing of its own. */}
      <AboutReadMore />

      {/* Projects behaviour: the "+N" technology chip and the sticky-stack
          height fit for phones/tablets. Renders nothing of its own. */}
      <ProjectsChips />

      {/* Page-wide behaviour: the Core Web Vitals beacon to /api/rum. Renders
          nothing of its own. */}
      <RumBeacon />

      {/* Registers /sw.js on load in production builds only, matching the
          original conditional. Renders nothing of its own. */}
      {process.env.NODE_ENV === 'production' ? <ServiceWorkerRegistration /> : null}
    </>
  );
}
