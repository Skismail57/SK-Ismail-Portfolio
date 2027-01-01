'use client';

/**
 * ProjectsSection — markup of index.html:598-630 plus the project renderer that
 * used to live in script.js initProjects().
 *
 * The cards, the search box, the category filters, the scroll-reveal, the
 * shared-card-height fit, the /api/projects refresh and the project-demo modal
 * are all driven by the useEffect below. The card markup is built with the same
 * HTML strings as the original so the DOM stays byte-for-byte identical.
 *
 * Note: the original initProjects() declared `fitStickyCards` *after* the first
 * renderProjects() call, so the first render always threw a ReferenceError on
 * `typeof fitStickyCards` (a temporal-dead-zone access) and silently aborted the
 * rest of the setup. Declaring `fitStickyCards` before the first render is the
 * minimal fix that lets the render, the API refresh and the demo modal all run.
 */

import { useEffect } from 'react';

const FILTERS: { label: string; value: string; active: boolean }[] = [
  { label: 'All Projects', value: 'all', active: true },
  { label: 'AI / ML', value: 'AI/ML', active: false },
  { label: 'Web Development', value: 'Web Development', active: false },
  { label: 'Mobile Apps', value: 'Mobile Apps', active: false },
  { label: 'Data Science', value: 'Data Science', active: false },
  { label: 'Blockchain', value: 'Blockchain', active: false },
];

type Tool = string | { name: string; short: string };

type Project = {
  id?: string;
  slug?: string;
  title: string;
  cls: string;
  repo: string;
  image: string;
  coverRatio?: string;
  live: string;
  demo?: string;
  tools: Tool[];
  category: string;
  desc: string;
};

const GITHUB_USER = 'Skismail57';

const TECH: Record<string, string> = {
  python: 'Python', flask: 'Flask', pandas: 'Pandas', scikitlearn: 'Scikit-learn',
  jupyter: 'Jupyter Notebook', matplotlib: 'Matplotlib', react: 'React', nextjs: 'Next.js',
  nodejs: 'Node.js', express: 'Express.js', mongodb: 'MongoDB', jwt: 'JWT', django: 'Django',
  postgresql: 'PostgreSQL', celery: 'Celery', solidity: 'Solidity', ethereum: 'Ethereum',
  web3js: 'Web3.js', html5: 'HTML5', css3: 'CSS3', javascript: 'JavaScript',
  sqlite: 'SQLite', docker: 'Docker',
  java: 'Java', spring: 'Spring Boot', typescript: 'TypeScript', tailwindcss: 'Tailwind CSS',
  mysql: 'MySQL', redis: 'Redis', elasticsearch: 'Elasticsearch', kubernetes: 'Kubernetes',
  aws: 'AWS', fastapi: 'FastAPI', streamlit: 'Streamlit', plotly: 'Plotly',
  kafka: 'Apache Kafka', githubactions: 'GitHub Actions', android: 'Android',
  'open-meteo': 'Open-Meteo', xgboost: 'XGBoost', chromadb: 'ChromaDB',
  djangorestframework: 'Django REST Framework', djangochannels: 'Django Channels',
  sslcommerz: 'SSLCommerz',
};

/* Demo clips shown as an "App Walkthrough" button on a project card. Keyed by repo
   name so the button still appears when the list is served by the backend,
   which does not carry a demo field for every project. */
const DEMO_VIDEOS: Record<string, string> = {
  'WeatherApp-Android-FastAPI': 'https://raw.githubusercontent.com/Skismail57/WeatherApp-Android-FastAPI/main/App%20Screenshots/APP%20WORKING%20VIDEO.gif',
};

