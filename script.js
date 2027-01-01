// ===== Theme =====
// Space theme only — no light mode, no toggle.
localStorage.removeItem('theme');
localStorage.removeItem('colorTheme');
document.body.classList.add('dark-mode');

// ===== Mobile Menu Toggle =====
function syncMenuState(open) {
  const toggle = document.getElementById('menuToggle');
  if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  // Drives the dimmed backdrop + frosted panel visibility (see style.css).
  document.body.classList.toggle('nav-open', !!open);
}

function toggleMenu(force) {
  const navLinks = document.getElementById('nav-links');
  if (!navLinks) return;
  const open = typeof force === 'boolean' ? force : !navLinks.classList.contains('show');
  navLinks.classList.toggle('show', open);
  syncMenuState(open);
}

(function initMobileNav() {
  const navLinks = document.getElementById('nav-links');
  const menuIcon = document.getElementById('menuToggle') || document.querySelector('.menu-icon');
  if (!navLinks) return;

  function closeMobileMenu(restoreFocus) {
    if (!navLinks.classList.contains('show')) return;
    navLinks.classList.remove('show');
    syncMenuState(false);
    if (restoreFocus && menuIcon) {
      try { menuIcon.focus({ preventScroll: true }); } catch (e) { menuIcon.focus(); }
    }
  }

  navLinks.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () { closeMobileMenu(false); });
  });

  document.addEventListener('click', function (e) {
    if (!navLinks.classList.contains('show')) return;
    if (navLinks.contains(e.target) || (menuIcon && menuIcon.contains(e.target))) return;
    closeMobileMenu(false);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeMobileMenu(true);
  });

  // Tapping the dimmed backdrop behind the panel closes the menu.
  const overlay = document.getElementById('navOverlay');
  if (overlay) overlay.addEventListener('click', function () { closeMobileMenu(true); });

  // After the toggle opens the menu, move focus into it so keyboard users can
  // tab straight through the links. (The button is a native <button>, so
  // Enter/Space already fire `click` — no extra keydown handler needed.)
  if (menuIcon) {
    menuIcon.addEventListener('click', function () {
      if (!navLinks.classList.contains('show')) return;
      const first = navLinks.querySelector('a');
      if (!first) return;
      requestAnimationFrame(function () {
        try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); }
      });
    });
  }
})();

// ===== Header scrolled state =====
// Once the page moves past the hero the header gets a mostly-solid background
// and a thin border (in place of an always-on blur) so the page can't show
// through it. Only the class is toggled here; all the styling lives in style.css.
(function headerScrollState() {
  const nav = document.querySelector('.navbar');
  if (!nav) return;
  function update() {
    nav.classList.toggle('scrolled', window.scrollY > 20);
  }
  update();
  window.addEventListener('scroll', update, { passive: true });
})();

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
  // Fallback if the loader never signals. Under the Next.js build the load
  // event has already fired, so the timer is armed straight away in that case.
  if (document.readyState === 'complete') {
    window.setTimeout(start, 12000);
  } else {
    window.addEventListener('load', function () { window.setTimeout(start, 12000); });
  }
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

// Projects section removed from here and moved to the end of file to ensure rendering.


