/**
 * GallerySection — markup-only port of index.html:632–795.
 *
 * The carousel controls, search, filters, dots, lightbox, share panel and the
 * project-demo modal are all wired by the original scripts (script.js ←
 * initGallery(), loaded from /public), so this component keeps every id, class
 * and data attribute byte-for-byte identical to the original index.html and
 * adds no behaviour of its own.
 */

type GalleryItem = {
  category: 'course' | 'achievement';
  /** URL-encoded webp twin used by the <source>. */
  webp: string;
  /** PNG fallback (spaces and unicode dashes preserved verbatim). */
  png: string;
  alt: string;
  /** Only the very first item carries the loading skeleton in the original. */
  skeleton?: boolean;
};

const ITEMS: GalleryItem[] = [
  {
    category: 'course',
    webp: '/images/AI%20%26%20Machine%20Learning%20Engineering%20Intern%20%E2%80%93%20Ethical%20Byte.webp',
    png: '/images/AI & Machine Learning Engineering Intern – Ethical Byte.png',
    alt: 'AI & Machine Learning Engineering Intern – Ethical Byte',
    skeleton: true,
  },
  {
    category: 'course',
    webp: '/images/AI-DevOps%20Engineer%20%20Internship%20Professional%20Program%20%E2%80%93%20Rooman%20Technologies%20%28in%20association%20with%20IBM%20%26%20NASSCOM%29.webp',
    png: '/images/AI-DevOps Engineer  Internship Professional Program – Rooman Technologies (in association with IBM & NASSCOM).png',
    alt: 'AI-DevOps Engineer  Internship Professional Program – Rooman Technologies (in association with IBM & NASSCOM)',
  },
  {
    category: 'course',
    webp: '/images/AI-DevOps%20On-the-Job%20Training%20%28OJT%29%20%E2%80%93%20CyberEye%20Academy.webp',
    png: '/images/AI-DevOps On-the-Job Training (OJT) – CyberEye Academy.png',
    alt: 'AI-DevOps On-the-Job Training (OJT) – CyberEye Academy',
  },
  {
    category: 'course',
    webp: '/images/Cloud-Native%20Application%20Development%20with%20IBM%20Cloud%20and%20Kubernetes%20%E2%80%93%20IBM%20CEP.webp',
    png: '/images/Cloud-Native Application Development with IBM Cloud and Kubernetes – IBM CEP.png',
    alt: 'Cloud-Native Application Development with IBM Cloud and Kubernetes – IBM CEP',
  },
  {
    category: 'course',
    webp: '/images/Diploma%20in%20Computer%20Science%20%26%20Engineering%20%28First%20Class%29%20%E2%80%93%20Board%20of%20Technical%20Examinations%2C%20Karnataka.webp',
    png: '/images/Diploma in Computer Science & Engineering (First Class) – Board of Technical Examinations, Karnataka.png',
    alt: 'Diploma in Computer Science & Engineering (First Class) – Board of Technical Examinations, Karnataka',
  },
  {
    category: 'course',
    webp: '/images/Experience%20%26%20Relieving%20Certificate%20Sales%20Executive%20%E2%80%93%20BPO%20Convergence%20Pvt.%20Ltd..webp',
    png: '/images/Experience & Relieving Certificate Sales Executive – BPO Convergence Pvt. Ltd..png',
    alt: 'Experience & Relieving Certificate Sales Executive – BPO Convergence Pvt. Ltd.',
  },
  {
    category: 'course',
    webp: '/images/Front%20end%20Development%20%E2%80%93%20Great%20Learning%20Academy.webp',
    png: '/images/Front end Development – Great Learning Academy.png',
    alt: 'Front end Development – Great Learning Academy',
  },
  {
    category: 'course',
    webp: '/images/Machine%20Learning%20%20-%20Simplilearn%20SkillUp.webp',
    png: '/images/Machine Learning  - Simplilearn SkillUp.png',
    alt: 'Machine Learning  - Simplilearn SkillUp',
  },
  {
    category: 'course',
    webp: '/images/Artificial%20Intelligence%20%E2%80%93%20Simplilearn%20SkillUp.webp',
    png: '/images/Artificial Intelligence – Simplilearn SkillUp.png',
    alt: 'Artificial Intelligence – Simplilearn SkillUp',
  },
  {
    category: 'course',
    webp: '/images/Applications%20of%20AI%20%E2%80%93%20Great%20Learning%20Academy.webp',
    png: '/images/Applications of AI – Great Learning Academy.png',
    alt: 'Applications of AI – Great Learning Academy',
  },
  {
    category: 'course',
    webp: '/images/Python%20Data%20Structures%20%E2%80%93%20Great%20Learning%20Academy.webp',
    png: '/images/Python Data Structures – Great Learning Academy.png',
    alt: 'Python Data Structures – Great Learning Academy',
  },
  {
    category: 'course',
    webp: '/images/Python%20Simplilearn%20SkillUp.webp',
    png: '/images/Python Simplilearn SkillUp.png',
    alt: 'Python Simplilearn SkillUp',
  },
  {
    category: 'course',
    webp: '/images/Software%20Testing%20%E2%80%93%20Simplilearn%20SkillUp.webp',
    png: '/images/Software Testing – Simplilearn SkillUp.png',
    alt: 'Software Testing – Simplilearn SkillUp',
  },
  {
    category: 'course',
    webp: '/images/Life%20Skills%20%28Jeevan%20Kaushal%202.0%29%20Certification%20%E2%80%93%20Wadhwani%20Foundation.webp',
    png: '/images/Life Skills (Jeevan Kaushal 2.0) Certification – Wadhwani Foundation.png',
    alt: 'Life Skills (Jeevan Kaushal 2.0) Certification – Wadhwani Foundation',
  },
  {
    category: 'achievement',
    webp: '/images/Advanced%20Java%20Programming%20Certification%20%28Grade%20A1%29%20%E2%80%93%20Anudip%20Foundation%20%26%20Accenture.webp',
    png: '/images/Advanced Java Programming Certification (Grade A1) – Anudip Foundation & Accenture.png',
    alt: 'Advanced Java Programming Certification (Grade A1) – Anudip Foundation & Accenture',
  },
  {
    category: 'course',
    webp: '/images/Official%20Assessment%20Marksheet%20%E2%80%93%20National%20Skills%20Qualifications%20Framework%20%28NSQF%20Level%205%29.webp',
    png: '/images/Official Assessment Marksheet – National Skills Qualifications Framework (NSQF Level 5).png',
    alt: 'Official Assessment Marksheet – National Skills Qualifications Framework (NSQF Level 5)',
  },
  {
    category: 'course',
    webp: '/images/Wadhwani%20Foundation%20Certificate%20S%20K%20Ismail-%206747004fcc55d99b8488e082-1.webp',
    png: '/images/Wadhwani Foundation Certificate S K Ismail- 6747004fcc55d99b8488e082-1.png',
    alt: 'Wadhwani Foundation Certificate S K Ismail- 6747004fcc55d99b8488e082-1',
  },
];

