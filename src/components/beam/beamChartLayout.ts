import type { BeamConfig } from '../../types/beam.types';

/**
 * Shared horizontal plot layout constants so BeamPreview, SFD, BMD,
 * and Deflection align to the exact same x-pixel at every viewport width.
 */
export const CHART_MARGIN_LEFT = 4;
export const CHART_YAXIS_WIDTH = 52;
export const CHART_MARGIN_RIGHT = 24;
export const CHART_MARGIN_TOP = 6;
export const CHART_MARGIN_BOTTOM = 0;

/** Total pixels from left edge of the diagram stage box to x = 0. */
export const PLOT_LEFT_OFFSET = CHART_MARGIN_LEFT + CHART_YAXIS_WIDTH; // 56px
/** Total pixels from right edge of the diagram stage box to x = L. */
export const PLOT_RIGHT_OFFSET = CHART_MARGIN_RIGHT; // 24px

export const BEAM_SYNC_ID = 'firmitas-beam-diagrams';

/**
 * Choose clean 1-2-5 x-axis ticks spanning [0, length].
 * Prefers a step that evenly divides length (3–10 intervals),
 * always ending with `length` as the final tick.
 */
export function computeNiceTicks(rawLength: number | ''): number[] {
  const L = Math.max(0.1, Number(rawLength) || 0.1);
  const exp = Math.floor(Math.log10(L));

  const candidates: number[] = [];
  for (let e = exp - 2; e <= exp; e++) {
    const base = Math.pow(10, e);
    candidates.push(1 * base, 2 * base, 5 * base);
  }

  const isDivisible = (step: number) => {
    const count = L / step;
    return count >= 3 && count <= 10 && Math.abs(count - Math.round(count)) < 1e-6;
  };

  let step = candidates.find(c => isDivisible(c) && L / c <= 8);
  if (!step) {
    step = candidates.find(c => isDivisible(c));
  }
  if (!step) {
    step = candidates.find(c => L / c <= 8) ?? candidates[candidates.length - 1];
  }

  const ticks: number[] = [];
  const count = Math.floor((L + 1e-9) / step);
  for (let i = 0; i <= count; i++) {
    ticks.push(Number((i * step).toFixed(4)));
  }

  const roundedL = Number(L.toFixed(4));
  const last = ticks[ticks.length - 1];
  if (Math.abs(last - roundedL) > 1e-4) {
    // Avoid a cramped penultimate tick directly next to L
    if (ticks.length > 1 && roundedL - last < step * 0.35) {
      ticks.pop();
    }
    ticks.push(roundedL);
  }

  return ticks;
}

/**
 * Collect sorted unique x positions for point loads and start/end of distributed loads
 * (includes endpoints 0 and L for drawing guide lines in the beam preview and charts).
 */
export function getLoadGuidePositions(config: BeamConfig, includeEndpoints = false): number[] {
  const L = Math.max(0.1, Number(config.length) || 0.1);
  const seen = new Set<number>();

  const addPos = (val: number | '' | undefined) => {
    if (val === '' || val === undefined) return;
    const x = Number(val);
    if (!Number.isFinite(x)) return;
    if (x < -1e-4 || x > L + 1e-4) return;
    if (!includeEndpoints && (x <= 1e-4 || x >= L - 1e-4)) return;
    seen.add(Number(Math.min(L, Math.max(0, x)).toFixed(3)));
  };

  config.loads.forEach(l => {
    addPos(l.x);
    if (l.type === 'distributed') addPos(l.endX);
  });

  return Array.from(seen).sort((a, b) => a - b);
}

/**
 * Collect sorted unique interior x positions for supports and loads
 * (used for vertical alignment guide lines across all charts).
 */
export function getGuidePositions(config: BeamConfig): number[] {
  const L = Math.max(0.1, Number(config.length) || 0.1);
  const seen = new Set<number>();

  const addPos = (val: number | '' | undefined) => {
    if (val === '' || val === undefined) return;
    const x = Number(val);
    if (!Number.isFinite(x)) return;
    if (x <= 1e-4 || x >= L - 1e-4) return;
    seen.add(Number(x.toFixed(3)));
  };

  config.supports.forEach(s => addPos(s.x));
  config.loads.forEach(l => {
    addPos(l.x);
    if (l.type === 'distributed') addPos(l.endX);
  });

  return Array.from(seen).sort((a, b) => a - b);
}

/** Format a numeric engineering value compactly without trailing zeros. */
export function formatMag(value: number, maxDecimals = 2): string {
  const fixed = Number(Math.abs(value).toFixed(maxDecimals));
  return fixed.toString();
}
