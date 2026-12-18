# Firmitas — Agent Working Log & Project Guide

## Project overview
Firmitas is a client-side structural analysis web app built with Vite, React 19, TypeScript, and Tailwind CSS v4.
It provides a real-time Beam Calculator (support reactions, shear force diagram, bending moment diagram, deflection setup, presets, step-by-step static equilibrium drawer, and CSV/PNG export) with a dark engineering-tool interface and a persisted light theme toggle.
The static equilibrium hand-calculation module lives in `src/lib/equilibrium.ts` (pure TypeScript, no React) and is rendered by `src/components/beam/EquilibriumSteps.tsx`.
A 2D Truss Calculator (Pratt truss template) exists in `src/components/truss/` and `src/lib/trussSolver.ts` but its tab and route are currently commented out in `src/components/common/Navbar.tsx` and `src/App.tsx`.

## Stack and commands
- **Build tool:** Vite 6 (`vite.config.ts`)
- **UI:** React 19, TypeScript 5.8, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`
- **Charts & export:** `recharts` 3, `html2canvas` 1.4.1
- **Math:** `mathjs` 15 (custom FEM stiffness solvers)
- **Commands:**
  - `npm run dev` — start Vite dev server on port 3000 (`0.0.0.0`)
  - `npm run lint` — run `tsc --noEmit` (note: `strict` is not enabled in `tsconfig.json`)
  - `npm run build` — production build to `dist/`
  - `npm run preview` — preview production build

## Design system
Feel: quiet, dense, precise instrument panel (CAD tool / code editor / terminal). Flat panels separated by 1px hairline borders rather than shadows. Dark theme is default (`data-theme="dark"`); light theme is subdued off-white (`data-theme="light"`), persisted in `localStorage` under `firmitas-theme`.

### Typography & shape
- **UI font (`--font-sans`):** `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`
- **Mono font (`--font-mono`):** `"JetBrains Mono", "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
- Use `.tabular-mono` (`font-family: var(--font-mono); font-variant-numeric: tabular-nums;`) on every number, unit, numeric input value, reaction readout, and chart axis tick.
- **Radii:** `--radius-sm: 4px`, `--radius-md: 5px`, `--radius-lg: 6px`. Never exceed 6px.
- **Headers:** uppercase micro-labels (`text-[11px] font-semibold uppercase tracking-widest`).
- **Motion:** minimal 120–150ms colour/border transitions only. No bounce, float, or chart entry animations (`isAnimationActive={false}`).

### Tokens (`src/index.css`)
All colour tokens use pure **hex or `rgba()`** values (no `oklch`, `oklab`, or `color-mix`) so `html2canvas` v1.4.1 can parse every colour reliably during PNG export.

