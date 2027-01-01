// ===== Decorative background videos are always shown =====
// The hero, About and Tech-Stack clips used to sit behind a capability gate that
// hid them on devices with no GPU headroom, because decoding a full-viewport clip
// could drag integrated graphics to single-digit fps. They are now shown on every
// device by choice. The cost stays bounded without hiding them: each clip has a
// 1280-wide phone re-encode, is fetched lazily and is played only while its
// section is on screen (see lazyBackgroundVideos below).

// ===== Lazy background videos =====
// The About (encryption) and Tech-Stack (cards) background videos are decorative.
// Instead of downloading them on every visit they are only fetched once their
// section approaches the viewport, so mobile never pays for them up front.
// Playback is then tied to visibility: a video that has scrolled out of view is
// paused, because a decoding video keeps a full-frame layer alive and is one of
// the most expensive things a phone can be asked to composit. On touch devices
// the decode is also held back until the scroll gesture has settled, so it can
// never be competing with the compositor mid-swipe.
(function lazyBackgroundVideos() {
  const videos = Array.prototype.slice.call(document.querySelectorAll('.bg-defer-video'));
  if (!videos.length) return;

  // Touch devices take the conservative path: their decode does not begin until
  // the scroll gesture has settled (see below).
  const coarse = window.matchMedia
    ? window.matchMedia('(hover: none), (pointer: coarse)').matches
    : false;

  function activate(video) {
    if (video.dataset.bgActive === '1') return;
    video.dataset.bgActive = '1';
    video.preload = 'auto';
    try { video.load(); } catch (e) { /* ignore */ }
  }

  function play(video) {
    activate(video);
    const played = video.play();
    if (played && played.catch) played.catch(function () { /* autoplay may be blocked */ });
  }

  if (!('IntersectionObserver' in window)) {
    if (window.innerWidth >= 768) videos.forEach(play);
    return;
  }

  // 1. Fetch early: download the clip while its section is still about a screen
  //    away, so the bytes are ready before the visitor arrives. Desktops also
  //    start playing here, exactly as before — they have the headroom to decode
  //    during the scroll.
  const loader = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      activate(entry.target);
      if (!coarse) play(entry.target);
    });
  }, { rootMargin: '300px 0px' });

  // 2. Play/pause on visibility. On a phone the start of playback is held back
  //    until the finger has stopped moving: beginning a full-width decode in the
  //    middle of a swipe is what stalls the compositor and blanks mid-range
  //    Android to a black screen. A short quiet period after the last scroll
  //    event is the signal that it is safe to decode.
  const pending = new Set();
  let settleTimer = 0;

  function flushPending() {
    settleTimer = 0;
    pending.forEach(play);
    pending.clear();
  }

  function schedulePlay(video) {
    pending.add(video);
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(flushPending, 180);
  }

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      const video = entry.target;
      if (entry.isIntersecting) {
        // Desktops resume the moment the clip is back on screen; phones wait
        // for the scroll to settle first.
        if (coarse) schedulePlay(video);
        else play(video);
      } else {
        pending.delete(video);
        if (video.dataset.bgActive === '1' && !video.paused) video.pause();
      }
    });
  }, { threshold: 0.01 });

  if (coarse) {
    window.addEventListener('scroll', function () {
      if (!pending.size) return;
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(flushPending, 180);
    }, { passive: true });
  }

  videos.forEach(function (video) {
    loader.observe(video);
    observer.observe(video);
  });
})();

// ===== Hero video keeps its cost only while the hero is on screen =====
// blackhole.webm is a 4K clip. Left playing it forces a full-viewport 4K video
// layer for the whole page, which is what makes everything below the fold crawl
// on weaker machines. It is only ever seen inside the hero, so it is fetched on
// arrival and paused whenever the hero scrolls out of view.
(function heroVideoVisibility() {
  const hero = document.getElementById('home');
  const video = hero && hero.querySelector('video.hero-galaxy');
  if (!hero || !video) return;

  // The markup ships with preload="none" and no autoplay, so this is what starts
  // the download and the first play.
  video.preload = 'auto';

  if (!('IntersectionObserver' in window)) {
    const played = video.play();
    if (played && played.catch) played.catch(function () { /* autoplay may be blocked */ });
    return;
  }

  new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        const played = video.play();
        if (played && played.catch) played.catch(function () { /* autoplay may be blocked */ });
      } else if (!video.paused) {
        video.pause();
      }
    });
  }, { threshold: 0 }).observe(hero);
})();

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

