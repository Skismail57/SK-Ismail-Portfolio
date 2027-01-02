// About section — markup only, copied 1:1 from index.html:188-292.
//
// The encryption-lock state machine (including the SVG/WebGL shackle animation
// and the `#about .animated-role` typing it starts) now lives in
// components/EncryptionLock.tsx, which drives the `#encryptionLock` /
// `#aboutContent` ids below. The `#aboutEncryption` background clip is owned by
// components/BackgroundVideos.tsx.
export default function AboutSection() {
  return (
    <section id="about">
      {/* Encryption Lock Button */}
      <div className="encryption-lock" id="encryptionLock" title="Click to unlock About Me">
        {/* Phase 11: WebGL lock takes over when JS adds .lock-3d-on; the SVG below
            stays as the no-WebGL / reduced-motion fallback. */}
        <canvas id="lockCanvas" aria-hidden="true"></canvas>
        <svg id="lockSvg" viewBox="0 0 320 320" role="img" aria-label="Futuristic neon security lock">
          <defs>
            <linearGradient id="metal" x1="70" y1="70" x2="250" y2="265">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="35%" stopColor="#d8b4ff" />
              <stop offset="70%" stopColor="#a855ff" />
              <stop offset="100%" stopColor="#c9a3ff" />
            </linearGradient>

            <linearGradient id="shackleColor" x1="100" y1="70" x2="210" y2="140">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="50%" stopColor="#e0c3ff" />
              <stop offset="100%" stopColor="#b388ff" />
            </linearGradient>

            <radialGradient id="core">
              <stop offset="0%" stopColor="#2a0f5c" />
              <stop offset="100%" stopColor="#050719" />
            </radialGradient>

            <filter id="glow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Lock shackle */}
          <g className="shackle" filter="url(#glow)">
            <path d="M111 137 V104 A49 49 0 0 1 209 104 V137" stroke="#2a1060" strokeWidth="23" strokeLinecap="round" fill="none" />
            <path d="M111 137 V104 A49 49 0 0 1 209 104 V137" stroke="url(#shackleColor)" strokeWidth="14" strokeLinecap="round" fill="none" />
            <path d="M118 126 V104 A42 42 0 0 1 202 104 V126" stroke="#ffffff" strokeWidth="2.5" opacity="0.85" fill="none" />
          </g>

          {/* Futuristic lock body */}
          <g className="lock-body" filter="url(#glow)">
            <path d="M103 124 H217 L241 145 V228 L218 250 H102 L79 228 V145 Z" fill="#080b24" stroke="url(#metal)" strokeWidth="4.5" />
            <path d="M108 132 H212 L232 150 V224 L213 241 H107 L88 224 V150 Z" fill="url(#core)" stroke="#9d6bff" strokeWidth="1.5" />
            <path d="M103 124 L123 137 H197 L217 124" stroke="#e0c3ff" strokeWidth="2" fill="none" />
            <path d="M87 160 L99 148 V218 L87 207" stroke="#39deff" strokeWidth="2" fill="none" />
            <path d="M233 160 L221 148 V218 L233 207" stroke="#39deff" strokeWidth="2" fill="none" />
            <circle cx="160" cy="190" r="48" fill="#080a25" stroke="#a855ff" strokeWidth="2" />
            <circle cx="160" cy="190" r="40" fill="none" stroke="#a855ff" strokeWidth="1.5" strokeDasharray="2 4" />
            <circle cx="160" cy="190" r="32" fill="none" stroke="#c084fc" strokeWidth="2" />
            <path
              d="M160 172 A10 10 0 0 0 150 182 C150 186 152 189 155 191 L151 208 H169 L165 191 C168 189 170 186 170 182 A10 10 0 0 0 160 172 Z"
              fill="#f1dfff"
              filter="url(#glow)"
            />
            <path d="M130 230 H190" stroke="#31dcff" strokeWidth="2" strokeLinecap="round" />
            <circle cx="145" cy="230" r="2" fill="#b78cff" />
            <circle cx="175" cy="230" r="2" fill="#b78cff" />
          </g>
        </svg>
      </div>

      {/* Encryption Video Background (lazy: fetched only when scrolled near).
          Phone-sized screens take a 1280x720 re-encode: the original is 1920x1080,
          which a mid-range Android decodes slowly enough to stall the scroll.
          Desktops keep the original clip, so their look is unchanged. */}
      <div className="about-encryption" id="aboutEncryption">
        <video className="bg-defer-video" loop muted playsInline preload="none">
          <source media="(max-width: 1023px)" src="/videos/encryption-sm.webm" type="video/webm" />
          <source src="/videos/encryption.webm" type="video/webm" />
        </video>
      </div>

      {/* About Content (Hidden by default) */}
      <div className="about-container hidden" id="aboutContent">
        <div className="about-content-wrapper">
          <header className="sec-head">
            <h2 className="sec-title">About Me</h2>
            <div className="sec-sub">
              <span className="sec-line left" aria-hidden="true"></span>
              <p>Who Am I</p>
              <span className="sec-line right" aria-hidden="true"></span>
            </div>
          </header>
        </div>
        <div className="about-content-body">
          <div className="about-image-column">
            <picture>
              <source type="image/webp" srcSet="/images/your-photo-800.webp 800w, /images/your-photo-1400.webp 1400w" sizes="380px" />
              <img
                src="/images/your-photo.png"
                loading="lazy"
                decoding="async"
                width="1705"
                height="1920"
                alt="S K Ismail Profile"
              />
            </picture>
          </div>
          <div className="about-text">
            <h3>
              I&apos;m S K Ismail and I am a <span className="animated-role"></span>
            </h3>
            <p>
              I&apos;m S K Ismail, a <span className="about-kw">Full Stack Web Developer</span> specializing in{' '}
              <span className="about-kw">Python backend development</span>, building secure{' '}
              <span className="about-kw">REST APIs</span> and scalable web applications with{' '}
              <span className="about-kw">Django</span> and <span className="about-kw">FastAPI</span>.
            </p>
            <p>
              My main focus is <span className="about-kw">Python</span>, with experience in{' '}
              <span className="about-kw">Flask</span>, <span className="about-kw">Django</span>,{' '}
              <span className="about-kw">REST APIs</span> and databases, plus <span className="about-kw">JavaScript</span>,{' '}
              <span className="about-kw">React</span> and <span className="about-kw">CSS</span> for the frontend. Alongside
              web development, I work with <span className="about-kw">Artificial Intelligence</span>,{' '}
              <span className="about-kw">Machine Learning</span> and data processing, and I add intelligent features to real
              applications.
            </p>
            <p>
              Holding a <span className="about-kw">Diploma in Computer Science</span> and a{' '}
              <span className="about-kw">BE in AI &amp; Machine Learning</span>, along with practical internship experience,
              I&apos;m now seeking a developer role where I can build impactful products and grow with a strong engineering
              team. Explore my work to see how I build and solve problems.
            </p>
            <a href="#qualification" className="section-nav-btn">
              My Qualification
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
