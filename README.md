<div align="center">

# S K Ismail — My Portfolio Website

Hi, I am **S K Ismail**, a Full Stack Web Developer and Python Backend Developer from Bengaluru, India.

I build fast, secure web applications with Python and Django, from clean user interfaces to powerful backend APIs, and I add smart AI features when a project needs them.

<table>
  <tr>
    <td align="center" width="76"><a href="https://github.com/Skismail57" title="GitHub"><img src="public/icons/skills/Neon%20Purple%20GitHub%20Glass%20Icon.png" width="54" height="54" alt="GitHub" /></a></td>
    <td align="center" width="76"><a href="https://www.linkedin.com/in/s-k-ismail-b5ba942b7" title="LinkedIn"><img src="public/icons/skills/Glowing%20Glass%20LinkedIn%20Icon.png" width="54" height="54" alt="LinkedIn" /></a></td>
    <td align="center" width="76"><a href="mailto:shaikhmismail66@gmail.com" title="Email"><img src="public/icons/skills/Neon%20Glass%20Gmail%20Icon.png" width="54" height="54" alt="Email" /></a></td>
    <td align="center" width="76"><a href="https://wa.me/918904851665" title="WhatsApp"><img src="public/icons/skills/Glossy%20Neon%20WhatsApp%20Icon.png" width="54" height="54" alt="WhatsApp" /></a></td>
    <td align="center" width="76"><a href="https://www.google.com/maps/place/Bengaluru,+India" title="Bengaluru, India"><img src="public/icons/skills/Glossy%20Neon%20Map%20Pin%20Icon.png" width="54" height="54" alt="Bengaluru, India" /></a></td>
  </tr>
</table>

<br>

