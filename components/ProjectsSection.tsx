// Projects section — markup only, copied 1:1 from index.html:598-630.
//
// `#stack` is filled at runtime by the projects renderer in script.js, which also
// owns the filter buttons and the search box below.
const FILTERS: { label: string; value: string; active: boolean }[] = [
  { label: 'All Projects', value: 'all', active: true },
  { label: 'AI / ML', value: 'AI/ML', active: false },
  { label: 'Web Development', value: 'Web Development', active: false },
  { label: 'Mobile Apps', value: 'Mobile Apps', active: false },
  { label: 'Data Science', value: 'Data Science', active: false },
  { label: 'Blockchain', value: 'Blockchain', active: false },
];

export default function ProjectsSection() {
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
