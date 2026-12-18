# Firmitas
**Structural Analysis Suite for Modern Engineering**

## Overview
Firmitas (Latin for Strength/Stability) is a client-side structural analysis toolkit built for civil and mechanical engineers and students. It provides real-time beam analysis with free-body reaction arrows, aligned internal force diagrams, step-by-step static equilibrium equations, and print-friendly PNG/CSV export in a calm dark interface (with an optional subdued light theme).

## Features
* **Beam Calculator** - Compute support reactions, shear force diagrams (SFD), bending moment diagrams (BMD), and deflection data for continuous beams with point, distributed (uniform and trapezoidal), and moment loads.
* **Presets** - One-click beam templates: Simply Supported, Cantilever, UDL, and Overhanging.
* **Free-Body Diagram & Aligned Charts** - Applied loads appear above the beam and support reactions below it with explicit direction arrows (`↑`/`↓`/`↺`/`↻`). Dashed load/support guides, nice x-axis ticks, and synced hover cursors align Preview, SFD, BMD, and Deflection vertically.
* **Step-by-Step Equilibrium Drawer** - Collapsible "Show equations" panel displaying equivalent point loads (including rectangle/triangle splits for trapezoids), `ΣFy = 0`, `ΣM = 0`, solved reactions, and a `1e-6` check against the FEM solver for statically determinate beams (`pin + roller` or single `fixed` support).
* **Export Ready** - Export raw nodal data to CSV or a print-friendly white-background PNG (including the free-body diagram with reaction arrows and aligned SFD/BMD/Deflection charts) via `html2canvas`.
* **Adaptive UI** - Flat dark engineering theme by default with a subdued off-white light theme toggle in the navbar, persisted in `localStorage`.

### Not Yet Implemented / Disabled
* **Truss Calculator** - A 2D Pratt truss template solver and diagram exist in the codebase, but the tab and route are currently commented out.
* **Deflection Curve Plot** - Deflection values are computed and exported to CSV, but the deflection chart currently renders axes/guides only.
* **Deflection Equations** - Only static equilibrium reaction equations are shown (not elastic-curve derivations).
* **Save / Load Configurations** - Only the theme preference is persisted in `localStorage`.

## Tech Stack
* Framework: React 19 + Vite 6 + TypeScript
* Styling: Tailwind CSS v4 (CSS custom properties / `@theme` tokens)
* Math Engine: Math.js + custom FEM stiffness solvers + pure static equilibrium module (`src/lib/equilibrium.ts`)
* Visualization: Recharts + inline SVG
* Export & Icons: html2canvas, Lucide React

## Quick Start
Get your local development environment running in seconds.

### Prerequisites
* Node.js (v18 or higher)
* npm

### Installation
```bash
git clone https://github.com/yourusername/firmitas.git
cd firmitas
npm install
npm run dev
```

### Scripts
* `npm run dev` - Start the Vite development server on port 3000
* `npm run lint` - Run TypeScript type-checking (`tsc --noEmit`)
* `npm run build` - Build the production bundle to `dist/`
* `npm run preview` - Preview the production build locally

## Contributing
Contributions to improve solver accuracy or UI performance are welcome.

1. Fork the Project.
2. Create your Feature Branch (`git checkout -b feature/NewFeature`).
3. Commit your Changes (`git commit -m 'Add NewFeature'`).
4. Push to the Branch (`git push origin feature/NewFeature`).
5. Open a Pull Request.