| Token | Dark (default) | Light (`[data-theme="light"]`) | Purpose |
| --- | --- | --- | --- |
| `--color-surface` | `#111214` | `#efefeb` | Page background, chart/SVG stages |
| `--color-panel` | `#17181b` | `#f7f7f4` | Cards, navbar, footer, export container |
| `--color-panel-header` | `#1c1d21` | `#e9e9e4` | Panel header bars |
| `--color-input` | `#131417` | `#fbfbf9` | Input / select fields |
| `--color-subtle` | `#1e2025` | `#e6e6e0` | Recessed sub-cards, hover states |
| `--color-border` | `#2a2c32` | `#d2d2cb` | Default 1px hairline border |
| `--color-border-strong` | `#3a3d46` | `#b4b4ab` | Hover borders, dashed fallbacks |
| `--color-text` | `#e6e7ea` | `#1c1e21` | Primary text |
| `--color-text-secondary` | `#b4b7bf` | `#3f434a` | Section headers, secondary copy |
| `--color-muted` | `#8b909a` | `#5c616a` | Micro-labels, units, captions (≥ 4.5:1 AA) |
| `--color-accent` | `#5fb0bf` | `#1f6d7a` | Single restrained accent (active tab, focus, primary action) |
| `--color-accent-hover` | `#73bcc9` | `#185762` | Accent hover state |
| `--color-accent-subtle` | `rgba(95, 176, 191, 0.12)` | `rgba(31, 109, 122, 0.10)` | Active tab & subtle button tint |
| `--color-accent-border` | `rgba(95, 176, 191, 0.38)` | `rgba(31, 109, 122, 0.35)` | Subtle accent border |
| `--color-accent-contrast` | `#0e1112` | `#f7f7f4` | Text on solid accent buttons |
| `--color-danger` | `#d96b6b` | `#b33a3a` | Destructive action icon/text, error headings |
| `--color-danger-bg` | `rgba(217, 107, 107, 0.12)` | `rgba(179, 58, 58, 0.10)` | Destructive button hover bg |
| `--color-danger-border` | `rgba(217, 107, 107, 0.32)` | `rgba(179, 58, 58, 0.30)` | Destructive border tint |
| `--color-shear` | `#5c9bd1` | `#2b6ca3` | Shear Force Diagram stroke |
| `--color-shear-fill` | `rgba(92, 155, 209, 0.18)` | `rgba(43, 108, 163, 0.16)` | Shear Force Diagram area fill |
| `--color-moment` | `#d47a5e` | `#b54e32` | Bending Moment Diagram stroke |
| `--color-moment-fill` | `rgba(212, 122, 94, 0.18)` | `rgba(181, 78, 50, 0.16)` | Bending Moment Diagram area fill |
| `--color-deflection` | `#6bab8e` | `#2e7d5a` | Deflection Diagram stroke (reserved) |
| `--color-deflection-fill` | `rgba(107, 171, 142, 0.18)` | `rgba(46, 125, 90, 0.16)` | Deflection Diagram area fill (reserved) |
| `--color-load` | `#d46a6a` | `#b83d3d` | Point/distributed load arrows & labels |
| `--color-load-fill` | `rgba(212, 106, 106, 0.16)` | `rgba(184, 61, 61, 0.14)` | Distributed load polygon fill |
| `--color-moment-load` | `#cf9a49` | `#8c560d` | Applied moment arcs & truss vertical load arrows |
| `--color-reaction` | `#5da882` | `#1f6a47` | Support reaction arrows & labels on beam FBD |
| `--color-guide` | `rgba(168, 174, 184, 0.34)` | `rgba(70, 75, 84, 0.34)` | Faint vertical load/support guides across preview & charts |
| `--color-export-bg` | `#ffffff` | `#ffffff` | Print-friendly PNG export background |
| `--color-tension` | `#5da882` | `#1f6a47` | Truss tension members |
| `--color-compression` | `#d46a6a` | `#a83232` | Truss compression members |
| `--color-zero-force` | `#707580` | `#7a7f87` | Truss zero-force members |
| `--color-grid` | `#25272d` | `#dcdcd5` | Recharts gridlines |
| `--color-axis` | `#8b909a` | `#5c616a` | Recharts axis ticks & SVG dimension text |
| `--color-ref-line` | `#4a4e58` | `#9a9e95` | Recharts zero line & beam dimension ruler |
| `--color-beam-body` | `#343841` | `#c8c9c2` | Beam SVG body fill |
| `--color-beam-stroke` | `#7c828f` | `#4f545c` | Beam & support SVG stroke |
| `--color-support-fill` | `#202227` | `#e6e6e0` | Pin/roller/node SVG fill |
| `--color-fixed-line` | `#b4b7bf` | `#2d3138` | Fixed wall edge line & truss node stroke |
| `--color-hatch` | `#565b66` | `#7a7f87` | Fixed support hatch lines |
| `--color-tooltip-bg` | `#1f2126` | `#f7f7f4` | Recharts tooltip background |
| `--color-tooltip-border` | `#3a3d46` | `#b4b4ab` | Recharts tooltip border |