const PROJECTS: Project[] = [
  {
    title: 'Developer Portfolio – S K Ismail',
    cls: 'PortfolioWebsite',
    repo: 'SK-Ismail-Portfolio',
    image: 'images/portfolio cover image.png',
    coverRatio: '1783 / 826',
    live: 'https://sk-ismail-portfolio.onrender.com/',
    tools: ['html5', 'css3', 'javascript', 'nodejs', 'express', 'mongodb', 'githubactions'],
    category: 'Web Development',
    desc: 'A production-grade personal portfolio built from scratch with vanilla HTML5, CSS3 and JavaScript on the front end and a Node.js/Express API backed by MongoDB. It pairs a WebGL star-field, scroll-driven reveals and a flowing hero with a secure admin panel for live content management, a certificate gallery with lightbox, and a validated contact pipeline. Engineered for speed, accessibility and pixel-perfect responsiveness from 320px to 2560px.',
  },
  {
    title: 'UPI Fraud Detection Using Machine Learning',
    cls: 'UPIFraudDetector',
    repo: 'UPI-Fraud-Detection',
    image: 'images/upi-project.png',
    live: '',
    tools: ['python', 'flask', 'pandas', 'scikitlearn', 'jupyter', 'matplotlib'],
    category: 'AI/ML',
    desc: 'Advanced UPI Fraud Detection System using machine learning and deep learning techniques. Features real-time transaction monitoring, multi-model ensemble detection, ML-based system using Flask API, Random Forest, SVM, and Logistic Regression algorithms to identify fraudulent transactions in real-time.',
  },
  {
    title: 'AI-Powered Student Management System',
    cls: 'StudentManagementSystem',
    repo: 'AI-StudentMS',
    image: 'images/AI-Powered-Student-Management-System.png',
    live: '',
    tools: ['react', 'nextjs', 'nodejs', 'express', 'mongodb', 'jwt'],
    category: 'Web Development',
    desc: 'A full-stack AI-powered student management platform with role-based portals for admin, faculty, students, and parents, featuring attendance, analytics, GPA tracking, curriculum management, reports, notifications, and academic support tools.',
  },
  {
    title: 'Health-Stack-System',
    cls: 'HealthStackSystem',
    repo: 'Health-Stack-System',
    image: 'images/hospital-project.png',
    live: '',
    tools: ['python', 'django', 'postgresql', 'celery', 'jwt', 'djangorestframework', 'djangochannels', 'sslcommerz'],
    category: 'Web Development',
    desc: 'Comprehensive Django-based hospital and clinic management platform. Manages patients, appointments, admissions, EHR, prescriptions/PDFs, pharmacy and billing. Includes role-based dashboards, real-time chat, Celery tasks, DRF APIs documented with drf-spectacular, and SSLCommerz payments.',
  },
  {
    title: 'BLOCKELECT – Blockchain Voting System',
    cls: 'BlockchainVotingSystem',
    repo: 'BLOCKELECT-BlockchainVoting-System',
    image: 'images/voting-project.png',
    live: '',
    tools: ['solidity', 'ethereum', 'web3js'],
    category: 'Blockchain',
    desc: 'A web3 voting system that ensures secure voter authentication, immutability of votes, and transparent, real-time election results using cryptographic methods and smart contracts on the Ethereum blockchain.',
  },
  {
    title: 'Django To-Do List with User Authentication',
    cls: 'DjangoTodoList',
    repo: 'Django-To-Do-List_with_User_Authentication',
    image: 'images/Django-To-Do-List_with_User_Authentication.png',
    live: '',
    tools: ['python', 'django', 'html5', 'css3', 'sqlite', 'postgresql', 'docker'],
    category: 'Web Development',
    desc: 'A secure Django-based To-Do List application with user authentication, task management, and responsive design. Features include user registration, login/logout, CRUD operations for tasks, and custom error pages. Built with Django 5.0, HTML5, CSS3, and SQLite/PostgreSQL support. Ready for deployment with Docker.',
  },
  {
    title: 'NEXTCART – Full-Stack AI E-Commerce Platform',
    cls: 'NextCart',
    repo: 'NEXTCART_Full-_Stack_AI-Powered_E-Commerce_Platform',
    image: 'images/Nextcart Full-_Stack_AI-Powered_E-Commerce_Platform.png',
    live: '',
    tools: ['react', 'nextjs', 'typescript', 'tailwindcss', 'java', 'spring', 'mysql', 'jwt', 'redis', 'elasticsearch', 'docker', 'kubernetes', 'aws'],
    category: 'Web Development',
    desc: 'A complete, production-ready full-stack e-commerce platform built with Next.js 14 (frontend), Core Java 17 (monolith backend), and Spring Boot Microservices (scalable backend). Features AI-powered recommendations, NEXA AI chatbot, voice assistant, fraud detection, price history analysis, and more!',
  },
  {
    title: 'Jarvis AI Assistant',
    cls: 'JarvisAssistant',
    repo: 'Jarvis-AI-Assistant',
    image: 'images/jarvis.png',
    live: '',
    tools: ['python', 'fastapi', 'react', 'chromadb'],
    category: 'AI/ML',
    desc: 'AI Voice Assistant (JARVIS) with FastAPI + React. Voice interaction, PC control, ChromaDB vector memory, biometric auth, smart-home integrations, and luxury neon UI.',
  },
  {
    title: 'E-Commerce Intelligence & Decision Analytics',
    cls: 'EcommerceAnalytics',
    repo: 'E-Commerce-Intelligence-Decision-Analytics-Platform',
    image: 'images/E-Commerce-Intelligence-Decision-Analytics-Platform.png',
    live: '',
    tools: ['python', 'pandas', 'postgresql', 'fastapi', 'streamlit', 'plotly', 'scikitlearn', 'xgboost'],
    category: 'Data Science',
    desc: 'End-to-End e-Commerce Analytics Platform with ML-Powered Customer Intelligence, Demand Forecasting, Churn Detection, and Interactive neon-themed Dashboard for Data-Driven Business Decisions.',
  },
  {
    title: 'Banking Profitability & Risk Analytics Platform',
    cls: 'BankingRiskAnalytics',
    repo: 'Banking-Customer-Profitability-and-Risk-Analytics-Platform',
    image: 'images/Banking-Customer-Profitability-and-Risk-Analytics-Platform.png',
    live: '',
    tools: ['python', 'fastapi', 'postgresql', 'kafka', 'redis', 'streamlit', 'docker', 'kubernetes', 'githubactions'],
    category: 'Data Science',
    desc: 'Production-grade hybrid batch + real-time banking analytics platform for customer profitability, risk intelligence, anomaly detection, early warnings, ML-driven decisions, and executive analytics. Built with Python, FastAPI, PostgreSQL, Kafka/Redpanda, Redis, Streamlit, Docker, Kubernetes, and CI/CD.',
  },
  {
    title: 'WeatherApp – Android + FastAPI',
    cls: 'WeatherApp',
    repo: 'WeatherApp-Android-FastAPI',
    image: 'images/WeatherApp-Android-FastAPI.png',
    live: '',
    demo: DEMO_VIDEOS['WeatherApp-Android-FastAPI'],
    tools: ['java', 'android', 'python', 'fastapi', 'open-meteo'],
    category: 'Mobile Apps',
    desc: 'A modern Android weather application built with Java, FastAPI, and Open-Meteo, providing real-time weather, hourly forecasts, 7-day forecasts, historical weather data, city search, and location-based weather updates.',
  },
];