**Live Site:** [sk-ismail-portfolio.onrender.com](https://sk-ismail-portfolio.onrender.com)

This README is written for anyone, technical or not. It explains what the site is, what each tool does, the ideas behind the code, and what every single file is for.

</div>

---

## Tech Stack

This is the exact stack the portfolio is built on, end to end — the page, the API behind it, the admin panel and the way it ships.

### Frontend

<table>
  <tr>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=nextjs" width="48" height="48" alt="Next.js" /><br>Next.js</td>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=react" width="48" height="48" alt="React" /><br>React</td>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=ts" width="48" height="48" alt="TypeScript" /><br>TypeScript</td>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=html" width="48" height="48" alt="HTML5" /><br>HTML5</td>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=css" width="48" height="48" alt="CSS3" /><br>CSS3</td>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=js" width="48" height="48" alt="JavaScript" /><br>JavaScript</td>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=threejs" width="48" height="48" alt="Three.js" /><br>Three.js</td>
    <td align="center" width="92"><img src="https://cdn.simpleicons.org/lottiefiles" width="42" height="42" alt="Lottie" /><br>Lottie</td>
    <td align="center" width="92"><img src="https://cdn.simpleicons.org/fontawesome" width="42" height="42" alt="Font Awesome" /><br>Font Awesome</td>
  </tr>
</table>

<sub>Next.js 16 renders the page and exports it to plain static files; React 19 supplies the components and TypeScript types the whole front end. The CSS stays hand-written and shared with the original design, so the look is unchanged. Three.js drives the About lock and the Contact globe, while the galaxy star-field is hand-written WebGL with no library at all; Lottie plays the isometric illustrations and Devicon supplies the tech icons shown on the page. The body fonts are self-hosted, but Orbitron is loaded from Google Fonts and Font Awesome from cdnjs, and a service worker keeps the site working offline.</sub>

### Backend

<table>
  <tr>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=nodejs" width="48" height="48" alt="Node.js" /><br>Node.js</td>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=express" width="48" height="48" alt="Express" /><br>Express</td>
  </tr>
</table>

<sub>Express middleware: <code>bcryptjs</code> (password hashing) · <code>express-session</code> (admin sessions) · <code>express-rate-limit</code> (brute-force protection) · <code>multer</code> (image uploads) · <code>cors</code> · <code>compression</code> · <code>body-parser</code> · <code>dotenv</code> · <code>geoip-lite</code> (visitor location lookup). Transactional email is sent through Resend's HTTPS API.</sub>

### Database

<table>
  <tr>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=mongodb" width="48" height="48" alt="MongoDB" /><br>MongoDB</td>
    <td align="center" width="92"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/mongoose/mongoose-original.svg" width="42" height="42" alt="Mongoose" /><br>Mongoose</td>
  </tr>
</table>

<sub>Mongoose models the data — projects, contact messages, gallery entries, admin users, analytics and an email log.</sub>

### Build & Tooling

<table>
  <tr>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=nextjs" width="48" height="48" alt="Next.js" /><br>Next.js</td>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=ts" width="48" height="48" alt="TypeScript" /><br>TypeScript</td>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=npm" width="48" height="48" alt="npm" /><br>npm</td>
    <td align="center" width="92"><img src="https://cdn.simpleicons.org/nodemon" width="42" height="42" alt="Nodemon" /><br>Nodemon</td>
    <td align="center" width="92"><img src="https://cdn.simpleicons.org/sharp" width="42" height="42" alt="Sharp" /><br>Sharp</td>
  </tr>
</table>

<sub>Next.js builds the page into `out/` (`npm run next:build`) and type-checks it with TypeScript in the same step · npm for dependencies and scripts · Nodemon for auto-restart while developing · Sharp (local only) generates the WebP images and resized widths.</sub>

### DevOps & Hosting

<table>
  <tr>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=git" width="48" height="48" alt="Git" /><br>Git</td>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=github" width="48" height="48" alt="GitHub" /><br>GitHub</td>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=githubactions" width="48" height="48" alt="GitHub Actions" /><br>GitHub Actions</td>
    <td align="center" width="92"><img src="https://cdn.simpleicons.org/render/46E3B7" width="42" height="42" alt="Render" /><br>Render</td>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=netlify" width="48" height="48" alt="Netlify" /><br>Netlify</td>
    <td align="center" width="92"><img src="https://skillicons.dev/icons?i=vercel" width="48" height="48" alt="Vercel" /><br>Vercel</td>
  </tr>
</table>

<sub>Render hosts the live site. GitHub Actions runs the syntax checks, tests and dependency audit on every push, then deploys the static build to Netlify. Vercel is kept as an alternative host.</sub>

---

## 1. What this website is

One page with nine sections, in a dark galaxy / neon theme, plus a password-protected admin panel behind it.

| Section | What is on it |
| --- | --- |
| Home | Introduction, the animated role line, quick links and buttons |
| About | Short bio behind an animated "unlock" 3D lock |
| Experience | Work history as a timeline of glowing cards |
| Tech Stack | Every tool I use, as official brand icons |
| My Skills | The six things I can do for you |
| Qualification | Education timeline |
| Projects | Filterable, searchable project cards with the tech used on each |
| Gallery | Certificates, internships and awards, in a carousel with a lightbox |
| Contact | Contact form, email, phone, WhatsApp and social links |

Behind the page sits a small server that does three jobs:

1. Serves the site files.
2. Accepts contact-form messages and stores them in the database.
3. Runs the admin panel, where I sign in with a password **and** a one-time code to manage projects, gallery items and site settings.

**Live address:** [https://sk-ismail-portfolio.onrender.com](https://sk-ismail-portfolio.onrender.com)

### Running it on your own computer

You need **Node.js 24 or newer** and a **MongoDB** database (a free MongoDB Atlas cluster is fine).

```sh
npm ci                 # install the exact locked dependencies (once)
copy .env.example .env # Windows;  use:  cp .env.example .env  on macOS/Linux
npm run next:build     # build the site into out/ — the folder the server publishes
npm start              # start the server, then open http://localhost:3000
```

Fill in `.env` before starting. The admin account is only created when `DEFAULT_ADMIN_EMAIL` and `DEFAULT_ADMIN_PASSWORD` are set — the code never ships with a built-in password.

| Command | What it does |
| --- | --- |
| `npm start` | Runs the site and the API on `http://localhost:3000`. |
| `npm run dev` | The same, but restarts by itself every time a file changes. |
| `npm run next:build` | Builds the Next.js site into `out/` — the HTML the server actually publishes. |
| `npm run next:dev` | Runs the Next.js dev server on its own, with hot reload, for front-end work. |
| `npm run optimize-images` | Prepares the photographs (see section 6). |
| `npm run check` | Checks every JavaScript file for syntax mistakes. |
| `npm test` | Runs the unit and backend smoke tests. |
| `npm run check-nav` | Opens the built site in a phone-sized browser and checks the menu opens, closes on Escape and on a link tap, and every link is a full-size tap target. |
| `npm run check-overflow` | Opens the built site at 15 screen sizes and fails if the page ever scrolls sideways. |
| `npm run audit-mobile` | A deep mobile report: sideways overflow, clipped text, overlapping blocks, small tap targets, tiny text. |
| `npm run audit-detail` | Prints the measured geometry of every section at one screen size, for chasing a layout problem. |
| `npm audit --omit=dev` | Lists known security advisories in the packages used in production. |

The four browser commands above (`check-nav`, `check-overflow`, `audit-mobile`, `audit-detail`) read the **built** site, so run `npm run next:build` first. The browser they drive is a one-time install: `npx playwright install chromium`.

---

## 2. The technologies, in plain words

| Tool | What it actually does here |
| --- | --- |
| Next.js 16 | Builds the page. It renders the App Router tree to plain HTML/CSS at build time (into `out/`) and hydrates it in the browser, so what ships is still just static files. |
| React 19 | The component model behind the page: every section, and every piece of interactive behaviour, is a component. |
| TypeScript | Type-checks the whole front end. The page, its components and the build config are `.tsx` / `.ts`. |
| HTML / CSS / JavaScript | The markup, the styling and the browser behaviour. The CSS is still hand-written and shared with the original design, so the look is unchanged. |
| Three.js | Draws the heavier 3D layer: the animated lock in the About section and the holographic globe, satellites and data streams in the Contact section, all rendered by the graphics card. It is pulled in lazily from `public/vendor/three.module.js`, so the ~2 MB never enters the main bundle. |
| WebGL, no library | The galaxy star-field behind the page. [galaxy-stars.js](public/galaxy-stars.js) is hand-written WebGL — it talks to the graphics card directly and does not use Three.js. |
| Lottie | Plays the small isometric illustrations next to Experience and Qualification. |
| Font Awesome | The line icons used in buttons and headings. |
| Node.js 24 | Runs the server-side code. |
| Express 4 | The web server. It answers requests: give me the page, save this message, list my projects. |
| MongoDB + Mongoose | Where the data lives — contact messages, projects, gallery entries, admin users. Mongoose describes the shape each record must have. |
| express-session | Remembers that I am signed in to the admin panel as I move between admin pages. |
| bcryptjs | Scrambles passwords so the stored value can never be read back, only checked. |
| express-rate-limit | Slows down anyone hammering the API, which blocks brute-force login attempts. |
| multer | Handles image uploads from the admin panel. |
| Resend (HTTPS API) | Sends the login verification code and the contact-form notification emails. Render's free tier blocks normal mail ports, so mail goes over the normal web port instead. |
| geoip-lite | Turns a visitor's IP address into a country and city for the visitor statistics. |
| Sharp | Runs only on my machine, never on the website. It resizes and converts the photographs. |
| Render | The host. Every time I push a change to GitHub, Render rebuilds and puts the new version live. |
| Netlify / Vercel | Alternative hosts, configured but not the primary one. |
| GitHub Actions | Runs the checks on every push, and pings the site every 10 minutes so the free Render instance never falls asleep. |

---

## 3. The ideas behind the code

Short explanations of the concepts a developer would look for.

**One page, many sections.** The site loads once. Every menu item jumps to a section instead of fetching a new page, so nothing flashes and the scroll feels continuous.

**Progressive enhancement.** Everything decorative is optional. The page is fully readable and usable without WebGL, without the 3D videos, without the animations and without JavaScript-heavy extras.

**Graceful fallbacks.** Every part that could fail has a plan B. No WebGL support? The hand-drawn SVG lock stays instead of the 3D one. Slow connection? The background videos are never downloaded at all. Server unreachable? The projects list falls back to the copy built into the page. The visitor never sees something broken.

**Self-hosted fonts.** The fonts are bundled inside the site rather than fetched from Google's servers, so no outside company sees who visits and there is no delay waiting on a font CDN.

**Design tokens.** The colours, spacing and glow values are declared once as CSS variables and reused everywhere. Changing the accent colour is a one-line edit, not a hunt through thousands of lines.

**Responsive images.** Each photograph exists as a WebP next to its original PNG fallback, and the markup offers both plus a set of widths. A phone downloads a small file where a large monitor gets the full picture.

**Deferred background video.** Each background clip ships with `preload="none"` and no autoplay. It is only fetched and started on devices that pass a capability check, and small screens get a lighter re-encode.

**Animation that stays smooth.** Animations only ever change two things: position and transparency. Those two are handled by the graphics card rather than the main processor, which is why scrolling stays smooth instead of stuttering.

**Offline support.** A service worker caches the site, so a repeat visit loads faster. If the server is down, the visitor sees a friendly "unplugged" page instead of a browser error.

**Accessibility.** Every interactive control is reachable with the Tab key, focused items show a clear outline, images carry text descriptions, and every decorative animation switches off if the visitor's device asks for reduced motion.

**Security.** Passwords are hashed, sessions are signed with a long secret, the API is rate-limited, uploads are restricted by type and size, admin pages are marked `noindex`, and the admin sign-in needs a second factor on top of the password.

---

## 4. What every file does

### Root folder

| File | What it is for |
| --- | --- |
| [style.css](style.css) | The main look — colours, layout, cards, buttons, glow effects and animations. Imported by `app/layout.tsx` and folded into the build. |
| [gallery.css](gallery.css) | Styling for the certificate carousel and the lightbox. Also imported by `app/layout.tsx`. |
| [preloader.css](preloader.css) | The styling for the loading animation that plays before the page appears. |
| [next.config.ts](next.config.ts) | The Next.js settings: static export into `out/`, unoptimized images (the markup ships its own `<picture>`/`srcset`), strict mode. |
| [tsconfig.json](tsconfig.json) | The TypeScript settings for the app. |
| [package.json](package.json) | The project's ID card: its name, the `npm run` commands, and the outside code it needs. |
| [package-lock.json](package-lock.json) | Records the exact versions installed, so the site builds identically on any machine. Never edited by hand. |
| [.env.example](.env.example) | A template listing every setting the server expects. Copy it to `.env` and fill it in. |
| [.node-version](.node-version) | Tells the host which Node.js version to use (24). |
| [netlify.toml](netlify.toml) | Netlify's settings: security headers and long caching for static files. |
| [vercel.json](vercel.json) | Vercel's settings: which service answers which address. |
| [.gitignore](.gitignore) | The list of things Git should ignore — installed packages, `.env`, local backups. |
| [.netlifyignore](.netlifyignore) / [.vercelignore](.vercelignore) | Files the two alternative hosts should not upload. |
| [.gitattributes](.gitattributes) | Keeps line endings consistent across machines. |
| README.md | This file. |

The original single-file site (`index.html`, `script.js`, `three-d-effects.js`, `three-scenes.js`, `galaxy-stars.js`, `preloader.js`, `contact-handler.js`, `sw.js`, `auth-fonts.css`) no longer sits at the repo root: each one is either fully ported into a React component under `components/` or now lives only under `public/` where the server serves it. The three stylesheets above stay at the root because `app/layout.tsx` imports them directly.

### `app/` and `components/` — the page itself

| File | What it is for |
| --- | --- |
| [layout.tsx](app/layout.tsx) | The page shell: the `<title>`/`<meta>` metadata, the three stylesheets, the fixed galaxy canvas and the one `/public` script that is left. |
| [page.tsx](app/page.tsx) | The page, assembled in order (header → hero → About → … → footer), followed by the behaviour components that are mounted with it. |
| `components/*.tsx` | One file per section (Navbar, AboutSection, ExperienceSection, TechStackSection, SkillsSection, QualificationSection, ProjectsSection, GallerySection, ContactSection, FooterSection) and one per behaviour (Preloader, EncryptionLock, TiltEffects, Gallery3DEffects, ProjectCoverEffects, ContactAvatarTilt, ContactParticles, ThreeScenes, ScrollEffects, RevealObserver, SmoothScroll, GlowEffects, BackgroundVideos, TypingEffects, AnchorNavFocus, AboutReadMore, ProjectsChips, RumBeacon, ServiceWorkerRegistration). Most render nothing — they only attach an effect. |

### `.github/workflows/`

| File | What it is for |
| --- | --- |
| [ci.yml](.github/workflows/ci.yml) | On every push: install dependencies, check syntax, run the tests, audit dependencies, then deploy the static site to Netlify if the repository secrets are configured. |
| [keepalive.yml](.github/workflows/keepalive.yml) | Pings the health address every 10 minutes so the free Render instance does not fall asleep. |

### `scripts/`

| File | What it is for |
| --- | --- |
| [optimize-images.mjs](scripts/optimize-images.mjs) | Run by `npm run optimize-images`. Makes the WebP versions and the smaller widths of every photograph. Reads the cover list from `components/ProjectsSection.tsx` and the rest of the images from the built `out/index.html`. |
| [check-syntax.mjs](scripts/check-syntax.mjs) | Run by `npm run check`. Walks every JavaScript file and reports syntax errors. |
| [check-nav.mjs](scripts/check-nav.mjs) | Run by `npm run check-nav`. Opens the built site at eight widths and checks the menu opens, closes and stays inside the screen. |
| [check-overflow.mjs](scripts/check-overflow.mjs) | Run by `npm run check-overflow`. Fails if the page scrolls sideways at any of 15 screen sizes. Takes an optional page path, so it can also check a standalone page from the repository root. |
| [audit-mobile.mjs](scripts/audit-mobile.mjs) | Run by `npm run audit-mobile`. The long mobile report — overflow, clipped text, overlaps, small tap targets, tiny text. Add `-- --json` for machine-readable output. |
| [audit-detail.mjs](scripts/audit-detail.mjs) | Run by `npm run audit-detail`. Dumps the geometry of every section at one width, for tracking down a layout problem. |

All four browser scripts serve the built site out of `out/` over a local HTTP server, so they need `npm run next:build` first. They use the `playwright` package (a dev dependency).

### `Admin Panel/` — the private control room

| File | What it is for |
| --- | --- |
| [server.js](Admin%20Panel/server.js) | The server itself: the API routes, the database connection, sessions, rate limiting, uploads, email and the static file serving. |
| [admin-login.html](Admin%20Panel/admin-login.html) | The sign-in page. |
| [admin-auth.js](Admin%20Panel/admin-auth.js) | Handles sign-in, the second factor, and the forgot-password flow. |
| [admin-2fa.html](Admin%20Panel/admin-2fa.html) / [otp-verification.html](Admin%20Panel/otp-verification.html) | The screens that ask for the one-time code sent to my email. |
| [admin-dashboard.html](Admin%20Panel/admin-dashboard.html) | The dashboard: projects, gallery, messages, visitor statistics, backups. |
| [script.js](Admin%20Panel/script.js) / [style.css](Admin%20Panel/style.css) | The dashboard's behaviour and look. |
| [forgot-password.html](Admin%20Panel/forgot-password.html) / [set-new-password.html](Admin%20Panel/set-new-password.html) / [forgot-password-success.html](Admin%20Panel/forgot-password-success.html) | The password-reset screens. |
| [admin-fonts.css](Admin%20Panel/admin-fonts.css) + `fonts/` | The admin panel's own bundled fonts. |

### `models/` and `Admin Panel/models/`

| File | What it is for |
| --- | --- |
| [User.js](models/User.js) | The admin account: hashed password, email, role. |
| [Contact.js](models/Contact.js) | One row per contact-form message. |
| [Project.js](models/Project.js) | One row per project: title, category, description, tech used, links, image, order. |
| [Analytics.js](models/Analytics.js) | One row per counted visit, for the visitor statistics. |
| [Email.js](models/Email.js) | A log of the emails the site has sent. |

### `utils/`, `migrations/` and `test/`

| File | What it is for |
| --- | --- |
| [visitorTracking.js](utils/visitorTracking.js) | Counts a visit once per visitor, ignores bots and static files, and records the visitor's IP address, browser (user-agent), the page visited, and the country and city that geoip-lite derives from the IP. |
| `backup.js`, `migration.js`, `queryOptimizer.js` | The admin helpers: database backups, running migrations, and keeping slow queries fast. |
| [001-initial-setup.js](migrations/001-initial-setup.js) | The first database migration. |
| `server-smoke.test.js`, `visitor-tracking.test.js` | The automated tests run by `npm test`. |

### `public/` — the asset library

Next.js copies this folder into `out/` untouched and the server serves it from the site root, so `public/fonts/poppins-400.woff2` is reached as `/fonts/poppins-400.woff2`. Every asset folder lives inside `public/`.

| File | What it is for |
| --- | --- |
| [galaxy-stars.js](public/galaxy-stars.js) | The star-field behind the whole page. Hand-written WebGL — it talks to the graphics card directly and does not use Three.js. |
| [sw.js](public/sw.js) | The service worker: caches the site so repeat visits load faster, and serves the `unplugged/` page when the server cannot be reached. |
| `icons/*.svg` | The official brand icons for the Tech Stack section (Devicon set), each with an original colour version. |
| `icons/skills/*` | The six skill illustrations, plus the neon social icons. |
| `icons/nav/*`, `icons/social/*` | The small navigation and social icons. |
| `assets/lottie/experience.js`, `assets/lottie/study.js` | The two isometric animations. |
| `vendor/three.module.js`, `vendor/three.core.js`, `vendor/lottie.min.js` | Three.js and Lottie, stored inside the project rather than loaded from someone else's server. |
| `fonts/*.woff2` | The self-hosted font files. |
| `videos/*.webm` | The background clips, each in a full-size and a lighter phone version. |
| `images/*` | The profile photo, project covers and certificate scans, as WebP with PNG fallbacks. |
| `resume/S_K_Ismail_Resume.pdf` | My CV. The Resume button downloads this file. |

### `unplugged/`, `404 Unplugged/` and `Animated Login Lamp/`

| Folder | What it is for |
| --- | --- |
| `unplugged/` | The friendly offline / not-found page. No internet, no computer. Plug the cable back in and the page comes to life. |
| `404 Unplugged/` | The server-side wiring that serves the unplugged page for unknown addresses. |
| `Animated Login Lamp/` | A standalone animation-study project: a desk lamp you switch on by pulling its cord. Kept here as a separate experiment. |

---

## 5. Changing the words

Almost every word on the site lives in the section components under `components/` — the hero and the top of the page are in [page.tsx](app/page.tsx), the About copy in [AboutSection.tsx](components/AboutSection.tsx), the footer in [FooterSection.tsx](components/FooterSection.tsx), and so on. Open the component for the section you want, find the text between the tags, edit it, save, and the dev server refreshes.

Three rules so nothing breaks:

- Keep the opening and closing tags around your text (`<p>your text</p>` — the same tags, now in JSX).
- Watch the characters JSX gives a special meaning to: `{`, `}`, `<` and `&`. If you need one as literal text, escape it (`{'{'}` or `&amp;`).
- Only edit the text, never the attributes like `id="about"` or `href="#contact"` — the menu and the styling are wired to them.

The **projects** are the exception. They are stored in the database and can be edited without touching any code (see section 8).

---

## 6. Changing your photo

1. Replace `public/images/your-photo.png` with your largest original.
2. Run `npm run next:build`, then `npm run optimize-images`.

That rebuilds `public/images/your-photo-800.webp` and `public/images/your-photo-1400.webp`, which the About section picks up automatically.

Worth knowing: enlarging a photo cannot add detail the camera never captured. The script only ever shrinks — it never stretches a photo beyond its real pixels, because that only makes it blurrier.

---

## 7. Changing your CV

The button already works: it downloads `resume/S_K_Ismail_Resume.pdf`.

To use a newer copy, replace that file keeping the same name. To use a different name or location, update this line in [page.tsx](app/page.tsx) (the Contact section has a second link to the same file in [ContactSection.tsx](components/ContactSection.tsx)):

```jsx
<a href="/resume/S_K_Ismail_Resume.pdf" download="S_K_Ismail_Resume.pdf" className="btn btn--secondary">
```

Remove the whole `<a>` block to hide the button.

---

## 8. Adding projects

Projects are managed from the admin panel, not from code.

1. Sign in at `/admin`.
2. Open the Projects tab and add a project: title, category, description, the tech used, a cover image, and the links.
3. Save. The card appears on the site immediately.

Under the hood [ProjectsSection.tsx](components/ProjectsSection.tsx) asks the server for `/api/projects` when it loads. If the server is not reachable, the copy bundled into that component is shown instead, so the section is never empty — it just will not show your newest edits until the server is back.

| Field | What it does |
| --- | --- |
| `repo` | Adds a **View code** button that links to the GitHub repository. |
| `live` | Adds a **Visit site** button that links to the running app. |
| `tools` | The small icon chips shown along the bottom of the card. |
| `category` | Which filter button the card answers to: AI/ML, Web Development, Mobile Apps, Data Science, or Blockchain. |

---

## 9. The admin panel

| Feature | What it does |
| --- | --- |
| Two-factor sign-in | A password alone is not enough — a one-time code is emailed and must be entered before the dashboard opens. |
| Projects | Add, edit, reorder and delete the project cards. |
| Gallery | Manage the certificates and awards shown in the carousel. |
| Messages | Read the contact-form messages that visitors send. |
| Visitor statistics | Counts of visits, countries and pages. The server records the visitor's IP address, browser, page and location; the page also beacons Core Web Vitals speed measurements to `/api/rum`. No cookies and no third-party analytics — the data is collected by this server, not by an analytics company. |
| Backups and migrations | Save a copy of the database, or apply a schema change safely. |

The admin pages are marked `noindex`, never cached by the browser, and the sign-in route is rate-limited on top of the second factor.

---

## 10. Publishing

The site publishes itself. Push to GitHub and Render does the rest.

```sh
git add .
git commit -m "describe what you changed"
git push
```

Wait about a minute, then refresh the live address. Progress is visible on the host's Deployments tab.

One-time setup, in the browser: create a Render **Web Service** from this repository. Set the build command to `npm ci --include=dev && npm run next:build`, the start command to `npm start`, and the health check to `/api/health`.

The `--include=dev` is not optional. Render installs with `NODE_ENV=production`, which makes a plain `npm ci` skip dev dependencies — and Next.js and TypeScript are both dev dependencies, so the build would have nothing to compile with. The build also has to produce `out/`, because that exported folder — not the repository root — is what the server publishes.

Never commit `.env`. Generate a fresh session secret with:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

If the live address ever changes, update it in the header of this README.

---

## 11. Address, HTTPS and privacy

**HTTPS.** The host turns on the padlock automatically and renews it for you. Nothing to set up, nothing to pay.

**Your IP address.** A site like this never reveals it. The files sit on the host's servers around the world and visitors only ever connect to those. Your home connection is not involved once the site is published.

**Your visitors' privacy.** The visitor statistics are counted on my own server rather than by an analytics company, and ordinary visitors get no cookie and are not followed across other sites. What the server does record for each counted visit is the IP address, the browser (user-agent), the page visited, the country and city that geoip-lite derives from the IP, and the time. The page also beacons load-speed measurements — TTFB, FCP, LCP and CLS — to `/api/rum`. Two third-party servers are called by the browser directly: Google Fonts (for Orbitron) and cdnjs (for Font Awesome). Everything else is self-hosted.

**Secrets.** Passwords are hashed and never stored in readable form; API keys and the session secret live only in the host's environment settings; the database backups are excluded from Git because they contain real records.

**A custom domain later.** If you buy something like `skismail.com`, turn on WHOIS privacy at the registrar so your name, address and phone number stay off the public record. Most registrars include it free.

---

<div align="center">

**Built and maintained by S K Ismail** · Bengaluru, India

<br>

<table>
  <tr>
    <td align="center" width="170">
      <a href="https://github.com/Skismail57" title="GitHub">
        <img src="public/icons/nav/github.png" width="46" height="46" alt="GitHub" /><br>
        <b>GitHub</b>
      </a>
    </td>
    <td align="center" width="170">
      <a href="https://www.linkedin.com/in/s-k-ismail-b5ba942b7" title="LinkedIn">
        <img src="public/icons/nav/linkedin.png" width="46" height="46" alt="LinkedIn" /><br>
        <b>LinkedIn</b>
      </a>
    </td>
    <td align="center" width="170">
      <a href="mailto:shaikhmismail66@gmail.com" title="Email">
        <img src="public/icons/nav/gmail.png" width="46" height="46" alt="Email" /><br>
        <b>Email</b>
      </a>
    </td>
  </tr>
</table>

</div>