### DO NOT list
- No glassmorphism, `backdrop-blur`, frosted panels, or translucent cards
- No gradients on backgrounds, buttons, or text; no glows, neon shadows, or blurred blobs
- No `rounded-2xl` / `rounded-3xl` / pill cards, no drop-shadow stacks
- No emoji, decorative icon tiles, hero sections, or gratuitous badges
- No purple-to-blue or indigo-everywhere accents
- No hardcoded `bg-white`, `bg-slate-*`, `text-slate-*`, or hex colour literals inside `src/components/`
- No Tailwind v4 opacity modifiers on colour utilities inside exportable containers (they emit `color-mix(in oklab, ...)` which breaks `html2canvas` v1.4.1)

## Conventions
- Keep `src/index.css` as the single source of truth for colours.
- For SVG and Recharts attributes (`stroke`, `fill`, tooltips) and inline export backgrounds, read resolved CSS token values via `useThemeTokens()` (`src/hooks/useThemeTokens.ts`) rather than using hex literals or unresolvable CSS variables inside `html2canvas` targets.
- Use `.eng-input` for text/number inputs and `<select>` fields so borders and focus rings remain uniform.
- Give icon-only buttons clear `aria-label` attributes; mark purely decorative icons with `aria-hidden="true"`.
- Preserve export element IDs: `beam-diagrams-container` and `truss-diagram-container`.
- **Sign convention:** Keep solver signs untouched (`src/lib/beamSolver.ts`). Applied point/distributed loads use `−` downward (`↓`), `+` upward (`↑`). Applied moments use `−` clockwise (`↻`), `+` counter-clockwise (`↺`). Reaction force `r.R` uses `−` downward (`↓`), `+` upward (`↑`). Note: `beamSolver.ts` line 165 stores `M = -reactF[2 * node + 1]` (negated), so display reaction moment direction physically: `r.M < 0` → CCW (`↺`), `r.M > 0` → CW (`↻`). Always display explicit direction arrows (`↓` / `↑` / `↺` / `↻`) alongside unsigned magnitudes on diagrams and reaction readouts.
- **Beam FBD & chart alignment:** Applied loads stay strictly above the beam, support reactions strictly below it, with row staggering to avoid label overlap. `BeamPreview`, SFD, BMD, and Deflection share `PLOT_LEFT_OFFSET` (`56px`), `PLOT_RIGHT_OFFSET` (`24px`), `CHART_YAXIS_WIDTH` (`52px`), and `computeNiceTicks()` from `src/components/beam/beamChartLayout.ts`. All charts share `BEAM_SYNC_ID` for synced hover cursors and render faint vertical guide lines at interior load/support positions.
- **Print-friendly PNG export:** Beam PNG export renders an offscreen snapshot (`#beam-diagrams-print-export`) with `data-theme="light"`, class `.print-export` (pure `#ffffff` background, dark high-contrast text/lines), and `readTokensForTheme('light', true)` so the user's active dark theme never flickers. The exported PNG includes `BeamPreview` (with reaction arrows) aligned above SFD/BMD/Deflection. CSV export is unchanged.
- **Equilibrium drawer supported cases:** `src/lib/equilibrium.ts` computes step-by-step equations only for statically determinate beams with valid, finite, non-empty inputs: a `pin` + `roller` pair at distinct positions, or a single `fixed` support. All other cases (3+ supports, indeterminate, unstable, empty/invalid inputs) display the unsupported message and compute nothing. Moment convention inside the drawer matches `beamSolver.ts` (`↑ +Fy`, `↓ −Fy`, `↺ +M` CCW, `↻ −M` CW) about support `A` (left support); the solver check compares signed solver values within `1e-6` (`M_solver = -M_phys` for cantilevers) and logs `console.error` on any mismatch.
- Keep the commented-out Truss tab/route commented out unless explicitly asked to enable it.

## Do-not-touch list
Do not modify solver logic, types, or export utilities during UI changes:
- `src/lib/beamSolver.ts` (never modify — new analysis helpers go in separate files such as `src/lib/equilibrium.ts`)
- `src/lib/trussSolver.ts`
- `src/lib/exportUtils.ts`
- `src/types/beam.types.ts`
- `src/types/truss.types.ts`

## Change log

