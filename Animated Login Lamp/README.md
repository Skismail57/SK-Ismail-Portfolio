# 💡 Animated Lamp Interactive Login

> A modern, atmospheric, and highly interactive authentication experience featuring a pull-switch vintage desk lamp with harmonic spring physics, dynamic tri-color cycling, real-time audio synthesis, and a sleek glassmorphic login interface.

---

## ✨ Features

- **💡 Interactive Pull-Switch Cord**
  - Realistic drag-to-pull cord mechanism powered by touch and pointer events.
  - Damped harmonic oscillator physics (`requestAnimationFrame`) for natural pendulum recoil.

- **🎨 Multi-Mood Tri-Color Cycling**
  - **1st Pull:** Warm Amber Gold *(Cozy Vintage Ambience)*
  - **2nd Pull:** Cyberpunk Cyan *(Modern Neon Vibe)*
  - **3rd Pull:** Electric Violet *(Dreamy Synthwave Glow)*
  - **4th Pull:** Lamp Turns Off *(Dark Room Atmosphere)*
  - Seamless CSS custom variable transitions without resetting particle states.

- **🔊 Procedural Audio Synthesizer (Web Audio API)**
  - Zero external `.mp3` or `.wav` dependencies.
  - Realistic mechanical switch snap, spring tension click, and subtle warm filament hum.
  - Soft UI button taps and harmonic success chimes.
  - Sound FX toggle with state memory.

- **✨ Volumetric Lighting & Atmospheric Particles**
  - 3D mouse tracking spotlight and subtle lamp head parallax tilt.
  - 30 dynamic floating fireflies / dust motes that stay alive and blend color in real-time.
  - Cozy ambient room background with window star clusters.

- **🔐 Modern Glassmorphism 2.0 Auth Card**
  - Seamless tab switching between **Sign In** and **Create Account**.
  - Interactive password visibility toggle (Show/Hide).
  - Live real-time password strength meter with animated color indicators.
  - Form validation, error shake animations, and interactive submit button spinner.
  - Vector SVG icons for Google and GitHub social logins.

---

## 🚀 Live Demo / Quick Start

This project is built using pure vanilla web technologies with **zero dependencies**.

### Option 1: Direct File Open
Simply double-click [`index.html`](index.html) or open it in any modern browser (Chrome, Edge, Firefox, Safari).

### Option 2: Local Development Server
Using Node.js:
```bash
# Start a local preview server
npx serve .
```

Using Python:
```bash
# Python 3
python -m http.server 3000
```

Then visit `http://localhost:3000` in your web browser.

---

## 📁 File Structure

```text
├── index.html       # Semantic HTML5 layout and SVG icons
├── style.css        # CSS3 variables, glassmorphic UI, lighting themes & animations
├── script.js        # Physics engine, Web Audio synthesis, and UI logic
└── README.md        # Documentation and design system overview
```

---

## 🎨 Color System & Design Tokens

Theme colors are declared using CSS Custom Properties in [`style.css`](style.css):

| Theme Name | Lamp Core Color | Beam Accent | Mood Vibe |
| :--- | :--- | :--- | :--- |
| **Warm Gold** *(Default)* | `#ffd54f` | `rgba(255, 235, 150, 0.85)` | Cozy, vintage study atmosphere |
| **Cyber Cyan** | `#00e5ff` | `rgba(128, 243, 255, 0.85)` | High-tech cyberpunk aesthetic |
| **Electric Violet** | `#d500f9` | `rgba(234, 128, 252, 0.85)` | Synthwave & midnight glow |

---

## 🛠️ Technology Stack

- **Markup:** HTML5 with semantic tags and accessible ARIA attributes.
- **Styling:** Vanilla CSS3 (Custom Properties, Backdrop Filters, Keyframe Animations, Flexbox/Grid).
- **Interactivity:** Vanilla JavaScript (ES6+).
- **Physics:** Damped harmonic spring oscillator via `requestAnimationFrame`.
- **Sound:** Web Audio API (OscillatorNode, GainNode, Frequency Ramps).
- **Icons:** Inline SVG icons.

---

## ⌨️ Accessibility (a11y)

- Pull switch supports keyboard interaction via <kbd>Space</kbd> or <kbd>Enter</kbd> when focused.
- All form controls and interactive buttons include descriptive `aria-label` and `aria-selected` attributes.
- Sound effects can be toggled on/off with the sound switch button at the top right.

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE). Feel free to use, modify, and share for your portfolio, reels, and projects!