const ICON_EXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>';
const ICON_GH = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';
const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.54.84l10.29-6.86a1 1 0 0 0 0-1.68L9.54 4.3A1 1 0 0 0 8 5.14z"/></svg>';

const esc = (s: unknown) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* Filename slug for the WebP variants written by `npm run optimize-images`.
   Must stay identical to `slug()` in scripts/optimize-images.mjs. */
const slug = (f: string) => (f.split('/').pop() || '')
  .replace(/\.[^.]+$/, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/* Cover markup. The untouched master PNG stays as `src` (so a browser without
   srcset, or one whose variant request fails, still gets the original), while
   `srcset` serves the 640w/1280w WebP variants for the slot actually painted.
   The widest cover slot measured across 320-2560 px viewports is 608 px, so
   `sizes="640px"` is an honest upper bound — and at 2x DPR that resolves to
   the 1280w variant, i.e. never below 1 device pixel per CSS pixel. */
const cover = (p: Project) => {
  const s = slug(p.image);
  return `<img src="${esc(p.image)}" srcset="images/${s}-640.webp?v=3 640w, images/${s}-1280.webp?v=3 1280w" sizes="640px" alt="${esc(p.title)} cover" width="1672" height="941" loading="lazy" decoding="async">`;
};

const chip = (t: Tool, k: number) => typeof t === 'string'
  ? `<span class="chip" style="--k:${k}" data-name="${esc(TECH[t] || t)}"><img src="icons/${esc(t)}.svg" alt="${esc(TECH[t] || t)}" loading="lazy" width="24" height="24"></span>`
  : `<span class="chip txt" style="--k:${k}" data-name="${esc(t.name)}">${esc(t.short)}</span>`;

export default function ProjectsSection() {
  useEffect(() => {
    const stack = document.getElementById('stack');
    const searchInput = document.getElementById('projectSearchInput') as HTMLInputElement | null;
    const filterBtns = Array.from(document.querySelectorAll<HTMLElement>('.project-filter-btn'));
    const projectsSection = document.getElementById('projects');

    let cancelled = false;

    // Every listener goes through on() so the cleanup can undo the whole
    // renderer on unmount (React StrictMode mounts twice in dev).
    const binds: Array<[EventTarget, string, EventListenerOrEventListenerObject, (AddEventListenerOptions | boolean)?]> = [];
    function on<E extends Event>(target: EventTarget, type: string, fn: (e: E) => void, options?: AddEventListenerOptions | boolean) {
      target.addEventListener(type, fn as EventListener, options);
      binds.push([target, type, fn as EventListener, options]);
    }

    let currentFilter = 'all';
    let searchQuery = '';
    const projects: Project[] = PROJECTS.slice();

    /* SCROLL-TRIGGERED REVEAL (staggered per batch of cards entering view) */
    const io = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        .forEach((e, k) => {
          const card = e.target as HTMLElement;
          card.style.transitionDelay = (k * 150) + 'ms';
          card.classList.add('is-visible');
          io.unobserve(card);
          setTimeout(() => {
            card.style.transitionDelay = '';
          }, 700 + k * 150 + 100);
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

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
    const fitStickyCards = () => {
      if (!stack || !projectsSection) return;
      const cards = Array.from(stack.querySelectorAll<HTMLElement>('.card-wrap .card'));
      if (!cards.length) return;

      // Reset first: the measurements below must describe real, unclamped content.
      projectsSection.style.removeProperty('--card-h');
      projectsSection.style.removeProperty('--cover-w');
      projectsSection.style.removeProperty('--stick-cap');
      projectsSection.classList.remove('is-flow');

      const AIR = 14;          // breathing room above/below a pinned card
      const COVER_FLOOR = 140; // smallest cover we are willing to show
      const CODE_FLOOR = 96;   // a few lines of code the panel always keeps

      const sample = cards[0];
      const body = sample.querySelector('.card-body');
      const header = sample.querySelector('.card-header') as HTMLElement | null;
      const actions = sample.querySelector('.actions') as HTMLElement | null;
      const coverEl = sample.querySelector('.cover') as HTMLElement | null;
      const code = sample.querySelector('.code');
      const media = sample.querySelector('.media') as HTMLElement | null;
      const techStack = sample.querySelector('.tech-stack') as HTMLElement | null;
      if (!body || !header || !actions || !coverEl || !code) return;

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
      const coverNaturalW = coverEl.offsetWidth;
      const coverNaturalH = coverEl.offsetHeight;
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
        const cCover = card.querySelector('.cover') as HTMLElement | null;
        const cTech = card.querySelector('.tech-stack') as HTMLElement | null;
        const cMedia = card.querySelector('.media') as HTMLElement | null;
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
      projectsSection.style.setProperty('--card-h', cardH + 'px');

      const stickCap = window.innerHeight - cardH - AIR;
      if (stickCap >= 0) projectsSection.style.setProperty('--stick-cap', stickCap + 'px');
      else projectsSection.classList.add('is-flow');

      // Keep the cover 16:9 (nothing cropped) by narrowing it instead. Only take
      // space off the cover when the shared height really is short of what the
      // card wanted; otherwise it keeps its natural size.
      let coverH: number;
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
      projectsSection.style.setProperty('--cover-w',
        coverH < coverNaturalH ? Math.max(160, Math.floor(coverH * coverRatio)) + 'px' : '100%');
    };

    function renderProjects() {
      if (!stack) return;

      const searchLower = searchQuery.toLowerCase().trim();

      const filtered = projects.filter((p) => {
        // Filter by category
        const matchesFilter = currentFilter === 'all' || p.category === currentFilter;

        // Search by title, description, or tech stack
        const matchesSearch = searchLower === '' ||
          p.title.toLowerCase().includes(searchLower) ||
          p.desc.toLowerCase().includes(searchLower) ||
          p.tools.some((t) => {
            const techName = typeof t === 'string' ? (TECH[t] || t) : t.name;
            return techName.toLowerCase().includes(searchLower);
          }) ||
          p.category.toLowerCase().includes(searchLower);

        return matchesFilter && matchesSearch;
      });

      if (filtered.length === 0) {
        stack.innerHTML = '<div class="no-results" style="text-align:center; padding: 50px; color: var(--text-secondary); grid-column: 1/-1;">No projects found matching your search.</div>';
        return;
      }

      stack.innerHTML = filtered.map((p, i) => {
        const gh = `https://github.com/${GITHUB_USER}/${p.repo}`;
        const live = p.live;
        const demo = p.demo || DEMO_VIDEOS[p.repo] || '';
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
                <div class="chips">${p.tools.map((t, k) => chip(t, k)).join('')}</div>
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
      }).join('');

      // Re-observe cards
      stack.querySelectorAll('.card').forEach((c) => io.observe(c));

      // Fit sticky cards
      setTimeout(fitStickyCards, 50);
    }

    // Event Listeners
    if (searchInput) {
      on(searchInput, 'input', () => {
        searchQuery = searchInput.value;
        renderProjects();
      });
    }

    filterBtns.forEach((btn) => {
      on(btn, 'click', () => {
        filterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter || 'all';
        renderProjects();
      });
    });

    if (stack) {
      on(stack, 'error', (e) => {
        const img = e.target as HTMLImageElement;
        if (img.tagName === 'IMG' && img.parentElement && img.parentElement.classList.contains('chip')) {
          img.parentElement.classList.add('txt');
          img.parentElement.textContent = img.alt;
          return;
        }
        if (img.tagName === 'IMG' && img.closest('.cover') && img.hasAttribute('srcset')) {
          img.removeAttribute('srcset');
          img.removeAttribute('sizes');
          img.src = img.getAttribute('src') || '';
        }
      }, true);

      // Track real "live/demo" link clicks only (a person opening a project).
      on(stack, 'click', (e) => {
        const a = (e.target as Element).closest('a[data-project]');
        if (!a) return;
        const id = a.getAttribute('data-project');
        if (!id) return;
        const url = `/api/project-view/${encodeURIComponent(id)}`;
        try {
          if (navigator.sendBeacon) navigator.sendBeacon(url);
          else fetch(url, { method: 'POST', keepalive: true });
        } catch {
          /* ignore */
        }
      });
    }

    // Initial Render
    renderProjects();

    /* Projects are managed from the admin panel and served by the backend. When
       the API is reachable we replace the bundled list and re-render; otherwise
       the bundled list above stays as the offline fallback. */
    fetch('/api/projects')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (!Array.isArray(data) || !data.length) return;
        projects.length = 0;
        data.forEach((p) => projects.push({
          id: p._id || p.slug || p.title,
          slug: p.slug || '',
          title: p.title,
          cls: p.cls || '',
          repo: p.repo || '',
          image: p.image || '',
          live: p.live || '',
          demo: p.demo || '',
          tools: Array.isArray(p.tools) ? p.tools : [],
          category: p.category || 'Web Development',
          desc: p.desc || '',
        }));
        renderProjects();
      })
      .catch(() => {});

    // Safety reveal for Projects
    setTimeout(() => {
      if (cancelled || !stack) return;
      stack.querySelectorAll('.card').forEach((c) => {
        if (!c.classList.contains('is-visible')) {
          c.classList.add('is-visible');
        }
      });
    }, 2500);

    fitStickyCards();
    on(window, 'resize', fitStickyCards);
    on(window, 'load', fitStickyCards);
    on(window, 'orientationchange', fitStickyCards);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) fitStickyCards();
      });
    }

    const toTop = (document.getElementById('toTop') || document.getElementById('projectsToTop')) as HTMLElement | null;
    if (toTop) {
      on(window, 'scroll', () => toTop.classList.toggle('show', window.scrollY > 400), { passive: true });
      toTop.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    /* ---- Project demo video modal ------------------------------------------
       The clip is fetched only when a visitor opens it, so a card carrying a
       demo never pays for the video on page load. Closing drops the `src` again
       to stop the transfer and release the decoder. */
    const demoModal = document.getElementById('demoModal');
    const demoMedia = document.getElementById('demoModalMedia') as HTMLImageElement | null;
    const demoTitle = document.getElementById('demoModalTitle');
    const demoExternal = document.getElementById('demoModalExternal') as HTMLAnchorElement | null;
    const demoClose = document.getElementById('demoModalClose');

    const openDemo = (url: string | null, title: string | null) => {
      if (!demoModal || !url) return;
      if (demoTitle) demoTitle.textContent = title || 'Project Demo';
      if (demoExternal) demoExternal.href = url;
      if (demoMedia) {
        demoModal.classList.remove('is-ready', 'is-error');
        demoMedia.alt = title ? title + ' demo' : 'Project demo';
        demoMedia.src = url;
      }
      demoModal.classList.add('active');
      document.body.style.overflow = 'hidden';
      if (demoClose) (demoClose as HTMLElement).focus();
    };

    const closeDemo = () => {
      if (!demoModal || !demoModal.classList.contains('active')) return;
      demoModal.classList.remove('active', 'is-ready', 'is-error');
      if (demoMedia) demoMedia.removeAttribute('src');
      document.body.style.overflow = '';
    };

    if (demoModal) {
      if (demoMedia) {
        on(demoMedia, 'load', () => demoModal.classList.add('is-ready'));
        on(demoMedia, 'error', () => demoModal.classList.add('is-error'));
      }
      if (demoClose) on(demoClose, 'click', closeDemo);
      on(demoModal, 'click', (e) => { if (e.target === demoModal) closeDemo(); });
      on<KeyboardEvent>(document, 'keydown', (e) => { if (e.key === 'Escape') closeDemo(); });
      on<MouseEvent>(document, 'click', (e) => {
        const btn = (e.target as Element).closest('[data-demo]');
        if (!btn) return;
        e.preventDefault();
        openDemo(btn.getAttribute('data-demo'), btn.getAttribute('data-demo-title'));
      });
    }

    return () => {
      cancelled = true;
      io.disconnect();
      binds.forEach(([target, type, fn, options]) => target.removeEventListener(type, fn, options));
      if (stack) stack.innerHTML = '';
      document.body.style.overflow = '';
      if (projectsSection) {
        projectsSection.style.removeProperty('--card-h');
        projectsSection.style.removeProperty('--cover-w');
        projectsSection.style.removeProperty('--stick-cap');
        projectsSection.classList.remove('is-flow');
      }
      if (demoModal) demoModal.classList.remove('active', 'is-ready', 'is-error');
      if (demoMedia) demoMedia.removeAttribute('src');
      if (toTop) toTop.onclick = null;
    };
  }, []);

  return (
    <section className="projects" id="projects">
      <div className="projects-header">
        <header className="sec-head">
          <h2 className="projects-main-label sec-title">My Projects</h2>
          <div className="sec-sub">
            <span className="sec-line left" aria-hidden="true"></span>
            <p>Engineering Excellence &amp; Intelligent Systems</p>
            <span className="sec-line right" aria-hidden="true"></span>
          </div>
        </header>

        <div className="projects-description-box">
          <p>
            Collection of innovative projects showcasing my engineering excellence in AI, web technologies, and
            intelligent systems development.
          </p>
        </div>

        <div className="projects-controls">
          <div className="projects-filters" role="group" aria-label="Filter projects by category">
            {FILTERS.map((filter) => (
              <button
                className={filter.active ? 'project-filter-btn active' : 'project-filter-btn'}
                data-filter={filter.value}
                key={filter.value}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <div className="projects-search-wrapper">
            <div className="search-input-container">
              <input type="text" id="projectSearchInput" placeholder="Search projects..." aria-label="Search projects" />
              <i className="fas fa-search search-icon"></i>
            </div>
          </div>
        </div>
      </div>

      <div className="stack" id="stack"></div>
    </section>
  );
}
