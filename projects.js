// Projects Section Functionality
// - Scroll-triggered reveal (IntersectionObserver)
// - Staggered card animation via CSS custom property --i
// - Tab filtering with re-triggered reveal
// - Hover effects handled by CSS (no inline transform stacking)
document.addEventListener('DOMContentLoaded', function () {
  const projectTabs = document.querySelectorAll('.projects-tab');
  const projectBoxes = document.querySelectorAll('.project-box');

  // Assign staggered index to each card so CSS can compute transition-delay
  projectBoxes.forEach((box, index) => {
    box.style.setProperty('--i', index);
  });

  // Reveal all visible project cards (used by IntersectionObserver and after filtering)
  function revealProjects() {
    const visible = Array.from(projectBoxes).filter(
      (box) => getComputedStyle(box).display !== 'none'
    );
    visible.forEach((box, index) => {
      // Reset delay based on visible order so filtered lists stagger correctly
      box.style.setProperty('--i', index);
      box.classList.add('revealed');
    });
  }

  // Hide project cards (used before re-revealing after a filter change)
  function hideProjects() {
    projectBoxes.forEach((box) => {
      box.classList.remove('revealed');
    });
  }

  // Scroll-triggered reveal: observe each card individually.
  // (Observing the whole section fails on short viewports because the
  //  section is much taller than the viewport, so 15% of it is never visible.)
  const cardObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
        }
      });
    },
    { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
  );

  projectBoxes.forEach((box) => cardObserver.observe(box));

  // Tab filtering
  projectTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      projectTabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');

      const filterValue = tab.getAttribute('data-filter');

      // Hide first, then show matching cards with a staggered re-reveal
      hideProjects();

      projectBoxes.forEach((box) => {
        if (filterValue === 'all' || box.getAttribute('data-category') === filterValue) {
          box.style.display = 'flex';
        } else {
          box.style.display = 'none';
        }
      });

      // Re-reveal after the filter has been applied (small delay lets display settle)
      setTimeout(() => {
        revealProjects();
      }, 80);
    });
  });

  // Search functionality
  const searchInput = document.getElementById('projectSearch');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const query = searchInput.value.toLowerCase().trim();
      hideProjects();

      projectBoxes.forEach((box) => {
        const title = (box.querySelector('h3')?.textContent || '').toLowerCase();
        const desc = (box.querySelector('p')?.textContent || '').toLowerCase();
        const matches = title.includes(query) || desc.includes(query);
        box.style.display = matches ? 'flex' : 'none';
      });

      setTimeout(() => {
        revealProjects();
      }, 80);
    });
  }
});
