'use client';

/**
 * GallerySection — port of index.html:632–795.
 *
 * Markup is byte-for-byte identical to the original (every id, class and data
 * attribute is kept). The carousel controls, search, filters, dots, lightbox,
 * share panel and the zoom/fullscreen toggles are driven by the useEffect
 * below, ported from script.js initGallery() so all gallery behaviour lives in
 * the component instead of a /public script.
 */

import { useEffect } from 'react';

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
  useEffect(() => {
    const track = document.getElementById('galleryTrack');
    const items = Array.from(document.querySelectorAll<HTMLElement>('.gallery-item'));
    const prevBtn = document.getElementById('galleryPrev');
    const nextBtn = document.getElementById('galleryNext');
    const autoplayBtn = document.getElementById('galleryAutoplay');

    if (!track || items.length === 0) return;

    let current = Math.min(1, items.length - 1);
    let categoryFilter = 'all';
    let autoplay: ReturnType<typeof setInterval> | null = null;

    // Every listener is registered through on() so the cleanup below can undo
    // the whole gallery on unmount (React StrictMode mounts twice in dev).
    const binds: Array<[EventTarget, string, EventListenerOrEventListenerObject, (AddEventListenerOptions | boolean)?]> = [];
    function on<E extends Event>(target: EventTarget, type: string, fn: (e: E) => void, options?: AddEventListenerOptions | boolean) {
      target.addEventListener(type, fn as EventListener, options);
      binds.push([target, type, fn as EventListener, options]);
    }

    function getVisibleItems() {
      return items.filter((item) => !item.classList.contains('hidden'));
    }

    function updateGallery() {
      const visibleItems = getVisibleItems();
      if (!visibleItems.length) {
        track!.style.transform = 'translateX(0)';
        updateDots();
        return;
      }

      current = ((current % visibleItems.length) + visibleItems.length) % visibleItems.length;
      const activeItem = visibleItems[current];
      const viewport = document.getElementById('scrollGallery');
      const viewportCenter = viewport ? viewport.clientWidth / 2 : activeItem.offsetWidth / 2;
      const itemCenter = track!.offsetLeft + activeItem.offsetLeft + activeItem.offsetWidth / 2;
      track!.style.transform = `translateX(${viewportCenter - itemCenter}px)`;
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

    function goToSlide(index: number) {
      current = index;
      updateGallery();
    }

    function createDots() {
      const dotsContainer = document.getElementById('galleryDots');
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
      const dotsContainer = document.getElementById('galleryDots');
      if (!dotsContainer) return;
      dotsContainer.querySelectorAll('.gallery-dot').forEach((dot, index) => {
        dot.classList.toggle('active', index === current);
      });
    }

    if (nextBtn) on(nextBtn, 'click', next);
    if (prevBtn) on(prevBtn, 'click', prev);

    // Autoplay toggle button
    if (autoplayBtn) {
      on(autoplayBtn, 'click', () => {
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
    on(window, 'resize', updateGallery, { passive: true });

    // Search functionality
    const searchInput = document.getElementById('gallerySearchInput') as HTMLInputElement | null;
    const clearSearchBtn = document.getElementById('clearSearch');

    if (searchInput) {
      on(searchInput, 'input', () => {
        const searchTerm = searchInput.value.toLowerCase();
        items.forEach((item) => {
          const nameEl = item.querySelector('.certificate-name');
          const name = nameEl && nameEl.textContent ? nameEl.textContent.toLowerCase() : '';
          const matchesCategory = categoryFilter === 'all' || item.dataset.category === categoryFilter;
          item.classList.toggle('hidden', !(matchesCategory && name.includes(searchTerm)));
        });
        current = Math.min(1, getVisibleItems().length - 1);
        createDots();
        updateGallery();
      });
    }

    if (clearSearchBtn && searchInput) {
      on(clearSearchBtn, 'click', () => {
        searchInput.value = '';
        items.forEach((item) => {
          const matchesCategory = categoryFilter === 'all' || item.dataset.category === categoryFilter;
          item.classList.toggle('hidden', !matchesCategory);
        });
        current = Math.min(1, getVisibleItems().length - 1);
        createDots();
        updateGallery();
      });
    }

    // Category filter functionality
    const categoryBtns = Array.from(document.querySelectorAll<HTMLElement>('.category-btn'));
    categoryBtns.forEach((btn) => {
      on(btn, 'click', () => {
        const filter = btn.dataset.filter || 'all';
        categoryFilter = filter;
        const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';

        categoryBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        items.forEach((item) => {
          const nameEl = item.querySelector('.certificate-name');
          const name = nameEl && nameEl.textContent ? nameEl.textContent.toLowerCase() : '';
          const matchesCategory = filter === 'all' || item.dataset.category === filter;
          item.classList.toggle('hidden', !matchesCategory || !name.includes(searchTerm));
        });

        current = Math.min(1, getVisibleItems().length - 1);
        createDots();
        updateGallery();
      });
    });

    // Keyboard navigation
    on<KeyboardEvent>(document, 'keydown', (e) => {
      if (document.activeElement === searchInput) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        next();
      } else if (e.key === ' ' || e.key === 'Space') {
        e.preventDefault();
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

    on<TouchEvent>(track, 'touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    on<TouchEvent>(track, 'touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      handleSwipe();
    }, { passive: true });

    function handleSwipe() {
      const swipeThreshold = 50;
      const diff = touchStartX - touchEndX;
      if (Math.abs(diff) > swipeThreshold) {
        if (diff > 0) next();
        else prev();
      }
    }

    // Drag-to-scroll for desktop
    let isDown = false;
    let startX = 0;
    let dragScrollLeft = 0;

    const scrollGallery = document.getElementById('scrollGallery');
    if (scrollGallery) {
      on<MouseEvent>(scrollGallery, 'mousedown', (e) => {
        isDown = true;
        scrollGallery.style.cursor = 'grabbing';
        startX = e.pageX - scrollGallery.offsetLeft;
        dragScrollLeft = scrollGallery.scrollLeft;
      });

      on(scrollGallery, 'mouseleave', () => {
        isDown = false;
        scrollGallery.style.cursor = 'grab';
      });

      on(scrollGallery, 'mouseup', () => {
        isDown = false;
        scrollGallery.style.cursor = 'grab';
      });

      on<MouseEvent>(scrollGallery, 'mousemove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - scrollGallery.offsetLeft;
        const walk = (x - startX) * 2;
        scrollGallery.scrollLeft = dragScrollLeft - walk;
      });

      scrollGallery.style.cursor = 'grab';
    }

    // Lightbox functionality
    const lightbox = document.getElementById('lightbox');
    const lightboxImage = document.getElementById('lightboxImage') as HTMLImageElement | null;
    const lightboxTitle = document.getElementById('lightboxTitle');
    const lightboxDescription = document.getElementById('lightboxDescription');
    const lightboxCounter = document.getElementById('lightboxCounter');
    const lightboxClose = document.getElementById('lightboxClose');
    const lightboxPrev = document.getElementById('lightboxPrev');
    const lightboxNext = document.getElementById('lightboxNext');
    let lightboxIndex = 0;
    let lastFocusedElement: HTMLElement | null = null;

    // Open lightbox when clicking a gallery item
    items.forEach((item, index) => {
      on(item, 'click', () => {
        lastFocusedElement = document.activeElement as HTMLElement | null;
        lightboxIndex = index;
        updateLightbox();
        createThumbnails();
        if (lightbox) {
          lightbox.classList.add('active');
          document.body.style.overflow = 'hidden';
        }
        // Focus trap in lightbox
        setTimeout(() => lightboxClose?.focus(), 100);
      });
    });

    if (lightboxClose) {
      on(lightboxClose, 'click', () => {
        if (lightbox) lightbox.classList.remove('active');
        document.body.style.overflow = '';
        if (lastFocusedElement) lastFocusedElement.focus();
      });
    }

    // Close lightbox on escape key
    on<KeyboardEvent>(document, 'keydown', (e) => {
      if (e.key === 'Escape' && lightbox && lightbox.classList.contains('active')) {
        lightbox.classList.remove('active');
        document.body.style.overflow = '';
        if (lastFocusedElement) lastFocusedElement.focus();
      }
    });

    function updateLightbox() {
      const visibleItems = getVisibleItems();
      if (visibleItems.length === 0) return;

      const item = visibleItems[lightboxIndex % visibleItems.length];
      const img = item.querySelector('img');
      const name = item.querySelector('.certificate-name');

      if (img && lightboxImage) lightboxImage.src = img.src;
      if (name && lightboxTitle && lightboxDescription) {
        lightboxTitle.textContent = name.textContent;
        lightboxDescription.textContent = name.textContent;
      }
      if (lightboxCounter) lightboxCounter.textContent = `${lightboxIndex + 1} / ${visibleItems.length}`;
      updateThumbnails();
    }

    function createThumbnails() {
      const thumbnailStrip = document.getElementById('thumbnailStrip');
      if (!thumbnailStrip) return;

      thumbnailStrip.innerHTML = '';
      const visibleItems = getVisibleItems();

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
      document.querySelectorAll('.thumbnail-item').forEach((thumb, index) => {
        thumb.classList.toggle('active', index === lightboxIndex);
      });
    }

    if (lightboxPrev) {
      on(lightboxPrev, 'click', () => {
        const visibleItems = getVisibleItems();
        lightboxIndex = (lightboxIndex - 1 + visibleItems.length) % visibleItems.length;
        updateLightbox();
      });
    }

    if (lightboxNext) {
      on(lightboxNext, 'click', () => {
        const visibleItems = getVisibleItems();
        lightboxIndex = (lightboxIndex + 1) % visibleItems.length;
        updateLightbox();
      });
    }

    // Zoom functionality
    const zoomToggle = document.getElementById('zoomToggle');
    let zoomLevel = 1;

    if (zoomToggle) {
      on(zoomToggle, 'click', () => {
        zoomLevel = zoomLevel === 1 ? 2 : 1;
        if (lightboxImage) lightboxImage.style.transform = `scale(${zoomLevel})`;
        zoomToggle.innerHTML = zoomLevel === 1 ? '<i class="fas fa-search-plus"></i>' : '<i class="fas fa-search-minus"></i>';
      });
    }

    // Fullscreen functionality
    const fullscreenToggle = document.getElementById('fullscreenToggle');
    if (fullscreenToggle) {
      on(fullscreenToggle, 'click', () => {
        if (!document.fullscreenElement) {
          lightbox?.requestFullscreen();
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
    const shareOptions = Array.from(document.querySelectorAll<HTMLElement>('.share-option'));

    if (shareBtn && sharePanel) {
      on(shareBtn, 'click', () => {
        sharePanel.classList.toggle('active');
      });

      shareOptions.forEach((option) => {
        on(option, 'click', () => {
          const platform = option.dataset.platform;
          const title = lightboxTitle && lightboxTitle.textContent ? lightboxTitle.textContent : '';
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

    return () => {
      binds.forEach(([target, type, fn, options]) => target.removeEventListener(type, fn, options));
      if (autoplay) clearInterval(autoplay);
      document.body.style.overflow = '';
      track!.style.transform = '';
      const dotsContainer = document.getElementById('galleryDots');
      if (dotsContainer) dotsContainer.innerHTML = '';
      const thumbnailStrip = document.getElementById('thumbnailStrip');
      if (thumbnailStrip) thumbnailStrip.innerHTML = '';
      const sg = document.getElementById('scrollGallery');
      if (sg) {
        sg.style.cursor = '';
        sg.scrollLeft = 0;
      }
      if (lightbox) lightbox.classList.remove('active');
      if (sharePanel) sharePanel.classList.remove('active');
      items.forEach((item) => item.classList.remove('hidden'));
      document.querySelectorAll('.category-btn').forEach((b) => b.classList.remove('active'));
      const allBtn = document.querySelector('.category-btn[data-filter="all"]');
      if (allBtn) allBtn.classList.add('active');
      if (lightboxImage) lightboxImage.style.transform = '';
      if (zoomToggle) zoomToggle.innerHTML = '<i class="fas fa-search-plus"></i>';
      if (fullscreenToggle) fullscreenToggle.innerHTML = '<i class="fas fa-expand"></i>';
      if (autoplayBtn) {
        autoplayBtn.classList.remove('paused');
        autoplayBtn.innerHTML = '<i class="fas fa-pause"></i>';
        autoplayBtn.setAttribute('aria-label', 'Pause Autoplay');
      }
    };
  }, []);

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
