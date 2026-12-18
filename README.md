# Firmitas

**Structural Analysis Site for Engineering Students**

## Overview

Firmitas is a client-side structural analysis tool for students. It gives real-time beam analysis with free-body diagrams, aligned shear and moment diagrams, the hand-calculation equations behind the reactions, and print-friendly exports.

<table>
  <tr>
    <td><img src="docs/screenshot1.png" alt="site ss" width="100%" /></td>
    <td><img src="docs/screenshot2.png" alt="site ss" width="100%" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshot3.png" alt="site ss" width="100%" /></td>
    <td><img src="docs/screenshot4.png" alt="site ss" width="100%" /></td>
  </tr>
</table>

## Features

- **Beam Calculator** - Reactions, shear force diagram (SFD) and bending moment diagram (BMD) for beams with point, distributed (uniform and trapezoidal) and moment loads.
- **Presets** - One-click templates: Simply Supported, Cantilever, UDL, Overhanging.
- **Free-Body Diagram** - Applied loads above the beam, reactions below, with direction arrows. Dashed guide lines and synced hover cursors keep the preview, SFD and BMD vertically aligned.
- **Equilibrium Drawer** - A collapsible "Show equations" panel with equivalent point loads, ΣFy = 0, ΣM = 0 and the solved reactions, with your actual numbers substituted. It is cross-checked against the solver for statically determinate beams (pin + roller, or a single fixed support).
- **Export** - CSV of the raw results, or a print-friendly white-background PNG of the diagrams.
- **Themes** - Dark by default, with a subdued light theme. The choice is saved in `localStorage`.

### Not Yet Implemented

- **Truss Calculator** - A solver and diagram for a 2D Pratt truss exist in the code, but the tab is commented out.
- **Deflection** - Computed by the solver and included in the CSV export, but there is no chart in the UI.
- **Save / Load** - Only the theme preference is persisted.

## Tech Stack

- React 19, Vite 6, TypeScript
- Tailwind CSS v4 (design tokens in CSS custom properties)
- Math.js with custom stiffness-matrix solvers, plus a separate static-equilibrium module (`src/lib/equilibrium.ts`)
- Recharts and inline SVG for diagrams
- html2canvas for PNG export, Lucide React for icons

## Quick Start

### Prerequisites

- Node.js 18 or higher
- npm

### Installation

```bash
git clone https://github.com/tusharynayaka/Firmitas.git
cd Firmitas
npm install
npm run dev
```

### Scripts

- `npm run dev` - Dev server on port 3000
- `npm run lint` - Type-check with `tsc --noEmit`
- `npm run build` - Production build to `dist/`
- `npm run preview` - Preview the production build

## Disclaimer

For educational and preliminary design use only. Verify results by hand or with certified software.

## Contributing

Contributions that improve solver accuracy or UI performance are welcome.

1. Fork the project.
2. Create a branch (`git checkout -b feature/NewFeature`).
3. Commit your changes (`git commit -m 'Add NewFeature'`).
4. Push the branch (`git push origin feature/NewFeature`).
5. Open a pull request.