### 2026-12-18 — Calm dark engineering-tool UI redesign
- **What changed:**
  - Redesigned the UI into a flat, compact, warm-neutral dark theme (`#111214` / `#17181b` / `#1c1d21` / `#131417`) with 1px hairline borders, a single muted steel-teal accent (`#5fb0bf`), monospace tabular numbers, compact 4–6px radii, and subdued semantic engineering colours.
  - Added a subdued off-white light theme (`[data-theme="light"]`, `#efefeb` / `#f7f7f4`) with a theme toggle button in `Navbar`, persisted in `localStorage` (`firmitas-theme`). Added an inline pre-paint script in `index.html` to prevent theme flash on load.
  - Created `src/hooks/useThemeTokens.ts` to read resolved CSS variable strings from `:root` / `[data-theme]` via `MutationObserver`, keeping `src/index.css` as the single source of truth while giving Recharts, SVG elements, and `html2canvas` concrete hex/`rgba()` values.
  - Restyled app shell, footer, `Navbar` (removed filled indigo icon tile in favour of a crisp stroke mark), `BeamCalculator`, `BeamInputs`, `BeamPreview`, `BeamDiagrams`, `TrussCalculator`, `TrussInputs`, and `TrussDiagram`.
  - Added `aria-label` attributes to icon-only buttons, inputs, selects, and SVG diagrams, and explicit `tokens.panel` backgrounds on `#beam-diagrams-container` and `#truss-diagram-container` for clean PNG exports.
  - Replaced inline SVG icons in export buttons with `lucide-react` (`Table2`, `Download`) and added `Sun` / `Moon` for the theme toggle.
  - Updated `README.md` to match the actual stack (Vite + React 19 + Tailwind CSS v4 + Recharts + Math.js), dark/light theme support, disabled Truss tab, and absence of project save/load.
- **Files touched:**
  - `index.html`
  - `src/index.css`
  - `src/hooks/useThemeTokens.ts` (new)
  - `src/App.tsx`
  - `src/components/common/Navbar.tsx`
  - `src/components/beam/BeamCalculator.tsx`
  - `src/components/beam/BeamInputs.tsx`
  - `src/components/beam/BeamPreview.tsx`
  - `src/components/beam/BeamDiagrams.tsx`
  - `src/components/truss/TrussCalculator.tsx`
  - `src/components/truss/TrussInputs.tsx`
  - `src/components/truss/TrussDiagram.tsx`
  - `README.md`
  - `AGENTS.md` (created)
- **New tokens:** full dark and light token sets documented in the Design system table above (`surface`, `panel`, `panel-header`, `input`, `subtle`, `border`, `border-strong`, `text`, `text-secondary`, `muted`, `accent*`, `danger*`, `shear*`, `moment*`, `deflection*`, `load*`, `moment-load`, `tension`, `compression`, `zero-force`, `grid`, `axis`, `ref-line`, `beam-body`, `beam-stroke`, `support-fill`, `fixed-line`, `hatch`, `tooltip-bg`, `tooltip-border`).
- **Decisions made (and why):**
  - Chose pure hex/`rgba()` tokens and avoided Tailwind v4 opacity modifiers inside export containers because `html2canvas` v1.4.1 cannot parse `oklch()` / `oklab()` / `color-mix()`.
  - Used `useThemeTokens()` instead of `var(--color-*)` inside Recharts/SVG attributes so `html2canvas` reliably renders all diagram strokes, fills, and axes without needing to modify `src/lib/exportUtils.ts`.
  - Used system sans/mono font stacks so no new dependencies or external network requests were needed.
  - Restyled `TrussCalculator` container layout so `#truss-diagram-container` sits inside the bordered panel (fixing the mismatched split header card) while preserving the exact element ID and commented-out tab/route.
- **Deliberately left alone:**
  - All files in `src/lib/` (`beamSolver.ts`, `trussSolver.ts`, `exportUtils.ts`) and `src/types/` (`beam.types.ts`, `truss.types.ts`).
  - The commented-out Truss tab in `Navbar.tsx` and route in `App.tsx`.
  - The missing `<Area dataKey="d" ... />` series in the Deflection chart inside `BeamDiagrams.tsx` (pre-existing; left untouched to avoid changing chart behavior without approval).
  - The BMD `type="step"` curve style in `BeamDiagrams.tsx` and `beamSolver.ts` last-node `m: 0`.
  - Existing `addSupport` / `addLoad` handlers, 100ms debounced solve, empty-string number handling, and unstable-structure fallback message.
