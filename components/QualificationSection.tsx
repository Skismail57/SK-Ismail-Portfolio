// Qualification section — markup only, copied 1:1 from index.html:526-596.
//
// Same pattern as Experience: `.glow-card` + `.q-lottie[data-lottie="study"]`
// are the hooks components/GlowEffects.tsx uses for the pointer glow, the Lottie
// illustration and the card-column stagger.
export default function QualificationSection() {
  return (
    <section id="qualification" className="qualification section">
      <header className="sec-head">
        <h2 className="section-title sec-title">Qualification</h2>
        <div className="sec-sub">
          <span className="sec-line left" aria-hidden="true"></span>
          <p>My Educational Journey</p>
          <span className="sec-line right" aria-hidden="true"></span>
        </div>
      </header>

      <div className="qualification-container">
        <div className="q-rule" aria-hidden="true"></div>
        <div className="q-grid">
          {/* Left: isometric 3D illustration (reference "study" Lottie) */}
          <div className="q-visual">
            <span className="q-visual-glow" aria-hidden="true"></span>
            <div
              className="q-lottie"
              data-lottie="study"
              role="img"
              aria-label="Isometric 3D illustration of a laptop, monitors, charts and gears"
            ></div>
          </div>

          {/* Right: evenly aligned education cards */}
          <div className="q-list">
            {/* Degree */}
            <div className="glow-container">
              <article className="glow-card">
                <div className="glows" aria-hidden="true"></div>
                <div className="q-card-body">
                  <p className="q-duration">2026</p>
                  <div className="q-card-main">
                    <span className="q-icon">
                      <i className="fas fa-brain" aria-hidden="true"></i>
                    </span>
                    <div className="q-card-text">
                      <h3 className="q-title">B.E. in Artificial Intelligence &amp; Machine Learning</h3>
                      <p className="q-inst">City Engineering College, Bengaluru</p>
                    </div>
                  </div>
                </div>
              </article>
            </div>
            {/* Diploma */}
            <div className="glow-container">
              <article className="glow-card">
                <div className="glows" aria-hidden="true"></div>
                <div className="q-card-body">
                  <p className="q-duration">2021</p>
                  <div className="q-card-main">
                    <span className="q-icon">
                      <i className="fas fa-laptop-code" aria-hidden="true"></i>
                    </span>
                    <div className="q-card-text">
                      <h3 className="q-title">Diploma in Computer Science</h3>
                      <p className="q-inst">Sri Venkateshwara Polytechnic, Bengaluru</p>
                    </div>
                  </div>
                </div>
              </article>
            </div>
            {/* SSLC */}
            <div className="glow-container">
              <article className="glow-card">
                <div className="glows" aria-hidden="true"></div>
                <div className="q-card-body">
                  <p className="q-duration">2018</p>
                  <div className="q-card-main">
                    <span className="q-icon">
                      <i className="fas fa-school" aria-hidden="true"></i>
                    </span>
                    <div className="q-card-text">
                      <h3 className="q-title">10th &ndash; SSLC</h3>
                      <p className="q-inst">The Alisons Educational School, Bengaluru</p>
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