// ===== Gallery Logic (Consolidated) =====
function initGallery() {
  const track = document.getElementById('galleryTrack');
  const items = document.querySelectorAll('.gallery-item');
  const prevBtn = document.getElementById('galleryPrev');
  const nextBtn = document.getElementById('galleryNext');
  const autoplayBtn = document.getElementById('galleryAutoplay');
  const dotsContainer = document.getElementById('galleryDots');

  if (!track || items.length === 0) return;

  let current = Math.min(1, items.length - 1);
  let categoryFilter = 'all';
  let autoplay;

  function getVisibleItems() {
    return Array.from(items).filter(item => !item.classList.contains('hidden'));
  }

  function updateGallery() {
    const visibleItems = getVisibleItems();
    if (!visibleItems.length) {
      track.style.transform = 'translateX(0)';
      updateDots();
      return;
    }

    current = ((current % visibleItems.length) + visibleItems.length) % visibleItems.length;
    const activeItem = visibleItems[current];
    const viewport = document.getElementById('scrollGallery');
    const viewportCenter = viewport ? viewport.clientWidth / 2 : activeItem.offsetWidth / 2;
    const itemCenter = track.offsetLeft + activeItem.offsetLeft + activeItem.offsetWidth / 2;
    track.style.transform = `translateX(${viewportCenter - itemCenter}px)`;
    updateDots();
  }

  function next() {
    const visibleCount = getVisibleItems().length;
    if (!visibleCount) return;
    current = (current + 1) % visibleCount;
    updateGallery();
  }

  function prev() {
    const visibleCount = getVisibleItems().length;
    if (!visibleCount) return;
    current = (current - 1 + visibleCount) % visibleCount;
    updateGallery();
  }

  function goToSlide(index) {
    current = index;
    updateGallery();
  }

  function createDots() {
    if (!dotsContainer) return;
    dotsContainer.innerHTML = '';
    const visibleCount = getVisibleItems().length;
    for (let i = 0; i < visibleCount; i++) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'gallery-dot' + (i === current ? ' active' : '');
      dot.setAttribute('aria-label', `Show certificate ${i + 1} of ${visibleCount}`);
      dot.addEventListener('click', () => goToSlide(i));
      dotsContainer.appendChild(dot);
    }
  }

  function updateDots() {
    if (!dotsContainer) return;
    const dots = dotsContainer.querySelectorAll('.gallery-dot');
    dots.forEach((dot, index) => {
      dot.classList.toggle('active', index === current);
    });
  }

  if (nextBtn) nextBtn.addEventListener('click', next);
  if (prevBtn) prevBtn.addEventListener('click', prev);

  // Autoplay toggle button
  if (autoplayBtn) {
    autoplayBtn.addEventListener('click', () => {
      if (autoplay) {
        clearInterval(autoplay);
        autoplay = null;
        autoplayBtn.classList.add('paused');
        autoplayBtn.innerHTML = '<i class="fas fa-play"></i>';
        autoplayBtn.setAttribute('aria-label', 'Play Autoplay');
      } else {
        autoplay = setInterval(next, 5000);
        autoplayBtn.classList.remove('paused');
        autoplayBtn.innerHTML = '<i class="fas fa-pause"></i>';
        autoplayBtn.setAttribute('aria-label', 'Pause Autoplay');
      }
    });
  }

  createDots();
  updateGallery();
  window.addEventListener('resize', updateGallery, { passive: true });

  // Search functionality
  const searchInput = document.getElementById('gallerySearchInput');
  const clearSearchBtn = document.getElementById('clearSearch');

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const searchTerm = searchInput.value.toLowerCase();
      items.forEach(item => {
        const name = item.querySelector('.certificate-name').textContent.toLowerCase();
        const matchesCategory = categoryFilter === 'all' || item.dataset.category === categoryFilter;
        if (matchesCategory && name.includes(searchTerm)) {
          item.classList.remove('hidden');
        } else {
          item.classList.add('hidden');
        }
      });
      current = Math.min(1, getVisibleItems().length - 1);
      createDots();
      updateGallery();
    });
  }

  if (clearSearchBtn) {
    clearSearchBtn.addEventListener('click', () => {
      if (searchInput) {
        searchInput.value = '';
        items.forEach(item => {
          const matchesCategory = categoryFilter === 'all' || item.dataset.category === categoryFilter;
          item.classList.toggle('hidden', !matchesCategory);
        });
        current = Math.min(1, getVisibleItems().length - 1);
        createDots();
        updateGallery();
      }
    });
  }

  // Category filter functionality
  const categoryBtns = document.querySelectorAll('.category-btn');
  categoryBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      categoryFilter = filter;
      const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';

      // Update active button
      categoryBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Filter items
      items.forEach(item => {
        const category = item.dataset.category;
        const name = item.querySelector('.certificate-name').textContent.toLowerCase();
        const matchesCategory = filter === 'all' || category === filter;
        item.classList.toggle('hidden', !matchesCategory || !name.includes(searchTerm));
      });

      current = Math.min(1, getVisibleItems().length - 1);
      createDots();
      updateGallery();
    });
  });

  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    // Only handle if not typing in search input
    if (document.activeElement === searchInput) return;

    const visibleItems = Array.from(items).filter(item => !item.classList.contains('hidden'));

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      next();
    } else if (e.key === ' ' || e.key === 'Space') {
      e.preventDefault();
      // Toggle autoplay
      if (autoplay) {
        clearInterval(autoplay);
        autoplay = null;
      } else {
        autoplay = setInterval(next, 5000);
      }
    }
  });

  // Touch/swipe support for mobile
  let touchStartX = 0;
  let touchEndX = 0;

  track.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  track.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
  }, { passive: true });

  function handleSwipe() {
    const swipeThreshold = 50;
    const diff = touchStartX - touchEndX;

    if (Math.abs(diff) > swipeThreshold) {
      if (diff > 0) {
        next(); // Swipe left - go next
      } else {
        prev(); // Swipe right - go prev
      }
    }
  }

  // Drag-to-scroll for desktop
  let isDown = false;
  let startX;
  let scrollLeft;

  const scrollGallery = document.getElementById('scrollGallery');
  if (scrollGallery) {
    scrollGallery.addEventListener('mousedown', (e) => {
      isDown = true;
      scrollGallery.style.cursor = 'grabbing';
      startX = e.pageX - scrollGallery.offsetLeft;
      scrollLeft = scrollGallery.scrollLeft;
    });

    scrollGallery.addEventListener('mouseleave', () => {
      isDown = false;
      scrollGallery.style.cursor = 'grab';
    });

    scrollGallery.addEventListener('mouseup', () => {
      isDown = false;
      scrollGallery.style.cursor = 'grab';
    });

    scrollGallery.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - scrollGallery.offsetLeft;
      const walk = (x - startX) * 2;
      scrollGallery.scrollLeft = scrollLeft - walk;
    });

    scrollGallery.style.cursor = 'grab';
  }

  // Lightbox functionality
  const lightbox = document.getElementById('lightbox');
  const lightboxImage = document.getElementById('lightboxImage');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxDescription = document.getElementById('lightboxDescription');
  const lightboxCounter = document.getElementById('lightboxCounter');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  let lightboxIndex = 0;
  let lastFocusedElement = null;

  // Open lightbox when clicking on gallery item
  items.forEach((item, index) => {
    item.addEventListener('click', () => {
      lastFocusedElement = document.activeElement;
      lightboxIndex = index;
      updateLightbox();
      createThumbnails();
      lightbox.classList.add('active');
      document.body.style.overflow = 'hidden';
      // Focus trap in lightbox
      setTimeout(() => lightboxClose.focus(), 100);
    });
  });

  // Close lightbox
  if (lightboxClose) {
    lightboxClose.addEventListener('click', () => {
      lightbox.classList.remove('active');
      document.body.style.overflow = '';
      // Return focus to the element that opened the lightbox
      if (lastFocusedElement) lastFocusedElement.focus();
    });
  }

  // Close lightbox on escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox.classList.contains('active')) {
      lightbox.classList.remove('active');
      document.body.style.overflow = '';
      if (lastFocusedElement) lastFocusedElement.focus();
    }
  });

  // Navigate in lightbox
  function updateLightbox() {
    const visibleItems = Array.from(items).filter(item => !item.classList.contains('hidden'));
    if (visibleItems.length === 0) return;

    const item = visibleItems[lightboxIndex % visibleItems.length];
    const img = item.querySelector('img');
    const name = item.querySelector('.certificate-name');

    if (img) lightboxImage.src = img.src;
    if (name) {
      lightboxTitle.textContent = name.textContent;
      lightboxDescription.textContent = name.textContent;
    }
    lightboxCounter.textContent = `${lightboxIndex + 1} / ${visibleItems.length}`;
    updateThumbnails();
  }

  function createThumbnails() {
    const thumbnailStrip = document.getElementById('thumbnailStrip');
    if (!thumbnailStrip) return;

    thumbnailStrip.innerHTML = '';
    const visibleItems = Array.from(items).filter(item => !item.classList.contains('hidden'));

    visibleItems.forEach((item, index) => {
      const img = item.querySelector('img');
      if (!img) return;

      const thumb = document.createElement('div');
      thumb.className = 'thumbnail-item' + (index === lightboxIndex ? ' active' : '');
      thumb.innerHTML = `<img src="${img.src}" alt="Thumbnail">`;
      thumb.addEventListener('click', () => {
        lightboxIndex = index;
        updateLightbox();
      });
      thumbnailStrip.appendChild(thumb);
    });
  }

  function updateThumbnails() {
    const thumbnails = document.querySelectorAll('.thumbnail-item');
    thumbnails.forEach((thumb, index) => {
      thumb.classList.toggle('active', index === lightboxIndex);
    });
  }

  if (lightboxPrev) {
    lightboxPrev.addEventListener('click', () => {
      const visibleItems = Array.from(items).filter(item => !item.classList.contains('hidden'));
      lightboxIndex = (lightboxIndex - 1 + visibleItems.length) % visibleItems.length;
      updateLightbox();
    });
  }

  if (lightboxNext) {
    lightboxNext.addEventListener('click', () => {
      const visibleItems = Array.from(items).filter(item => !item.classList.contains('hidden'));
      lightboxIndex = (lightboxIndex + 1) % visibleItems.length;
      updateLightbox();
    });
  }

  // Zoom functionality
  const zoomToggle = document.getElementById('zoomToggle');
  let zoomLevel = 1;

  if (zoomToggle) {
    zoomToggle.addEventListener('click', () => {
      zoomLevel = zoomLevel === 1 ? 2 : 1;
      lightboxImage.style.transform = `scale(${zoomLevel})`;
      zoomToggle.innerHTML = zoomLevel === 1 ? '<i class="fas fa-search-plus"></i>' : '<i class="fas fa-search-minus"></i>';
    });
  }

  // Fullscreen functionality
  const fullscreenToggle = document.getElementById('fullscreenToggle');
  if (fullscreenToggle) {
    fullscreenToggle.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        lightbox.requestFullscreen();
        fullscreenToggle.innerHTML = '<i class="fas fa-compress"></i>';
      } else {
        document.exitFullscreen();
        fullscreenToggle.innerHTML = '<i class="fas fa-expand"></i>';
      }
    });
  }

  // Share functionality
  const shareBtn = document.getElementById('shareBtn');
  const sharePanel = document.getElementById('sharePanel');
  const shareOptions = document.querySelectorAll('.share-option');

  if (shareBtn && sharePanel) {
    shareBtn.addEventListener('click', () => {
      sharePanel.classList.toggle('active');
    });

    shareOptions.forEach(option => {
      option.addEventListener('click', () => {
        const platform = option.dataset.platform;
        const title = lightboxTitle.textContent;
        const url = window.location.href;

        switch (platform) {
          case 'whatsapp':
            window.open(`https://wa.me/?text=${encodeURIComponent(title + ' ' + url)}`, '_blank');
            break;
          case 'copy':
            navigator.clipboard.writeText(url).then(() => {
              alert('Link copied to clipboard!');
            });
            break;
        }
        sharePanel.classList.remove('active');
      });
    });
  }
}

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

  initGallery();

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

