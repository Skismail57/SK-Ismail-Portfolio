// The deferred background videos (lazyBackgroundVideos) and the hero-video
// visibility handler were removed from here and now live in
// components/BackgroundVideos.tsx.

// The anchor-focus behaviour (anchorNavFocus) was removed from here and now
// lives in components/AnchorNavFocus.tsx.

// The encryption-lock state machine (and the About typing it starts) was removed
// from here and now lives in components/EncryptionLock.tsx.

// The hero typing intro (window.startHeroIntro and the 'preloader:done'
// listener) was removed from here and now lives in components/TypingEffects.tsx.

// ===== Optimized Unified Scroll Handler =====
(function() {
  const nav = document.querySelector("nav");
  const progressBar = document.querySelector('.progress-bar');
  const scrollPercentage = document.querySelector('.scroll-percentage');
  const homeArrow = document.getElementById('homeArrow');
  const navLinks = document.querySelectorAll('nav ul li a');
  const sections = document.querySelectorAll('section');

  if (progressBar) {
    const circumference = 201.06; // 2 * PI * 32
    progressBar.style.strokeDasharray = `${circumference} ${circumference}`;
    progressBar.style.strokeDashoffset = circumference;
  }

  function setProgress(percent) {
    if (!progressBar) return;
    const circumference = 201.06;
    const offset = circumference - (percent / 100) * circumference;
    progressBar.style.strokeDashoffset = offset;
    if (scrollPercentage) scrollPercentage.textContent = Math.round(percent);
  }

  function getAnyScrollY() {
    return window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
  }

  let ticking = false;
  function update() {
    const scrollY = getAnyScrollY();
    const windowHeight = window.innerHeight;
    const docHeight = document.documentElement.scrollHeight - windowHeight;
    const scrollPercent = docHeight > 0 ? (scrollY / docHeight) * 100 : 0;

    // 1. Navbar Scrolled State
    if (nav) {
      if (scrollY > 50) nav.classList.add("scrolled");
      else nav.classList.remove("scrolled");
    }

    // 2. Active Section Highlight
    let current = '';
    sections.forEach(section => {
      // Skip about section if it's locked (content hidden)
      if (section.id === 'about') {
        const aboutContent = document.getElementById('aboutContent');
        const encryptionLock = document.getElementById('encryptionLock');
        const lockSvg = document.getElementById('lockSvg');
        // Check if content is hidden (locked state)
        if (aboutContent && aboutContent.classList.contains('hidden') && encryptionLock && !encryptionLock.classList.contains('unlocked') && lockSvg && !lockSvg.classList.contains('unlocked')) {
          return;
        }
      }

      const sectionTop = section.offsetTop - 200;
      const sectionHeight = section.clientHeight;
      if (scrollY >= sectionTop && scrollY < sectionTop + sectionHeight) {
        current = section.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === '#' + current);
    });

    // 3. Scroll UI Visibility
    if (homeArrow) {
      if (scrollY > 300) homeArrow.classList.add('visible');
      else homeArrow.classList.remove('visible');
    }

    // 4. Progress Circle
    setProgress(scrollPercent);

    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });

  if (homeArrow) {
    homeArrow.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  update();
})();

// The Experience/Qualification glow cards, isometric Lottie illustrations and
// card-column stagger were removed from here and now live in
// components/GlowEffects.tsx.

// The typing effects (setupTypingEffect, roles, aboutRoles) were removed from
// here: the hero role and the About role now type through
// components/typing-effect.ts, driven by components/TypingEffects.tsx and
// components/EncryptionLock.tsx.

// ===== Reveal Animation (Single Observer) =====
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    // A target taller than the viewport can never show 15% of itself at once, so
    // on a phone the tall sections (Projects is several screens high) would never
    // pass the threshold and would stay hidden until the safety fallback fired.
    // Require 15% only while 15% is actually reachable, otherwise reveal as soon
    // as a comfortable part of it is on screen. Short targets are unaffected, so
    // the desktop timing is unchanged.
    const height = entry.boundingClientRect.height || 1;
    const needed = Math.min(0.15, (window.innerHeight * 0.6) / height);
    if (entry.intersectionRatio >= needed) {
      entry.target.classList.add('revealed', 'visible');
    }
  });
}, { threshold: [0, 0.05, 0.1, 0.15], rootMargin: '0px 0px -40px 0px' });

// The Tech-Stack icon entrance (staggerSkillIcons) was removed from here and
// now lives in components/TechStackSection.tsx.

// The projects renderer was removed from here and now lives in
// components/ProjectsSection.tsx.

// ===== Main Initialization =====
function initMain() {
  // The home role typing effect is started by components/TypingEffects.tsx once
  // the preloader has handed the page over.

  const aboutObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        // Observer removed typing effect trigger - now handled by lock unlock
        aboutObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  const aboutSection = document.getElementById('about');
  if (aboutSection) aboutObserver.observe(aboutSection);

  // The Tech-Stack icons are driven by their own staggered entrance
  // (components/TechStackSection.tsx), so they are not part of the generic
  // reveal set below.
  const animatable = document.querySelectorAll('section, .skill-card, .gallery-item');
  animatable.forEach(el => revealObserver.observe(el));

  // Safety fallback for all reveals (especially for file:// protocol)
  setTimeout(() => {
    animatable.forEach(el => {
      if (!el.classList.contains('revealed') && !el.classList.contains('visible')) {
        el.classList.add('revealed', 'visible');
      }
    });
  }, 3000);
}

// The Next.js build loads script.js after hydration, when DOMContentLoaded has
// already fired, so run the init straight away in that case; keep the listener
// for the original deferred-script path.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMain);
} else {
  initMain();
}

// ===== Smooth Scrolling =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) target.scrollIntoView({ behavior: 'smooth' });
  });
});

// The projects renderer (cards, category filters, search, the shared-card-height
// fit, the /api/projects refresh and the demo modal) now lives in
// components/ProjectsSection.tsx, so nothing project-related is left here.
