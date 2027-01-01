// Tech Stack section — markup only, copied 1:1 from index.html:386-463.
//
// The background clip is a `.bg-defer-video` (lazily fetched and played only
// while on screen) and the icon grid is the target of the staggered entrance,
// both driven by script.js through the classes below.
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
        <div className="skills-grid-container" style={{ marginBottom: 30 }}>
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