// ===== Experience + Qualification: pointer-tracked glow cards and 3D Lottie =====
// Ported from the reference project (app/components/helper/glow-card.jsx and
// animation-lottie.jsx). The glow is written to the custom properties style.css
// reads (--active / --start, with --spread/--blur coming from CSS), and each
// section's isometric illustration is the vendored bodymovin SVG renderer fed by
// a global Lottie document (assets/lottie/*.js) so nothing is fetched over XHR —
// both sections therefore also work from file://.
(function () {
  var reduce = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 1. Glow cards (reference glow-card.jsx UPDATE) ---- */
  var CARDS = Array.prototype.slice.call(document.querySelectorAll('.glow-card'));

  if (CARDS.length && !reduce) {
    // `proximity` is how far outside a card the pointer still lights it, and
    // `opacity` is the resting value — kept at the .glow-card default so the
    // border keeps its faint sheen when the pointer is elsewhere.
    var CONFIG = { proximity: 40, opacity: 0.15 };

    var UPDATE = function (event) {
      if (!event) return;
      for (var i = 0; i < CARDS.length; i++) {
        var card = CARDS[i];
        var b = card.getBoundingClientRect();
        // Skip a card with a zero box so an unrendered section does not burn a
        // layout read per card per frame.
        if (!b.width && !b.height) continue;

        if (event.x > b.left - CONFIG.proximity &&
            event.x < b.left + b.width + CONFIG.proximity &&
            event.y > b.top - CONFIG.proximity &&
            event.y < b.top + b.height + CONFIG.proximity) {
          card.style.setProperty('--active', 1);
        } else {
          card.style.setProperty('--active', CONFIG.opacity);
        }

        var cx = b.left + b.width * 0.5;
        var cy = b.top + b.height * 0.5;
        var angle = (Math.atan2(event.y - cy, event.x - cx) * 180) / Math.PI;
        if (angle < 0) angle += 360;
        card.style.setProperty('--start', angle + 90);
      }
    };

    document.body.addEventListener('pointermove', UPDATE, { passive: true });
  }

  /* ---- 2. Lottie illustrations (reference animation-lottie.jsx) ----
     `data-lottie` names the global that holds that section's animation. The
     library plus the two illustration documents add up to ~830 KB, so they are
     no longer part of the initial download: they are injected the first time one
     of these sections approaches the viewport, then each animation is built the
     same way as before. */
  var LOTTIE_SOURCES = {
    study: 'STUDY_LOTTIE',
    experience: 'EXPERIENCE_LOTTIE'
  };

  /* The vendored canvas build first, then its two documents. `async = false`
     makes dynamically inserted scripts run in insertion order, so the library is
     always ready before the data files are read. A failed file still resolves,
     so one missing illustration can never wedge the other. */
  var LOTTIE_ASSETS = [
    'vendor/lottie.min.js',
    'assets/lottie/study.js',
    'assets/lottie/experience.js'
  ];
  var lottieLoading = null;

  function loadLottie() {
    if (lottieLoading) return lottieLoading;
    lottieLoading = Promise.all(LOTTIE_ASSETS.map(function (src) {
      return new Promise(function (resolve) {
        var s = document.createElement('script');
        s.src = src;
        s.async = false;
        s.onload = resolve;
        s.onerror = resolve;
        document.head.appendChild(s);
      });
    }));
    return lottieLoading;
  }

  Array.prototype.slice
    .call(document.querySelectorAll('.q-lottie[data-lottie]'))
    .forEach(function (node) {
      if (node.dataset.lottieReady) return;

      var globalName = LOTTIE_SOURCES[node.getAttribute('data-lottie')];
      if (!globalName) return;

      // The illustrations are drawn to a canvas rather than as SVG. The SVG
      // renderer builds each one as a large DOM subtree (the Qualification one
      // alone is well over a thousand nodes) and rewrites those nodes' attributes
      // on every frame, which is enough to stall a phone. The canvas renderer
      // paints the identical artwork into a single element at a fraction of the
      // cost. Build each one the first time its section approaches the viewport,
      // then keep it in sync with visibility.
      function build() {
        if (node.dataset.lottieReady) return;
        var animationData = window[globalName];
        if (!window.lottie || !animationData) return;
        node.dataset.lottieReady = '1';
        node.lottieAnimation = window.lottie.loadAnimation({
          container: node,
          renderer: 'canvas',
          loop: !reduce,
          // Reduced motion holds the first frame: the illustration stays as the
          // column's visual identity without the loop.
          autoplay: !reduce,
          animationData: animationData,
          rendererSettings: {
            preserveAspectRatio: 'xMidYMid meet'
          }
        });
      }

      function start() {
        loadLottie().then(build);
      }

      if (!('IntersectionObserver' in window)) { start(); return; }

      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            start();
            if (!reduce && node.lottieAnimation) node.lottieAnimation.play();
          } else if (!reduce && node.lottieAnimation) {
            node.lottieAnimation.pause();
          }
        });
      }, { rootMargin: '200px 0px' }).observe(node);
    });
})();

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

