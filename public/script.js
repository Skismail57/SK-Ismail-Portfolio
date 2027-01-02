// The deferred background videos (lazyBackgroundVideos) and the hero-video
// visibility handler were removed from here and now live in
// components/BackgroundVideos.tsx.

// ===== Anchor navigation focus =====
// In-page jumps keep keyboard and screen-reader users oriented by moving focus to
// the destination heading. `preventScroll` stops this from fighting the browser's
// own scroll-to-anchor (or the CSS `scroll-padding-top` offset).
(function anchorNavFocus() {
  document.addEventListener('click', function (e) {
    const link = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!link || link.target === '_blank') return;
    const id = (link.getAttribute('href') || '').slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    const focusTarget = target.querySelector('h1, h2, .section-title') || target;
    if (!focusTarget.hasAttribute('tabindex')) focusTarget.setAttribute('tabindex', '-1');
    focusWhenInView(focusTarget, link);
  });

  // The page scrolls smoothly (`html { scroll-behavior: smooth }`), so the heading
  // is still off-screen when this handler returns — and a browser silently ignores
  // `focus()` on an element outside the viewport, no matter how it is called. Focus
  // is therefore applied once the scroll has carried the heading into view.
  function focusWhenInView(el, link) {
    const height = window.innerHeight || document.documentElement.clientHeight;
    const deadline = performance.now() + 2500;

    (function attempt() {
      const active = document.activeElement;
      // Give up if the user has moved focus somewhere meaningful in the meantime.
      if (active && active !== document.body && active !== link && active !== el) return;

      const rect = el.getBoundingClientRect();
      if (rect.top < height && rect.bottom > 0) {
        try { el.focus({ preventScroll: true }); } catch (err) { el.focus(); }
        if (document.activeElement === el) return;
      }
      if (performance.now() < deadline) requestAnimationFrame(attempt);
    })();
  }
})();

// ===== Encryption Lock Logic =====
(function () {
  const encryptionLock = document.getElementById('encryptionLock');
  const lockSvg = document.getElementById('lockSvg');
  const aboutContent = document.getElementById('aboutContent');
  const aboutEncryption = document.getElementById('aboutEncryption');

  // Always start with locked state (no localStorage persistence)
  // This ensures lock is always shown on refresh
  if (aboutContent) {
    aboutContent.classList.add('hidden');
    aboutContent.classList.remove('visible');
    // Ensure content is not taking space
    aboutContent.style.display = 'none';
  }
  if (encryptionLock) {
    encryptionLock.classList.remove('unlocked');
    encryptionLock.style.display = 'flex';
  }
  if (lockSvg) {
    lockSvg.classList.remove('unlocked');
  }
  if (aboutEncryption) {
    aboutEncryption.classList.remove('hidden');
    const video = aboutEncryption.querySelector('video');
    // The video is hidden by CSS below 768px; starting it there would download a
    // file the visitor never sees, so only play it where it is actually rendered.
    if (video && getComputedStyle(video).display !== 'none') {
      video.dataset.bgActive = '1';
      video.currentTime = 0;
      video.play().catch(e => console.log("Video play blocked by browser:", e));
    }
  }

  // Lock click handler
  if (encryptionLock && lockSvg) {
    encryptionLock.addEventListener('click', () => {
      // Animate lock unlock (SVG fallback opens the shackle). When the WebGL
      // lock is live, three-scenes.js exposes __lock3DUnlock(), plays the real
      // 3D physics throw and returns how long to wait before revealing content.
      lockSvg.classList.add('unlocked');

      const three3dDuration = typeof window.__lock3DUnlock === 'function'
        ? window.__lock3DUnlock()
        : 0;
      const wait = three3dDuration > 0 ? three3dDuration : 1000;

      // Wait for unlock animation to complete
      setTimeout(() => {
        // Hide lock and encryption video
        encryptionLock.classList.add('unlocked');
        encryptionLock.style.display = 'none';

        if (aboutEncryption) {
          aboutEncryption.classList.add('hidden');
        }

        // Show about content
        if (aboutContent) {
          aboutContent.style.display = 'block';
          // Force reflow
          aboutContent.offsetHeight;
          aboutContent.classList.remove('hidden');
          aboutContent.classList.add('visible');
          // Start typing effect only after unlocking
          setupTypingEffect("#about .animated-role", aboutRoles);
        }
      }, wait);
    });
  }
})();

// ===== Hero intro =====
// The slide-in itself is pure CSS (see HERO SLIDE INTRO in style.css). This only
// starts the typed role once the loader has handed the page over.
(function () {
  var started = false;
  function start() {
    if (started) return;
    started = true;
    setupTypingEffect('#home .animated-role', roles, 120, 80, 1500, 1300);
  }
  window.startHeroIntro = start;
  // Fallback if the loader never signals.
  window.addEventListener('load', function () { window.setTimeout(start, 12000); });
})();

// ===== Start the hero intro when the loader finishes =====
// The new loader (preloader.js) dispatches 'preloader:done' after it has faded
// out, so the hero flip intro never plays behind it. startHeroIntro() is
// idempotent, and the hero-intro module above also has its own safety fallback.
document.addEventListener('preloader:done', function () {
  if (typeof window.startHeroIntro === 'function') window.startHeroIntro();
});

// The Experience/Qualification glow cards, isometric Lottie illustrations and
// card-column stagger were removed from here and now live in
// components/GlowEffects.tsx.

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

// ===== Typing Effects =====
const roles = ["Full Stack Web Developer", "Python Backend Developer"];
const aboutRoles = ["Full Stack Web Developer", "Python Backend Developer"];

function setupTypingEffect(elementSelector, roleList, forwardSpeed = 120, backwardSpeed = 80, pause = 1500, startDelay = 0) {
  const element = document.querySelector(elementSelector);
  if (!element) return;

  let index = 0;
  let charIndex = 0;
  let typingForward = true;
  let timeoutId = null;

  function type() {
    const current = roleList[index];
    if (typingForward) {
      charIndex++;
      if (charIndex > current.length) {
        typingForward = false;
        timeoutId = setTimeout(type, pause);
        return;
      }
    } else {
      charIndex--;
      if (charIndex === 0) {
        typingForward = true;
        index = (index + 1) % roleList.length;
      }
    }
    element.textContent = current.substring(0, charIndex);
    timeoutId = setTimeout(type, typingForward ? forwardSpeed : backwardSpeed);
  }
  timeoutId = setTimeout(type, startDelay);
}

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

// The staggered card reveal for the Experience and Qualification card columns
// (staggerCardColumns) now lives in components/GlowEffects.tsx.

// The Tech-Stack icon entrance (staggerSkillIcons) was removed from here and
// now lives in components/TechStackSection.tsx.

// The projects renderer was removed from here and now lives in
// components/ProjectsSection.tsx.

// ===== Main Initialization =====
function initMain() {
  // The home role typing effect is started by the hero flip intro
  // (window.startHeroIntro) so it waits for the preloader and the flip.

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