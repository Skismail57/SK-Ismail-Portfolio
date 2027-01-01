// Skills ("Technical Skills") section — markup only, copied 1:1 from
// index.html:465-523. Each `.service-card` is the target of the 3D tilt / glare
// / dynamic-shadow handler in three-d-effects.js.
const CARDS: { title: string; description: string }[] = [
  {
    title: 'AI & ML',
    description:
      'Applying AI and machine learning techniques to analyze data, develop models, and build intelligent applications.',
  },
  {
    title: 'Web Development',
    description:
      'Building responsive, production-ready web applications and reliable APIs with a focus on performance and usability.',
  },
  {
    title: 'Backend Development',
    description:
      'Building server-side functionality, handling application data, and connecting APIs with databases.',
  },
  {
    title: 'Database Design',
    description:
      'Optimal database design, normalization, optimization, and management for efficient data storage and retrieval.',
  },
  {
    title: 'DBMS Concepts',
    description:
      'Applying database principles to organize data, manage relationships, and maintain data consistency.',
  },
  {
    title: 'Data Analysis',
    description:
      'Comprehensive data analysis, visualization, and reporting using Pandas, NumPy, Excel, Tableau, and matplotlib.',
  },
];

export default function SkillsSection() {
  return (
    <section id="services">
      {/* Decorative background clip for the Technical Skills cards. Fetched lazily
          (only once the section nears the viewport) and played only while it is on
          screen — the same treatment the Tech-Stack cards video gets; see
          lazyBackgroundVideos in script.js.

          "Earth Lights City" arrived as a 4K/30 fps clip (3840x2160, ~69 MB), far
          too heavy to decode full-screen without lag. It was re-encoded to VP9
          WebM, no audio: desktops get a 1280x720 clip and phones an 854x480
          re-encode, so one file no longer serves (or stalls) every device. At the
          30% opacity this layer renders at the two look the same as the source,
          and the clip stays dark — glittering city lights on night-side Earth — so
          the six cards remain legible. */}
      <div className="skills-cards-video" aria-hidden="true">
        <video className="bg-defer-video" preload="none" playsInline loop muted>
          <source media="(max-width: 767px)" src="/videos/earth-lights-sm.webm" type="video/webm" />
          <source src="/videos/earth-lights.webm" type="video/webm" />
        </video>
      </div>

      <header className="sec-head">
        <h2 className="sec-title">Technical Skills</h2>
        <div className="sec-sub">
          <span className="sec-line left" aria-hidden="true"></span>
          <p>What I Can Do For You</p>
          <span className="sec-line right" aria-hidden="true"></span>
        </div>
      </header>

      <div className="services-grid">
        {CARDS.map((card) => (
          <article className="service-card service-card--reference" key={card.title}>
            <div className="service-icon" aria-hidden="true"></div>
            <h3>{card.title}</h3>
            <p>{card.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
