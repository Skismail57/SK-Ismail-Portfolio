'use client';

/**
 * TechStackSection — markup of index.html:386-463 plus the behaviour that used
 * to live in script.js: the staggered entrance of the technology icons
 * (staggerSkillIcons) and the tap/click tooltips on `.skill-icon-box`.
 *
 * The `.bg-defer-video` background clip is still driven by script.js
 * (lazyBackgroundVideos), which owns every deferred background video on the page.
 *
 * Markup is byte-for-byte identical to the original — every class, title and
 * attribute is kept, only the grid container gained a ref.
 */

import { useEffect, useRef } from 'react';

const ROWS: { title: string; icon: string }[][] = [
  [
    { title: 'HTML 5', icon: '/icons/html5-original.svg' },
    { title: 'CSS 3', icon: '/icons/css3-original.svg' },
    { title: 'JavaScript', icon: '/icons/javascript-original.svg' },
    { title: 'TypeScript', icon: '/icons/typescript-original.svg' },
    { title: 'React', icon: '/icons/react-original.svg' },
    { title: 'Next.js', icon: '/icons/nextjs-original.svg' },
    { title: 'Tailwind CSS', icon: '/icons/tailwindcss-original.svg' },
    { title: 'Bootstrap', icon: '/icons/bootstrap-original.svg' },
    { title: 'Node.js', icon: '/icons/nodejs-original.svg' },
  ],
  [
    { title: 'Python', icon: '/icons/python-original.svg' },
    { title: 'Django', icon: '/icons/django-plain.svg' },
    { title: 'FastAPI', icon: '/icons/fastapi-original.svg' },
    { title: 'Flask', icon: '/icons/flask-original.svg' },
    { title: 'PostgreSQL', icon: '/icons/postgresql-original.svg' },
    { title: 'MySQL', icon: '/icons/mysql-original.svg' },
    { title: 'SQLite', icon: '/icons/sqlite-original.svg' },
    { title: 'MongoDB', icon: '/icons/mongodb-original.svg' },
  ],
  [
    { title: 'Pandas', icon: '/icons/pandas-original.svg' },
    { title: 'NumPy', icon: '/icons/numpy-original.svg' },
    { title: 'scikit-learn', icon: '/icons/scikitlearn-original.svg' },
    { title: 'Jupyter', icon: '/icons/jupyter-original.svg' },
    { title: 'ChatGPT', icon: '/icons/chatgpt.png' },
    { title: 'Java', icon: '/icons/java-original.svg' },
    { title: 'Android', icon: '/icons/android-original.svg' },
  ],
  [
    { title: 'Git', icon: '/icons/git-original.svg' },
    { title: 'GitHub', icon: '/icons/github-original.svg' },
    { title: 'Docker', icon: '/icons/docker-original.svg' },
    { title: 'Kubernetes', icon: '/icons/kubernetes-original.svg' },
    { title: 'AWS', icon: '/icons/aws-original.svg' },
    { title: 'CI/CD', icon: '/icons/githubactions-original.svg' },
  ],
  [
    { title: 'JWT', icon: '/icons/jwt-original.svg' },
    { title: 'VS Code', icon: '/icons/vscode-original.svg' },
    { title: 'PyCharm', icon: '/icons/pycharm-original.svg' },
    { title: 'Eclipse', icon: '/icons/eclipse-original.svg' },
    { title: 'Figma', icon: '/icons/figma-original.svg' },
  ],
];

export default function TechStackSection() {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = gridRef.current;

    /* ---- Staggered entrance for the technology icons ---------------------
       The grid eases its icons in one after another the first time it comes
       into view (or straight away on load, when it is already on screen). The
       hidden state lives in style.css under `.skills-stagger`, which is only
       added here — so with JavaScript off, or when the visitor asked for
       reduced motion, the icons simply render as normal. */
    let staggerTimer = 0;
    let staggerObserver: IntersectionObserver | null = null;

    const reduceMotion = !!window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (grid && !reduceMotion && 'IntersectionObserver' in window) {
      grid.classList.add('skills-stagger');

      staggerObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('skills-stagger-in');
          staggerObserver?.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

      staggerObserver.observe(grid);

      // Safety net: if the observer never fires (file:// quirks), reveal the grid
      // when it is actually on screen so the icons can never stay hidden.
      staggerTimer = window.setTimeout(() => {
        if (grid.classList.contains('skills-stagger-in')) return;
        const rect = grid.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) grid.classList.add('skills-stagger-in');
      }, 3000);
    }

    /* ---- Skill icon tooltips -------------------------------------------
       Tapping an icon shows its tooltip and hides every other one; a click
       anywhere else hides them all. */
    const boxes = Array.from(document.querySelectorAll<HTMLElement>('.skill-icon-box'));

    const handlers = boxes.map((box) => {
      const onClick = (e: Event) => {
        e.stopPropagation();
        boxes.forEach((other) => {
          if (other !== box) other.classList.remove('show-tooltip');
        });
        box.classList.toggle('show-tooltip');
      };
      box.addEventListener('click', onClick);
      return [box, onClick] as const;
    });

    const hideTooltips = () => boxes.forEach((box) => box.classList.remove('show-tooltip'));
    document.addEventListener('click', hideTooltips);

    return () => {
      window.clearTimeout(staggerTimer);
      staggerObserver?.disconnect();
      handlers.forEach(([box, onClick]) => box.removeEventListener('click', onClick));
      document.removeEventListener('click', hideTooltips);

      // Back to the initial state: no icons hidden, no tooltip left open.
      if (grid) grid.classList.remove('skills-stagger', 'skills-stagger-in');
      hideTooltips();
    };
  }, []);

  return (
    <section id="tech-stack" className="expertise-section-wrapper">
      {/* Animated cards background video (lazy: fetched only when scrolled near).
          Phones get a 1280-wide re-encode: the source was 2560x1192 and decoding
          that full-screen mid-range Android stalls the compositor (black screen).
          Desktops keep the original file, so their look is unchanged. */}
      <div className="skills-cards-video" aria-hidden="true">
        <video className="bg-defer-video" preload="none" playsInline loop muted>
          <source media="(max-width: 767px)" src="/videos/cards-video-sm.webm" type="video/webm" />
          <source src="/videos/cards-video.webm" type="video/webm" />
        </video>
      </div>

      <div className="expertise-content-wrapper">
        <header className="skills-header sec-head">
          <h2 className="gradient-text sec-title">Tech Stack</h2>
          <div className="sec-sub">
            <span className="sec-line left" aria-hidden="true"></span>
            <p>The Tools and Technologies I Use</p>
            <span className="sec-line right" aria-hidden="true"></span>
          </div>
        </header>

        {/* Tech Icons (preserved from original Skills section) */}
        <div className="skills-grid-container" ref={gridRef} style={{ marginBottom: 30 }}>
          {/* Row 1 — Web & Frontend */}
          {ROWS.map((row, rowIndex) => (
            <div className="skills-row" key={rowIndex}>
              {row.map((item) => (
                <div className="skill-icon-box" title={item.title} key={item.icon}>
                  <img src={item.icon} alt={item.title} loading="lazy" decoding="async" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
