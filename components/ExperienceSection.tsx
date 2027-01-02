// Experience section — markup only, copied 1:1 from index.html:294-380.
//
// The pointer-tracked glow on each `.glow-card`, the isometric Lottie in
// `.q-lottie[data-lottie="experience"]` and the card-column stagger are all
// driven by components/GlowEffects.tsx; the class names and data attributes
// below are its hooks.
export default function ExperienceSection() {
  return (
    <section id="experience" className="experience section">
      <header className="sec-head">
        <h2 className="section-title sec-title">Experience</h2>
        <div className="sec-sub">
          <span className="sec-line left" aria-hidden="true"></span>
          <p>My Professional Journey</p>
          <span className="sec-line right" aria-hidden="true"></span>
        </div>
      </header>

      <div className="qualification-container">
        <div className="q-rule" aria-hidden="true"></div>
        <div className="q-grid">
          {/* Left: isometric 3D illustration (reference "code" Lottie) */}
          <div className="q-visual">
            <span className="q-visual-glow" aria-hidden="true"></span>
            <div
              className="q-lottie q-lottie--code"
              data-lottie="experience"
              role="img"
              aria-label="Isometric 3D illustration of a workspace with charts and code"
            ></div>
          </div>

          {/* Right: evenly aligned experience cards (most recent first) */}
          <div className="q-list">
            {/* Item 1 */}
            <div className="glow-container">
              <article className="glow-card">
                <div className="glows" aria-hidden="true"></div>
                <div className="q-card-body">
                  <p className="q-duration">2025 &ndash; 2025</p>
                  <div className="q-card-main">
                    <span className="q-icon">
                      <i className="fas fa-server" aria-hidden="true"></i>
                    </span>
                    <div className="q-card-text">
                      <h3 className="q-title">AI-DevOps Engineer (as Intern)</h3>
                      <p className="q-inst">Rooman Technologies (IBM Collaboration)</p>
                    </div>
                  </div>
                </div>
              </article>
            </div>
            {/* Item 2 */}
            <div className="glow-container">
              <article className="glow-card">
                <div className="glows" aria-hidden="true"></div>
                <div className="q-card-body">
                  <p className="q-duration">2023 &ndash; 2024</p>
                  <div className="q-card-main">
                    <span className="q-icon">
                      <i className="fas fa-robot" aria-hidden="true"></i>
                    </span>
                    <div className="q-card-text">
                      <h3 className="q-title">Machine Learning Engineer (as Intern)</h3>
                      <p className="q-inst">Ethical Byte</p>
                    </div>
                  </div>
                </div>
              </article>
            </div>
            {/* Item 3 */}
            <div className="glow-container">
              <article className="glow-card">
                <div className="glows" aria-hidden="true"></div>
                <div className="q-card-body">
                  <p className="q-duration">2022 &ndash; 2023</p>
                  <div className="q-card-main">
                    <span className="q-icon">
                      <i className="fas fa-chart-line" aria-hidden="true"></i>
                    </span>
                    <div className="q-card-text">
                      <h3 className="q-title">Data Analysis &amp; Analytics (as Intern)</h3>
                      <p className="q-inst">City Engineering College</p>
                    </div>
                  </div>
                </div>
              </article>
            </div>
            {/* Item 4 */}
            <div className="glow-container">
              <article className="glow-card">
                <div className="glows" aria-hidden="true"></div>
                <div className="q-card-body">
                  <p className="q-duration">2022 &ndash; 2022</p>
                  <div className="q-card-main">
                    <span className="q-icon">
                      <i className="fas fa-briefcase" aria-hidden="true"></i>
                    </span>
                    <div className="q-card-text">
                      <h3 className="q-title">Sales Executive</h3>
                      <p className="q-inst">BPO Convergence Pvt. Ltd.</p>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