- **Known issues and follow-ups:**
  - **Pre-existing:** The Deflection chart in `src/components/beam/BeamDiagrams.tsx` computes `d` in mm and configures axes/grid/reference line/tooltip, but renders no `<Area dataKey="d" ... />` series (the `--color-deflection` and `--color-deflection-fill` tokens are already defined and ready).
  - **Pre-existing:** In `src/components/beam/BeamDiagrams.tsx`, the Bending Moment chart uses `type="step"` while Shear Force uses `type="monotone"` (typically swapped in beam diagrams).
  - **Pre-existing:** `src/components/beam/BeamInputs.tsx` computes `config.length / 2` in `addSupport`/`addLoad` which becomes `0` if `config.length` is `''`; `tsconfig.json` does not have `strict: true`, so `tsc --noEmit` does not flag it.
  - **Pre-existing:** `src/components/truss/TrussInputs.tsx` has an unused `config` prop and a dead `if (newPanels % 2 !== 0 && false)` branch; `TrussDiagram.tsx` defines unused `handleExportPNG`/`handleExportCSV` helpers.
  - **Pre-existing:** `package.json` includes unused template dependencies (`@google/genai`, `express`, `dotenv`, `motion`, `tsx`).

### 2026-12-18 — Second UI pass: sign convention, FBD reactions, aligned charts, print PNG export
- **What changed:**
  - **Sign convention (`BeamInputs`, `BeamPreview`):** Added helper text beneath load magnitude inputs (`− downward (↓), + upward (↑)` for point/UDL; `− clockwise (↻), + counter-clockwise (↺)` for moments) and live inline direction indicators (`↓`/`↑`/`↺`/`↻`) that update with the input sign. Fixed distributed load start-magnitude unit label to `kN/m`.
  - **Free-body diagram & reactions (`BeamPreview`):** Passed `result` as an optional prop. Applied loads (point, UDL/trapezoidal, moment) are drawn strictly above the beam with sign-accurate arrows/arcs and explicit magnitude + direction labels (e.g. `10 kN ↓`, `5 kN/m ↑`, `10 kNm ↺`). Support reactions render strictly below the beam in `--color-reaction` (sage-emerald, distinct from load red) with direction arrows (`Ry = 5 kN ↑`, flipping down if negative) and lower semicircular moment reaction arcs/labels (`M = 360 kNm ↺`) for fixed supports. Added horizontal edge-aware anchoring and vertical row staggering to prevent overlapping or clipped labels. Added matching x-axis ruler ticks at the bottom of the preview.
  - **Chart alignment & axes (`beamChartLayout.ts`, `BeamDiagrams`):** Created shared layout module defining `PLOT_LEFT_OFFSET` (56px), `PLOT_RIGHT_OFFSET` (24px), `CHART_YAXIS_WIDTH` (52px), `computeNiceTicks()` (1-2-5 sequence ending at beam length `L`), `getGuidePositions()`, and `BEAM_SYNC_ID`. Measured `BeamPreview` width via `ResizeObserver` so `x = 0` through `x = L` align pixel-for-pixel across preview, SFD, BMD, and Deflection at every viewport width. Added faint vertical dashed guide lines at interior load and support positions and synced hover cursors via `syncId`. Tightened vertical padding and chart heights (`h-36`) for better 1080p fit.
  - **Print-friendly PNG export (`BeamCalculator`, `useThemeTokens`, `index.css`):** Added `readTokensForTheme()` and optional `tokensOverride` support on `useThemeTokens()`. Clicking PNG mounts an offscreen `#beam-diagrams-print-export` snapshot with `data-theme="light"` and `.print-export` (`#ffffff` background, crisp dark text/axes), capturing both `BeamPreview` (with reaction arrows) and `BeamDiagrams` via `exportAsPNG` with zero visible flicker while keeping `#beam-diagrams-container` on the live UI and leaving `src/lib/exportUtils.ts` untouched.