// ===== PROJECTS RENDERER (MOVED TO BOTTOM FOR GUARANTEED EXECUTION) =====
function initProjects() {
  const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
  const GITHUB_USER = "Skismail57";

  const TECH = {
    python: "Python", flask: "Flask", pandas: "Pandas", scikitlearn: "Scikit-learn",
    jupyter: "Jupyter Notebook", matplotlib: "Matplotlib", react: "React", nextjs: "Next.js",
    nodejs: "Node.js", express: "Express.js", mongodb: "MongoDB", jwt: "JWT", django: "Django",
    postgresql: "PostgreSQL", celery: "Celery", solidity: "Solidity", ethereum: "Ethereum",
    web3js: "Web3.js", html5: "HTML5", css3: "CSS3", javascript: "JavaScript",
    sqlite: "SQLite", docker: "Docker",
    java: "Java", spring: "Spring Boot", typescript: "TypeScript", tailwindcss: "Tailwind CSS",
    mysql: "MySQL", redis: "Redis", elasticsearch: "Elasticsearch", kubernetes: "Kubernetes",
    aws: "AWS", fastapi: "FastAPI", streamlit: "Streamlit", plotly: "Plotly",
    kafka: "Apache Kafka", githubactions: "GitHub Actions", android: "Android",
    "open-meteo": "Open-Meteo", xgboost: "XGBoost", chromadb: "ChromaDB",
    djangorestframework: "Django REST Framework", djangochannels: "Django Channels",
    sslcommerz: "SSLCommerz"
  };
  const T = (name, short) => ({ name, short });

  /* Demo clips shown as an "App Walkthrough" button on a project card. Keyed by repo
     name so the button still appears when the list is served by the backend,
     which does not carry a demo field for every project. */
  const DEMO_VIDEOS = {
    "WeatherApp-Android-FastAPI": "https://raw.githubusercontent.com/Skismail57/WeatherApp-Android-FastAPI/main/App%20Screenshots/APP%20WORKING%20VIDEO.gif"
  };

  const projects = [
    {
      title: "Developer Portfolio – S K Ismail",
      cls: "PortfolioWebsite",
      repo: "SK-Ismail-Portfolio",
      image: "images/portfolio cover image.png",
      coverRatio: "1783 / 826",
      live: "https://sk-ismail-portfolio.onrender.com/",
      tools: ["html5","css3","javascript","nodejs","express","mongodb","githubactions"],
      category: "Web Development",
      desc: "A production-grade personal portfolio built from scratch with vanilla HTML5, CSS3 and JavaScript on the front end and a Node.js/Express API backed by MongoDB. It pairs a WebGL star-field, scroll-driven reveals and a flowing hero with a secure admin panel for live content management, a certificate gallery with lightbox, and a validated contact pipeline. Engineered for speed, accessibility and pixel-perfect responsiveness from 320px to 2560px."
    },
    {
      title: "UPI Fraud Detection Using Machine Learning",
      cls: "UPIFraudDetector",
      repo: "UPI-Fraud-Detection",
      image: "images/upi-project.png",
      live: "",
      tools: ["python","flask","pandas","scikitlearn","jupyter","matplotlib"],
      category: "AI/ML",
      desc: "Advanced UPI Fraud Detection System using machine learning and deep learning techniques. Features real-time transaction monitoring, multi-model ensemble detection, ML-based system using Flask API, Random Forest, SVM, and Logistic Regression algorithms to identify fraudulent transactions in real-time."
    },
    {
      title: "AI-Powered Student Management System",
      cls: "StudentManagementSystem",
      repo: "AI-StudentMS",
      image: "images/AI-Powered-Student-Management-System.png",
      live: "",
      tools: ["react","nextjs","nodejs","express","mongodb","jwt"],
      category: "Web Development",
      desc: "A full-stack AI-powered student management platform with role-based portals for admin, faculty, students, and parents, featuring attendance, analytics, GPA tracking, curriculum management, reports, notifications, and academic support tools."
    },
    {
      title: "Health-Stack-System",
      cls: "HealthStackSystem",
      repo: "Health-Stack-System",
      image: "images/hospital-project.png",
      live: "",
      tools: ["python","django","postgresql","celery","jwt","djangorestframework","djangochannels","sslcommerz"],
      category: "Web Development",
      desc: "Comprehensive Django-based hospital and clinic management platform. Manages patients, appointments, admissions, EHR, prescriptions/PDFs, pharmacy and billing. Includes role-based dashboards, real-time chat, Celery tasks, DRF APIs documented with drf-spectacular, and SSLCommerz payments."
    },
    {
      title: "BLOCKELECT – Blockchain Voting System",
      cls: "BlockchainVotingSystem",
      repo: "BLOCKELECT-BlockchainVoting-System",
      image: "images/voting-project.png",
      live: "",
      tools: ["solidity","ethereum","web3js"],
      category: "Blockchain",
      desc: "A web3 voting system that ensures secure voter authentication, immutability of votes, and transparent, real-time election results using cryptographic methods and smart contracts on the Ethereum blockchain."
    },
    {
      title: "Django To-Do List with User Authentication",
      cls: "DjangoTodoList",
      repo: "Django-To-Do-List_with_User_Authentication",
      image: "images/Django-To-Do-List_with_User_Authentication.png",
      live: "",
      tools: ["python","django","html5","css3","sqlite","postgresql","docker"],
      category: "Web Development",
      desc: "A secure Django-based To-Do List application with user authentication, task management, and responsive design. Features include user registration, login/logout, CRUD operations for tasks, and custom error pages. Built with Django 5.0, HTML5, CSS3, and SQLite/PostgreSQL support. Ready for deployment with Docker."
    },
    {
      title: "NEXTCART – Full-Stack AI E-Commerce Platform",
      cls: "NextCart",
      repo: "NEXTCART_Full-_Stack_AI-Powered_E-Commerce_Platform",
      image: "images/Nextcart Full-_Stack_AI-Powered_E-Commerce_Platform.png",
      live: "",
      tools: ["react","nextjs","typescript","tailwindcss","java","spring","mysql","jwt","redis","elasticsearch","docker","kubernetes","aws"],
      category: "Web Development",
      desc: "A complete, production-ready full-stack e-commerce platform built with Next.js 14 (frontend), Core Java 17 (monolith backend), and Spring Boot Microservices (scalable backend). Features AI-powered recommendations, NEXA AI chatbot, voice assistant, fraud detection, price history analysis, and more!"
    },
    {
      title: "Jarvis AI Assistant",
      cls: "JarvisAssistant",
      repo: "Jarvis-AI-Assistant",
      image: "images/jarvis.png",
      live: "",
      tools: ["python","fastapi","react","chromadb"],
      category: "AI/ML",
      desc: "AI Voice Assistant (JARVIS) with FastAPI + React. Voice interaction, PC control, ChromaDB vector memory, biometric auth, smart-home integrations, and luxury neon UI."
    },
    {
      title: "E-Commerce Intelligence & Decision Analytics",
      cls: "EcommerceAnalytics",
      repo: "E-Commerce-Intelligence-Decision-Analytics-Platform",
      image: "images/E-Commerce-Intelligence-Decision-Analytics-Platform.png",
      live: "",
      tools: ["python","pandas","postgresql","fastapi","streamlit","plotly","scikitlearn","xgboost"],
      category: "Data Science",
      desc: "End-to-End e-Commerce Analytics Platform with ML-Powered Customer Intelligence, Demand Forecasting, Churn Detection, and Interactive neon-themed Dashboard for Data-Driven Business Decisions."
    },
    {
      title: "Banking Profitability & Risk Analytics Platform",
      cls: "BankingRiskAnalytics",
      repo: "Banking-Customer-Profitability-and-Risk-Analytics-Platform",
      image: "images/Banking-Customer-Profitability-and-Risk-Analytics-Platform.png",
      live: "",
      tools: ["python","fastapi","postgresql","kafka","redis","streamlit","docker","kubernetes","githubactions"],
      category: "Data Science",
      desc: "Production-grade hybrid batch + real-time banking analytics platform for customer profitability, risk intelligence, anomaly detection, early warnings, ML-driven decisions, and executive analytics. Built with Python, FastAPI, PostgreSQL, Kafka/Redpanda, Redis, Streamlit, Docker, Kubernetes, and CI/CD."
    },
    {
      title: "WeatherApp – Android + FastAPI",
      cls: "WeatherApp",
      repo: "WeatherApp-Android-FastAPI",
      image: "images/WeatherApp-Android-FastAPI.png",
      live: "",
      demo: DEMO_VIDEOS["WeatherApp-Android-FastAPI"],
      tools: ["java","android","python","fastapi","open-meteo"],
      category: "Mobile Apps",
      desc: "A modern Android weather application built with Java, FastAPI, and Open-Meteo, providing real-time weather, hourly forecasts, 7-day forecasts, historical weather data, city search, and location-based weather updates."
    }
  ];

  const ICON_KEYS = new Set(Object.keys(TECH));
  const chip = (t, k) => typeof t === "string"
    ? `<span class="chip" style="--k:${k}" data-name="${esc(TECH[t] || t)}"><img src="icons/${esc(t)}.svg" alt="${esc(TECH[t] || t)}" loading="lazy" width="24" height="24"></span>`
    : `<span class="chip txt" style="--k:${k}" data-name="${esc(t.name)}">${esc(t.short)}</span>`;

  const ICON_EXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>';
  const ICON_GH = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';
  const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.54.84l10.29-6.86a1 1 0 0 0 0-1.68L9.54 4.3A1 1 0 0 0 8 5.14z"/></svg>';

  /* Filename slug for the WebP variants written by `npm run optimize-images`.
     Must stay identical to `slug()` in scripts/optimize-images.mjs. */
  const slug = f => f.split("/").pop().replace(/\.[^.]+$/, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  /* Cover markup. The untouched master PNG stays as `src` (so a browser without
     srcset, or one whose variant request fails, still gets the original), while
     `srcset` serves the 640w/1280w WebP variants for the slot actually painted.
     The widest cover slot measured across 320-2560 px viewports is 608 px, so
     `sizes="640px"` is an honest upper bound — and at 2x DPR that resolves to
     the 1280w variant, i.e. never below 1 device pixel per CSS pixel. */
  const cover = p => {
    const s = slug(p.image);
    return `<img src="${esc(p.image)}" srcset="images/${s}-640.webp?v=3 640w, images/${s}-1280.webp?v=3 1280w" sizes="640px" alt="${esc(p.title)} cover" width="1672" height="941" loading="lazy" decoding="async">`;
  };

  const stack = document.getElementById("stack");
  const searchInput = document.getElementById("projectSearchInput");
  const filterBtns = document.querySelectorAll(".project-filter-btn");

  let currentFilter = "all";
  let searchQuery = "";

  /* SCROLL-TRIGGERED REVEAL (staggered per batch of cards entering view) */
  const io = new IntersectionObserver(entries => {
    entries.filter(e => e.isIntersecting)
           .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
           .forEach((e, k) => {
      const card = e.target;
      card.style.transitionDelay = (k * 150) + "ms";
      card.classList.add("is-visible");
      io.unobserve(card);
      setTimeout(() => {
        card.style.transitionDelay = "";
      }, 700 + k * 150 + 100);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

  function renderProjects() {
    if (!stack) return;

    const searchLower = searchQuery.toLowerCase().trim();

    const filtered = projects.filter(p => {
      // Filter by category (now using string comparison instead of array)
      const matchesFilter = currentFilter === "all" || p.category === currentFilter;

      // Search by title, description, or tech stack
      const matchesSearch = searchLower === "" ||
                            p.title.toLowerCase().includes(searchLower) ||
                            p.desc.toLowerCase().includes(searchLower) ||
                            p.tools.some(t => {
                              const techName = typeof t === 'string' ? (TECH[t] || t) : t.name;
                              return techName.toLowerCase().includes(searchLower);
                            }) ||
                            p.category.toLowerCase().includes(searchLower);

      return matchesFilter && matchesSearch;
    });

    if (filtered.length === 0) {
      stack.innerHTML = `<div class="no-results" style="text-align:center; padding: 50px; color: var(--text-secondary); grid-column: 1/-1;">No projects found matching your search.</div>`;
      return;
    }

    stack.innerHTML = filtered.map((p, i) => {
      const gh = `https://github.com/${GITHUB_USER}/${p.repo}`;
      const live = p.live;
      const demo = p.demo || DEMO_VIDEOS[p.repo] || "";
      return `
      <div class="card-wrap" style="--i:${i}">
        <article class="card">
          <header class="card-header">
            <div class="dots"><i></i><i></i><i></i></div>
            <h3 class="card-title" title="${esc(p.title)}">${esc(p.title)}</h3>
          </header>
          <div class="card-body">
            <div class="media">
              <figure class="cover"${p.coverRatio ? ` style="aspect-ratio:${esc(p.coverRatio)}"` : ''}>
                ${cover(p)}
              </figure>
              <div class="tech-stack">
                <span class="tech-label">Tech Stack</span>
                <div class="chips">${p.tools.map((t, k) => chip(t, k)).join("")}</div>
              </div>
            </div>
            <div class="info">
              <div class="code">
                <div class="row"><span class="ln">1</span><span class="line-content"><span class="kw">class</span> <span class="cls">${esc(p.cls)}</span><span class="p">:</span></span></div>
                <div class="row"><span class="ln">2</span><span class="line-content ind"><span class="kw">def</span> <span class="key">__init__</span><span class="p">(</span><span class="key">self</span><span class="p">):</span></span></div>
                <div class="row"><span class="ln">3</span><span class="line-content ind-2"><span class="key">self</span><span class="p">.</span><span class="key">description</span> <span class="kw">=</span> <span class="d">"""</span></span></div>
                <div class="row"><span class="ln">4</span><span class="line-content ind-2 doc">${esc(p.desc)}</span></div>
                <div class="row"><span class="ln">5</span><span class="line-content ind-2"><span class="d">"""</span></span></div>
              </div>
              <div class="actions">
                ${live ? `<a class="btn btn-primary" href="${esc(live)}" target="_blank" rel="noopener noreferrer" data-project="${esc(p.id || p.slug || p.title)}">View Project ${ICON_EXT}</a>` : ''}
                ${demo ? `<button type="button" class="btn btn-primary" data-demo="${esc(demo)}" data-demo-title="${esc(p.title)}">App Walkthrough ${ICON_PLAY}</button>` : ''}
                <a class="btn btn-ghost" href="${esc(gh)}" target="_blank" rel="noopener noreferrer">${ICON_GH} GitHub</a>
              </div>
            </div>
          </div>
        </article>
      </div>`;
    }).join("");

    // Re-observe cards
    document.querySelectorAll(".card").forEach(c => io.observe(c));

    // Fit sticky cards
    if (typeof fitStickyCards === "function") {
      setTimeout(fitStickyCards, 50);
    }
  }

  // Event Listeners
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderProjects();
    });
  }

  filterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      filterBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      renderProjects();
    });
  });

  if (stack) {
    stack.addEventListener("error", e => {
      const img = e.target;
      if (img.tagName === "IMG" && img.parentElement.classList.contains('chip')) {
        img.parentElement.classList.add("txt");
        img.parentElement.textContent = img.alt;
        return;
      }
      if (img.tagName === "IMG" && img.closest(".cover") && img.hasAttribute("srcset")) {
        img.removeAttribute("srcset");
        img.removeAttribute("sizes");
        img.src = img.getAttribute("src");
      }
    }, true);

    // Track real "live/demo" link clicks only (a person opening a project).
    stack.addEventListener("click", e => {
      const a = e.target.closest('a[data-project]');
      if (!a) return;
      const id = a.getAttribute("data-project");
      if (!id) return;
      const url = `/api/project-view/${encodeURIComponent(id)}`;
      try {
        if (navigator.sendBeacon) navigator.sendBeacon(url);
        else fetch(url, { method: "POST", keepalive: true });
      } catch (_) {}
    });

    // Initial Render
    renderProjects();

    /* Projects are managed from the admin panel and served by the backend. When
       the API is reachable we replace the bundled list and re-render; otherwise
       the bundled list above stays as the offline fallback. */
    fetch("/api/projects")
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!Array.isArray(data) || !data.length) return;
        projects.length = 0;
        data.forEach(p => projects.push({
          id: p._id || p.slug || p.title,
          slug: p.slug || "",
          title: p.title,
          cls: p.cls || "",
          repo: p.repo || "",
          image: p.image || "",
          live: p.live || "",
          demo: p.demo || "",
          tools: Array.isArray(p.tools) ? p.tools : [],
          category: p.category || "Web Development",
          desc: p.desc || ""
        }));
        renderProjects();
      })
      .catch(() => {});

    // Safety reveal for Projects
    setTimeout(() => {
      document.querySelectorAll(".card").forEach(c => {
        if (!c.classList.contains('is-visible')) {
          c.classList.add('is-visible');
        }
      });
    }, 2500);

    /* ---- one shared card height, always inside the screen --------------------
       Sticky cards are pinned by their top edge, so anything taller than the room
       left under that offset loses its action row (View Project / GitHub) below
       the fold forever. So:

         1. measure every card at its natural size,
         2. give them all the height of the tallest one, clamped to the viewport,
         3. cap the sticky offset to the leftover room,
         4. shrink the 16:9 cover when the shared height cannot hold it plus the
            buttons, and let the code panel scroll for long descriptions.

       The code panel is the only part that flexes, so the covers, the titles,
       the chips and both buttons always stay fully visible and identical. */
    const projectsSection = document.getElementById("projects");
    const fitStickyCards = () => {
      const cards = [...stack.querySelectorAll(".card-wrap .card")];
      if (!cards.length || !projectsSection) return;

      // Reset first: the measurements below must describe real, unclamped content.
      projectsSection.style.removeProperty("--card-h");
      projectsSection.style.removeProperty("--cover-w");
      projectsSection.style.removeProperty("--stick-cap");
      projectsSection.classList.remove("is-flow");

      const AIR = 14;          // breathing room above/below a pinned card
      const COVER_FLOOR = 140; // smallest cover we are willing to show
      const CODE_FLOOR = 96;   // a few lines of code the panel always keeps

      const sample = cards[0];
      const body = sample.querySelector(".card-body");
      const header = sample.querySelector(".card-header");
      const actions = sample.querySelector(".actions");
      const cover = sample.querySelector(".cover");
      const code = sample.querySelector(".code");
      const media = sample.querySelector(".media");
      const techStack = sample.querySelector(".tech-stack");
      if (!body || !header || !actions || !cover || !code) return;

      const bodyStyle = getComputedStyle(body);
      // One computed track = cover stacked above the code; two = side by side.
      const stacked = getComputedStyle(body).gridTemplateColumns.trim().split(/\s+/).length < 2;
      const gap = parseFloat(bodyStyle.rowGap) || 0;
      const padV = parseFloat(bodyStyle.paddingTop) + parseFloat(bodyStyle.paddingBottom);
      const headerH = header.offsetHeight;
      const actionsBlock = parseFloat(getComputedStyle(actions).paddingTop) + actions.offsetHeight;

      // The tech-icon row (with its label) sits under the cover in the media
      // column, so that column needs it on top of the cover itself.
      const mediaGap = media ? (parseFloat(getComputedStyle(media).rowGap) || 0) : 0;
      const mediaExtra = mediaGap + (techStack ? techStack.offsetHeight : 0);

      // Natural, unclamped sizes — these must be read before any shared height is
      // applied, otherwise the second measurement would describe the clamped card.
      // The cover's own width/height at rest give its true aspect ratio (the
      // cropped portfolio master is 1783×826, not 16:9), so the width cap below
      // can be derived from the real ratio instead of a hard-coded 16/9.
      const coverNaturalW = cover.offsetWidth;
      const coverNaturalH = cover.offsetHeight;
      const coverRatio = coverNaturalH > 0 ? coverNaturalW / coverNaturalH : 16 / 9;
      const codeNaturalH = code.scrollHeight;

      const chrome = headerH + padV + mediaExtra + (stacked ? gap : 0) + actionsBlock;
      // A card is never squeezed below what its cover plus a few code lines need.
      const minH = Math.ceil(chrome + (stacked
        ? COVER_FLOOR + CODE_FLOOR
        : Math.max(COVER_FLOOR, CODE_FLOOR)));

      /* The shared height is driven by the COVER column, never by the length of
         the description. A longer paragraph — or a bigger description font — can
         therefore never inflate the stack: it simply scrolls inside the code
         panel. So measure the height each card's media column needs and take the
         tallest of those. (2px = the card's top gradient line, `.card::before`.) */
      let tallest = 0;
      cards.forEach((card) => {
        if (stacked) { tallest = Math.max(tallest, card.offsetHeight); return; }
        const cCover = card.querySelector(".cover");
        const cTech = card.querySelector(".tech-stack");
        const cMedia = card.querySelector(".media");
        const cGap = cMedia ? (parseFloat(getComputedStyle(cMedia).rowGap) || 0) : 0;
        const cMediaCol = (cCover ? cCover.offsetHeight : 0) + cGap + (cTech ? cTech.offsetHeight : 0);
        tallest = Math.max(tallest, headerH + padV + cMediaCol + 2);
      });

      /* The shared height is cover-driven, so a long description keeps the card
         at the same size and scrolls inside its code panel instead of pushing the
         card taller. We still clamp to the viewport, a safety net for very short
         screens — a pinned card must always fit. */
      const cap = window.innerHeight - AIR * 2;
      const cardH = Math.max(minH, Math.min(tallest, cap));
      projectsSection.style.setProperty("--card-h", cardH + "px");

      const stickCap = window.innerHeight - cardH - AIR;
      if (stickCap >= 0) projectsSection.style.setProperty("--stick-cap", stickCap + "px");
      else projectsSection.classList.add("is-flow");

      // Keep the cover 16:9 (nothing cropped) by narrowing it instead. Only take
      // space off the cover when the shared height really is short of what the
      // card wanted; otherwise it keeps its natural size.
      let coverH;
      if (stacked) {
        const overflow = Math.max(0, chrome + coverNaturalH + codeNaturalH - cardH);
        coverH = Math.min(coverNaturalH, Math.max(COVER_FLOOR, coverNaturalH - overflow));
      } else {
        // The cover shares its column with the tech-icon row, so reserve that
        // first — otherwise the chips would be pushed out of the card.
        const rowH = cardH - headerH - padV - mediaExtra;
        coverH = Math.min(coverNaturalH, Math.max(COVER_FLOOR, rowH));
      }
      /* When the card has room, let the cover fill its whole column (`100%`) so a
         wide screenshot never leaves a dark band beside it. Only when the shared
         height is shorter than the cover's natural height do we cap the width —
         and that cap uses the cover's real ratio, not a hard-coded 16:9. */
      projectsSection.style.setProperty("--cover-w",
        coverH < coverNaturalH ? Math.max(160, Math.floor(coverH * coverRatio)) + "px" : "100%");
    };
    fitStickyCards();
    window.addEventListener("resize", fitStickyCards);
    window.addEventListener("load", fitStickyCards);
    window.addEventListener("orientationchange", fitStickyCards);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitStickyCards);
  }

  const toTop = document.getElementById("toTop") || document.getElementById("projectsToTop");
  if (toTop) {
    addEventListener("scroll", () => toTop.classList.toggle("show", scrollY > 400), { passive: true });
    toTop.onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---- Project demo video modal ------------------------------------------
     The clip is fetched only when a visitor opens it, so a card carrying a
     demo never pays for the video on page load. Closing drops the `src` again
     to stop the transfer and release the decoder. */
  const demoModal = document.getElementById("demoModal");
  const demoMedia = document.getElementById("demoModalMedia");
  const demoTitle = document.getElementById("demoModalTitle");
  const demoExternal = document.getElementById("demoModalExternal");
  const demoClose = document.getElementById("demoModalClose");

  const openDemo = (url, title) => {
    if (!demoModal || !url) return;
    if (demoTitle) demoTitle.textContent = title || "Project Demo";
    if (demoExternal) demoExternal.href = url;
    if (demoMedia) {
      demoModal.classList.remove("is-ready", "is-error");
      demoMedia.alt = (title ? title + " demo" : "Project demo");
      demoMedia.src = url;
    }
    demoModal.classList.add("active");
    document.body.style.overflow = "hidden";
    if (demoClose) demoClose.focus();
  };

  const closeDemo = () => {
    if (!demoModal || !demoModal.classList.contains("active")) return;
    demoModal.classList.remove("active", "is-ready", "is-error");
    if (demoMedia) demoMedia.removeAttribute("src");
    document.body.style.overflow = "";
  };

  if (demoModal) {
    if (demoMedia) {
      demoMedia.addEventListener("load", () => demoModal.classList.add("is-ready"));
      demoMedia.addEventListener("error", () => demoModal.classList.add("is-error"));
    }
    if (demoClose) demoClose.addEventListener("click", closeDemo);
    demoModal.addEventListener("click", e => { if (e.target === demoModal) closeDemo(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeDemo(); });
    document.addEventListener("click", e => {
      const btn = e.target.closest("[data-demo]");
      if (!btn) return;
      e.preventDefault();
      openDemo(btn.getAttribute("data-demo"), btn.getAttribute("data-demo-title"));
    });
  }
}

// Same lifecycle note as initMain: under the Next.js build the window 'load'
// event has already fired by the time this file executes, so run immediately in
// that case and keep the listener for the original deferred-script path.
if (document.readyState === 'complete') {
  initProjects();
} else {
  window.addEventListener('load', initProjects);
}