// ===== Staggered card reveal (Experience and Qualification) =====
// The right-hand card columns reveal one card after another as each column
// scrolls into view. The hidden state lives in style.css under `.q-stagger`,
// which is only added here — so with JavaScript off, or when the visitor asked
// for reduced motion, the cards simply render as normal.
(function staggerCardColumns() {
  const lists = document.querySelectorAll('#experience .q-list, #qualification .q-list');
  if (!lists.length) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  const pending = Array.prototype.slice.call(lists);

  // The cards live inside a section that starts out `visibility: hidden` (the
  // section-level reveal in style.css). If the column animated before that
  // reveal landed, the whole one-after-another entrance would play behind an
  // invisible container and the visitor would only ever see the cards already
  // in place. So the stagger is held back until the section is actually shown.
  function play(list) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { list.classList.add('q-stagger-in'); });
    });
  }

  function whenSectionShown(list, run) {
    const section = list.closest('section');
    const shown = function (el) {
      return !el || el.classList.contains('revealed') || el.classList.contains('visible');
    };
    if (shown(section)) { run(); return; }
    const watcher = new MutationObserver(function () {
      if (shown(section)) { watcher.disconnect(); run(); }
    });
    watcher.observe(section, { attributes: true, attributeFilter: ['class'] });
  }

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      whenSectionShown(entry.target, function () { play(entry.target); });
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

  pending.forEach(function (list) {
    list.classList.add('q-stagger');
    observer.observe(list);
  });

  // Safety net: if the observer never fires (file:// quirks), reveal any column
  // that is actually on screen so the cards can never stay hidden.
  window.setTimeout(function () {
    pending.forEach(function (list) {
      if (list.classList.contains('q-stagger-in')) return;
      const rect = list.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        whenSectionShown(list, function () { play(list); });
      }
    });
  }, 3000);
})();

// ===== Staggered entrance for the technology skill icons (Tech Stack) =====
// The icon grid eases its icons in one after another the first time it comes
// into view (or straight away on load, when it is already on screen). The
// hidden state lives in style.css under `.skills-stagger`, which is only added
// here — so with JavaScript off, or when the visitor asked for reduced motion,
// the icons simply render as normal.
(function staggerSkillIcons() {
  const grids = document.querySelectorAll('#tech-stack .skills-grid-container');
  if (!grids.length) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  const pending = Array.prototype.slice.call(grids);

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('skills-stagger-in');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

  pending.forEach(function (grid) {
    grid.classList.add('skills-stagger');
    observer.observe(grid);
  });

  // Safety net: if the observer never fires (file:// quirks), reveal any grid
  // that is actually on screen so the icons can never stay hidden.
  window.setTimeout(function () {
    pending.forEach(function (grid) {
      if (grid.classList.contains('skills-stagger-in')) return;
      const rect = grid.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) grid.classList.add('skills-stagger-in');
    });
  }, 3000);
})();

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

  // Skill icons are driven by their own staggered entrance (staggerSkillIcons),
  // so they are not part of the generic reveal set below.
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

  // Skill Icon Tooltip Toggle
  const skillIconBoxes = document.querySelectorAll('.skill-icon-box');
  console.log('Skill icon boxes found:', skillIconBoxes.length);

  skillIconBoxes.forEach(box => {
    box.addEventListener('click', (e) => {
      e.stopPropagation();
      console.log('Icon clicked:', box.getAttribute('title'));
      // Remove show-tooltip from all other boxes
      skillIconBoxes.forEach(otherBox => {
        if (otherBox !== box) {
          otherBox.classList.remove('show-tooltip');
        }
      });
      // Toggle show-tooltip on clicked box
      box.classList.toggle('show-tooltip');
      console.log('Tooltip classes:', box.classList);
    });
  });

  // Hide tooltip when clicking outside
  document.addEventListener('click', () => {
    skillIconBoxes.forEach(box => {
      box.classList.remove('show-tooltip');
    });
  });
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