export default function GallerySection() {
  return (
    <section id="gallery" className="gallery-section">
      <header className="sec-head">
        <h2 className="gradient-text sec-title">My Gallery</h2>
        <div className="sec-sub">
          <span className="sec-line left" aria-hidden="true"></span>
          <p>Certifications &amp; Achievements</p>
          <span className="sec-line right" aria-hidden="true"></span>
        </div>
      </header>

      <div className="gallery-controls">
        <button id="galleryPrev" className="gallery-btn" aria-label="Previous certificate"><i className="fas fa-chevron-left"></i></button>
        <button id="galleryAutoplay" className="gallery-btn autoplay-btn" aria-label="Pause Autoplay"><i className="fas fa-pause"></i></button>
        <button id="galleryNext" className="gallery-btn" aria-label="Next certificate"><i className="fas fa-chevron-right"></i></button>
      </div>

      {/* Gallery Search */}
      <div className="gallery-search">
        <input type="text" id="gallerySearchInput" placeholder="Search certificates..." aria-label="Search certificates" />
        <button id="clearSearch" className="clear-search-btn" aria-label="Clear search"><i className="fas fa-times"></i></button>
      </div>

      {/* Category Filters */}
      <div className="category-filters" role="group" aria-label="Filter certificates by category">
        <button className="category-btn active" data-filter="all" aria-label="Show all certificates">All</button>
        <button className="category-btn" data-filter="course" aria-label="Show courses only">Courses</button>
        <button className="category-btn" data-filter="achievement" aria-label="Show achievements only">Achievements</button>
      </div>

      <div id="scrollGallery" className="scroll-gallery">
        <div id="galleryTrack" className="gallery-track">
          {ITEMS.map((item) => (
            <div className="gallery-item" data-category={item.category} key={item.alt}>
              {item.skeleton ? <div className="image-skeleton"></div> : null}
              <picture>
                <source type="image/webp" srcSet={item.webp} />
                <img src={item.png} loading="lazy" decoding="async" fetchPriority="low" alt={item.alt} />
              </picture>
              <div className="certificate-name">{item.alt}</div>
            </div>
          ))}
        </div>
      </div>

      <div id="galleryDots" className="gallery-dots"></div>

      {/* Lightbox Modal */}
      <div id="lightbox" className="lightbox" role="dialog" aria-modal="true" aria-label="Certificate viewer">
        <div className="lightbox-content">
          <button className="lightbox-close" id="lightboxClose" aria-label="Close lightbox"><i className="fas fa-times"></i></button>
          <button className="lightbox-nav lightbox-prev" id="lightboxPrev" aria-label="Previous certificate"><i className="fas fa-chevron-left"></i></button>
          <button className="lightbox-nav lightbox-next" id="lightboxNext" aria-label="Next certificate"><i className="fas fa-chevron-right"></i></button>
          <div className="lightbox-image-container">
            <img id="lightboxImage" src="" alt="Certificate image" />
            <div className="lightbox-caption">
              <h3 id="lightboxTitle"></h3>
              <p id="lightboxDescription"></p>
            </div>
          </div>
          <div className="lightbox-counter" aria-live="polite">
            <span id="lightboxCounter"></span>
          </div>

          {/* Thumbnail Strip */}
          <div className="thumbnail-strip" id="thumbnailStrip"></div>

          {/* Slideshow Controls */}
          <div className="lightbox-slideshow">
            <button className="slideshow-btn" id="zoomToggle" aria-label="Zoom in/out">
              <i className="fas fa-search-plus"></i>
            </button>
            <button className="slideshow-btn" id="shareBtn" aria-label="Share certificate">
              <i className="fas fa-share-alt"></i>
            </button>
            <button className="slideshow-btn" id="fullscreenToggle" aria-label="Toggle fullscreen">
              <i className="fas fa-expand"></i>
            </button>
          </div>

          {/* Share Panel */}
          <div className="share-panel" id="sharePanel">
            <button className="share-option" data-platform="whatsapp" aria-label="Share on WhatsApp">
              <i className="fab fa-whatsapp"></i>
            </button>
            <button className="share-option" data-platform="copy" aria-label="Copy link">
              <i className="fas fa-link"></i>
            </button>
          </div>
        </div>
      </div>

      {/* Project Demo Video Modal */}
      <div id="demoModal" className="demo-modal" role="dialog" aria-modal="true" aria-label="Project demo video">
        <div className="demo-modal-content">
          <div className="demo-modal-head">
            <span className="demo-modal-title" id="demoModalTitle">Project Demo</span>
            <div className="demo-modal-tools">
              <a className="demo-modal-external" id="demoModalExternal" href="#" target="_blank" rel="noopener noreferrer" aria-label="Open demo video in a new tab" title="Open in new tab"><i className="fas fa-arrow-up-right-from-square"></i></a>
              <button className="demo-modal-close" id="demoModalClose" type="button" aria-label="Close demo video"><i className="fas fa-times"></i></button>
            </div>
          </div>
          <div className="demo-modal-stage">
            <div className="demo-modal-spinner" aria-hidden="true"></div>
            <img id="demoModalMedia" src="" alt="Project demo" />
          </div>
        </div>
      </div>
    </section>
  );
}
