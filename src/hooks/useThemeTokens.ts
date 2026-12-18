import { useEffect, useState } from 'react';

export interface ThemeTokens {
  panel: string;
  subtle: string;
  text: string;
  muted: string;
  border: string;
  shear: string;
  shearFill: string;
  moment: string;
  momentFill: string;
  deflection: string;
  deflectionFill: string;
  load: string;
  loadFill: string;
  momentLoad: string;
  reaction: string;
  guide: string;
  exportBg: string;
  tension: string;
  compression: string;
  zeroForce: string;
  grid: string;
  axis: string;
  refLine: string;
  beamBody: string;
  beamStroke: string;
  supportFill: string;
  fixedLine: string;
  hatch: string;
  tooltipBg: string;
  tooltipBorder: string;
}

const TOKEN_VARS: Record<keyof ThemeTokens, string> = {
  panel: '--color-panel',
  subtle: '--color-subtle',
  text: '--color-text',
  muted: '--color-muted',
  border: '--color-border',
  shear: '--color-shear',
  shearFill: '--color-shear-fill',
  moment: '--color-moment',
  momentFill: '--color-moment-fill',
  deflection: '--color-deflection',
  deflectionFill: '--color-deflection-fill',
  load: '--color-load',
  loadFill: '--color-load-fill',
  momentLoad: '--color-moment-load',
  reaction: '--color-reaction',
  guide: '--color-guide',
  exportBg: '--color-export-bg',
  tension: '--color-tension',
  compression: '--color-compression',
  zeroForce: '--color-zero-force',
  grid: '--color-grid',
  axis: '--color-axis',
  refLine: '--color-ref-line',
  beamBody: '--color-beam-body',
  beamStroke: '--color-beam-stroke',
  supportFill: '--color-support-fill',
  fixedLine: '--color-fixed-line',
  hatch: '--color-hatch',
  tooltipBg: '--color-tooltip-bg',
  tooltipBorder: '--color-tooltip-border',
};

function readTokensFromElement(el: Element): ThemeTokens {
  const styles = getComputedStyle(el);
  const result = {} as ThemeTokens;
  (Object.keys(TOKEN_VARS) as (keyof ThemeTokens)[]).forEach(key => {
    result[key] = styles.getPropertyValue(TOKEN_VARS[key]).trim();
  });
  return result;
}

function readTokens(): ThemeTokens {
  return readTokensFromElement(document.documentElement);
}

/**
 * Reads resolved tokens for a specific theme (and optional print-export class)
 * without touching the visible root theme attribute — zero flicker.
 */
export function readTokensForTheme(theme: 'dark' | 'light', printExport = false): ThemeTokens {
  const probe = document.createElement('div');
  probe.setAttribute('data-theme', theme);
  if (printExport) probe.className = 'print-export';
  probe.style.position = 'fixed';
  probe.style.visibility = 'hidden';
  probe.style.pointerEvents = 'none';
  document.body.appendChild(probe);
  try {
    return readTokensFromElement(probe);
  } finally {
    probe.remove();
  }
}

/**
 * Reads resolved CSS custom property values from :root / [data-theme]
 * and updates automatically when the theme attribute changes.
 * Keeps src/index.css as the single source of truth while giving
 * Recharts, SVG elements, and html2canvas concrete color strings.
 */
export function useThemeTokens(override?: ThemeTokens): ThemeTokens {
  const [tokens, setTokens] = useState<ThemeTokens>(() => override ?? readTokens());

  useEffect(() => {
    if (override) {
      setTokens(override);
      return;
    }
    setTokens(readTokens());
    const observer = new MutationObserver(() => {
      setTokens(readTokens());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, [override]);

  return override ?? tokens;
}
