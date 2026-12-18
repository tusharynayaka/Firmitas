import React, { useState, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Download, Table2 } from 'lucide-react';
import type { BeamConfig, BeamResult } from '../../types/beam.types';
import { solveBeam } from '../../lib/beamSolver';
import { BeamInputs } from './BeamInputs';
import { BeamDiagrams } from './BeamDiagrams';
import { BeamPreview } from './BeamPreview';
import { EquilibriumSteps } from './EquilibriumSteps';
import { exportAsPNG, exportAsCSV } from '../../lib/exportUtils';
import { useThemeTokens, readTokensForTheme, type ThemeTokens } from '../../hooks/useThemeTokens';

const DEFAULT_CONFIG: BeamConfig = {
  length: 10, // m
  supports: [
    { id: uuidv4(), x: 0, type: 'pin' },
    { id: uuidv4(), x: 10, type: 'roller' },
  ],
  loads: [
    { id: uuidv4(), type: 'point', x: 5, magnitude: -10 } // 10 kN downwards
  ],
  material: {
    E: 200e9, // 200 GPa (Steel) -> N/m^2
    I: 0.0001 // m^4
  }
};

interface ExportSnapshotState {
  width: number;
  tokens: ThemeTokens;
}

export const BeamCalculator = () => {
  const [config, setConfig] = useState<BeamConfig>(DEFAULT_CONFIG);
  const [result, setResult] = useState<BeamResult | null>(null);
  const [exportSnapshot, setExportSnapshot] = useState<ExportSnapshotState | null>(null);
  const rightColumnRef = useRef<HTMLDivElement>(null);
  const tokens = useThemeTokens();

  // Debounced solving
  useEffect(() => {
    const handler = setTimeout(() => {
      const res = solveBeam(config, 200); // 200 elements for smooth curves
      setResult(res);
    }, 100);
    return () => clearTimeout(handler);
  }, [config]);

  const updateConfig = (newConfig: Partial<BeamConfig>) => {
    setConfig(prev => ({ ...prev, ...newConfig }));
  };

  const handleExportPNG = async () => {
    if (exportSnapshot) return;
    const liveWidth = rightColumnRef.current?.offsetWidth ?? 800;
    const exportWidth = Math.max(760, liveWidth);
    const lightTokens = readTokensForTheme('light', true);

    setExportSnapshot({ width: exportWidth, tokens: lightTokens });
    try {
      // Allow React + Recharts SVG layout to flush offscreen before capture (zero visible flicker)
      await new Promise<void>(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 60)))
      );
      await exportAsPNG('beam-diagrams-print-export', 'beam-diagrams');
    } finally {
      setExportSnapshot(null);
    }
  };

  // Match BeamPreview SVG width exactly to Recharts inner width inside the print snapshot
  // export container: padding 16*2 = 32; panel border 1*2 = 2; inner px-3 12*2 = 24; stage border 1*2 = 2
  const exportInnerPlotWidth = exportSnapshot ? exportSnapshot.width - 60 : undefined;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
      <div className="lg:col-span-4 space-y-3 xl:sticky xl:top-3 xl:self-start">
        <BeamInputs config={config} onChange={updateConfig} />
      </div>
      <div ref={rightColumnRef} className="lg:col-span-8 flex flex-col gap-2.5">
        <BeamPreview config={config} result={result} />
        <section className="bg-panel rounded-md border border-border overflow-hidden flex flex-col flex-1">
          <div className="bg-panel-header px-3 py-1.5 border-b border-border flex justify-between items-center gap-3">
            <h2 className="text-[11px] font-semibold text-text-secondary uppercase tracking-widest">
              Analysis Results
            </h2>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => exportAsCSV(result?.points || [], 'beam-results')}
                aria-label="Export results as CSV"
                className="px-2.5 py-1 text-xs font-mono text-text-secondary bg-surface border border-border hover:border-border-strong hover:text-text rounded-sm flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
              >
                <Table2 size={13} aria-hidden="true" />
                CSV
              </button>
              <button
                type="button"
                onClick={handleExportPNG}
                disabled={exportSnapshot !== null}
                aria-label="Export diagrams as print-friendly PNG"
                className="px-2.5 py-1 text-xs font-mono text-text-secondary bg-surface border border-border hover:border-border-strong hover:text-text rounded-sm flex items-center gap-1.5 transition-colors duration-150 cursor-pointer disabled:opacity-60"
              >
                <Download size={13} aria-hidden="true" />
                {exportSnapshot ? 'Exporting…' : 'PNG'}
              </button>
            </div>
          </div>

          <div
            id="beam-diagrams-container"
            className="flex-1 px-3 py-2 bg-panel"
            style={{ backgroundColor: tokens.panel }}
          >
            {result ? (
              <BeamDiagrams
                config={config}
                result={result}
                afterReactions={<EquilibriumSteps config={config} result={result} />}
              />
            ) : (
              <div className="space-y-2.5">
                <div className="h-52 flex items-center justify-center text-xs text-muted bg-surface rounded-sm border border-dashed border-border-strong px-4 text-center">
                  Structure is unstable or invalid inputs. Please check supports and configuration.
                </div>
                <EquilibriumSteps config={config} result={null} />
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Offscreen light print-friendly snapshot for flicker-free PNG export */}
      {exportSnapshot && (
        <div
          id="beam-diagrams-print-export"
          data-theme="light"
          className="print-export"
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-10000px',
            top: 0,
            width: `${exportSnapshot.width}px`,
            padding: '16px',
            boxSizing: 'border-box',
            backgroundColor: exportSnapshot.tokens.exportBg,
            pointerEvents: 'none',
          }}
        >
          <div className="space-y-3">
            <div className="flex items-baseline justify-between border-b border-border pb-2">
              <span className="text-sm font-semibold text-text">Firmitas — Beam Analysis</span>
              <span className="text-[11px] font-mono tabular-mono text-muted">
                L = {config.length === '' ? '—' : config.length} m · − downward (↓), + upward (↑) · − CW (↻), + CCW (↺)
              </span>
            </div>

            <BeamPreview
              config={config}
              result={result}
              tokensOverride={exportSnapshot.tokens}
              fixedWidth={exportInnerPlotWidth}
            />

            <section className="bg-panel rounded-md border border-border overflow-hidden">
              <div className="bg-panel-header px-3 py-2 border-b border-border">
                <h2 className="text-[11px] font-semibold text-text-secondary uppercase tracking-widest">
                  Analysis Results
                </h2>
              </div>
              <div className="px-3 py-2.5 bg-panel">
                {result ? (
                  <BeamDiagrams
                    config={config}
                    result={result}
                    tokensOverride={exportSnapshot.tokens}
                    hideTooltip
                    syncId="firmitas-beam-export"
                  />
                ) : (
                  <div className="h-40 flex items-center justify-center text-xs text-muted bg-surface rounded-sm border border-dashed border-border-strong px-4 text-center">
                    Structure is unstable or invalid inputs. Please check supports and configuration.
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