- **Files touched:**
  - `src/index.css`
  - `src/hooks/useThemeTokens.ts`
  - `src/App.tsx`
  - `src/components/beam/beamChartLayout.ts` (new)
  - `src/components/beam/BeamInputs.tsx`
  - `src/components/beam/BeamPreview.tsx`
  - `src/components/beam/BeamDiagrams.tsx`
  - `src/components/beam/BeamCalculator.tsx`
  - `AGENTS.md`
- **New tokens:** `--color-reaction`, `--color-guide`, `--color-export-bg` (plus `.print-export` surface overrides in `src/index.css`).
- **Decisions made (and why):**
  - Chose unsigned magnitudes with explicit arrows (`10 kN ↓` rather than `-10 kN ↓`) on the FBD and reaction cards to avoid double-negative confusion while keeping signed numbers in inputs (solver unchanged).
  - Verified actual `beamSolver.ts` outputs via `tsx`: confirmed `M` reaction is stored negated (`-reactF[2*node+1]`), so fixed-at-0 cantilever with downward UDL returns `M = -360` while resisting physically CCW (`↺`), and fixed-at-12 returns `M = +360` resisting CW (`↻`). Applied moment sign verified positive = CCW (`↺`). Displayed physical rotation symbols consistently in both `BeamPreview` and reaction cards.
  - Used an offscreen `.print-export` snapshot instead of mutating `document.documentElement` during PNG export to guarantee zero flicker and include `BeamPreview` with reaction arrows without modifying `src/lib/exportUtils.ts`.
  - Used `ResizeObserver` on `BeamPreview` with explicit SVG pixel dimensions instead of a scaled `viewBox` so `56px` left / `24px` right offsets stay exact against Recharts' fixed `YAxis width={52}`.
- **Known issues and follow-ups:**
  - **Pre-existing:** Deflection chart in `BeamDiagrams.tsx` still has no `<Area dataKey="d" ... />` series (left untouched to avoid modifying chart data behaviour).
  - **Pre-existing:** BMD uses `type="step"` while SFD uses `type="monotone"`.
  - **Minor:** `html2canvas` v1.4.1 PNG export and live browser rendering could not be visually verified in-session because `chrome_devtools` MCP is unavailable.
  - **Minor:** Very narrow viewports (< 360px) may tighten label spacing in the beam FBD, though horizontal row staggering and edge anchoring mitigate overlaps.

### 2026-12-18 — Final UI pass: compact inputs, full-height load guides, equilibrium drawer, presets
- **What changed:**
  - **A1 Double sign encoding (`BeamInputs`):** Removed inline `↓`/`↑`/`↺`/`↻` icons from inside magnitude inputs so fields display only signed numbers (e.g. `-10`). Added muted dynamic feedback below each magnitude field (`Downward load` / `Upward load` / `Clockwise moment` / `Counter-clockwise moment`, blank for empty or `0`) alongside one static caption per load (`− downward, + upward` or `− clockwise, + counter-clockwise`). Preview keeps unsigned magnitudes with arrows (`10 kN ↓`).
  - **A2 Full-height load guide lines (`beamChartLayout.ts`, `BeamPreview`, `BeamDiagrams`):** Added `getLoadGuidePositions()` and drew thin dashed vertical guide lines at each point-load position and start/end of every distributed load through `BeamPreview` behind the beam/loads/reactions, matching the dashed guides drawn behind SFD, BMD, and Deflection curves. Tuned `--color-guide` opacity (`0.34`) for clear, subtle visibility in both dark and light themes.
  - **A3 Compact inputs (`BeamInputs`, `src/index.css`):** Replaced nested bordered cards with flat rows/blocks separated by 1px hairline dividers (`divide-y divide-border`), right-aligned number inputs with fixed narrow unit suffixes, tighter section padding, and hidden native number spinners on `.eng-input` while retaining `ArrowUp`/`ArrowDown` stepping.
  - **A4 Layout & sticky inputs (`BeamCalculator`, `BeamDiagrams`):** Set chart heights to `168px` (SFD/BMD) and `164px` (Deflection), tightened spacing between reaction cards and charts, and made the inputs column `xl:sticky xl:top-3 xl:self-start`.
  - **Part B Equilibrium drawer (`src/lib/equilibrium.ts`, `EquilibriumSteps.tsx`):** Added pure static-equilibrium hand-calculation module and collapsible `"Show equations"` drawer (collapsed by default, rendered under the reaction cards, excluded from the print PNG snapshot). Shows equivalent point loads (including rectangle+triangle split for same-sign trapezoids and two-triangle zero-crossing split for reversing trapezoids), `ΣFy = 0`, `ΣM_A = 0`, solved reactions, and a `1e-6` solver match check (logging `console.error` on any mismatch). Handles non-determinate/invalid cases with the exact unsupported message.
  - **Part C Presets (`BeamInputs`):** Added a `"Presets"` chip row at the top of the inputs panel (`Simply Supported`, `Cantilever`, `UDL`, `Overhanging`), reusing the exact existing cantilever example for `Cantilever` and removing the standalone bottom button. Each chip generates fresh `uuidv4()` IDs and calls only `onChange(...)`.
- **Files touched:**
  - `src/index.css`
  - `src/lib/equilibrium.ts` (new)
  - `src/components/beam/EquilibriumSteps.tsx` (new)
  - `src/components/beam/beamChartLayout.ts`
  - `src/components/beam/BeamInputs.tsx`
  - `src/components/beam/BeamPreview.tsx`
  - `src/components/beam/BeamDiagrams.tsx`
  - `src/components/beam/BeamCalculator.tsx`
  - `AGENTS.md`
  - `README.md`
- **Decisions made (and why):**
  - Sign feedback uses clean signed numeric inputs + muted text below to eliminate double-negative/icon clutter while keeping the solver's sign convention intact.
  - Moment convention in `equilibrium.ts` uses standard physical `CCW +` (`↺`) / `CW −` (`↻`) about left support `A`, and maps cantilever reaction `M` to the solver's negated sign (`M_solver = -M_phys`) solely for the `1e-6` verification check.
  - Kept the exact `1e-6` tolerance without loosening or hiding mismatches: note that `beamSolver.ts` uses `mathjs.inv()` on a 200-element stiffness matrix, which can introduce `~5.6e-6` floating-point error on large cantilever moments (`-360.000006` vs `-360`).
  - Excluded the `"Show equations"` drawer from `#beam-diagrams-print-export` so PNG exports remain compact and print-friendly whether the drawer is open or collapsed.
- **Known issues and follow-ups:**
  - **Pre-existing:** Deflection chart in `BeamDiagrams.tsx` still has no `<Area dataKey="d" ... />` series.
  - **Pre-existing:** BMD uses `type="step"` while SFD uses `type="monotone"`.
  - **Solver precision note:** Because `beamSolver.ts` uses `mathjs.inv()` on a 200-element stiffness matrix and a uniform midpoint approximation per element for trapezoidal loads, exact static equilibrium differs from the solver by `~1.4e-6–5.6e-6` on cantilever/overhanging (`mathjs.inv` conditioning) and `~3.9e-5–1.5e-4` on UDL/trapezoidal cases (`> 1e-6`). Per spec, the drawer keeps the strict `1e-6` tolerance and honestly flags those mismatches + logs `console.error` rather than hiding them. Ask before changing `beamSolver.ts` or loosening the tolerance.
  - **Minor:** Live browser verification (100% / 130% zoom, visual PNG/CSV download) remains unavailable in-session because `chrome_devtools` MCP is not loaded.

## Backlog
- Click-to-place and drag loads directly on the beam preview SVG
- Deflection equations (elastic curve / double-integration derivation)
- Truss tab (re-enable existing 2D Pratt truss calculator)
- Save/load configurations (localStorage or JSON import/export)
