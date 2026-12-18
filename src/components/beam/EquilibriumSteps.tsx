import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, AlertTriangle, Check } from 'lucide-react';
import type { BeamConfig, BeamResult } from '../../types/beam.types';
import { computeEquilibrium, fmtNum, EQUILIBRIUM_TOLERANCE } from '../../lib/equilibrium';

interface EquilibriumStepsProps {
  config: BeamConfig;
  result: BeamResult | null;
}

export const EquilibriumSteps: React.FC<EquilibriumStepsProps> = ({ config, result }) => {
  const [open, setOpen] = useState(false);

  const output = useMemo(() => computeEquilibrium(config, result), [config, result]);

  useEffect(() => {
    if (!output.supported || output.checks.length === 0) return;
    output.checks.forEach(c => {
      if (!c.ok) {
        console.error(
          `[Equilibrium check mismatch] ${c.label}: equilibrium=${c.computed} ${c.unit}, solver=${c.solver} ${c.unit}, diff=${c.diff} (tolerance ${EQUILIBRIUM_TOLERANCE})`
        );
      }
    });
  }, [output]);

  return (
    <div className="border-t border-border pt-2">
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        aria-expanded={open}
        className="flex items-center gap-1.5 text-[11px] font-medium text-text-secondary hover:text-accent transition-colors duration-150 cursor-pointer"
      >
        {open ? (
          <ChevronDown size={13} aria-hidden="true" />
        ) : (
          <ChevronRight size={13} aria-hidden="true" />
        )}
        <span>Show equations</span>
      </button>

      {open && (
        <div className="mt-2 bg-surface border border-border rounded-sm p-3 text-xs space-y-3 overflow-x-auto">
          {!output.supported ? (
            <p className="text-muted text-[11px]">{output.message}</p>
          ) : (
            <>
              <p className="text-[10px] font-mono text-muted border-b border-border pb-1.5">
                {output.convention}
                {output.caseType === 'cantilever' &&
                  ' (Solver stores reaction M negated; check compares signed solver values.)'}
              </p>

              {/* Step 1: Equivalent point loads */}
              <div>
                <h4 className="text-[10px] font-semibold text-text-secondary uppercase tracking-widest mb-1">
                  1. Equivalent Loads
                </h4>
                {output.equivalentLoads.length === 0 && output.appliedMoments.length === 0 ? (
                  <p className="tabular-mono text-[11px] text-muted">No loads applied.</p>
                ) : (
                  <div className="space-y-0.5 tabular-mono text-[11px] text-text">
                    {output.equivalentLoads.map((l, i) => (
                      <div key={`eq-${i}`} className="whitespace-nowrap">
                        <span className="text-muted">{l.label}:</span> {l.formula}
                      </div>
                    ))}
                    {output.appliedMoments.map((m, i) => (
                      <div key={`am-${i}`} className="whitespace-nowrap">
                        <span className="text-muted">{m.label}:</span>{' '}
                        {fmtNum(Math.abs(m.value))} kNm {m.value >= 0 ? '↺' : '↻'} at x ={' '}
                        {fmtNum(m.x)} m
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Step 2: ΣFy = 0 */}
              <div>
                <h4 className="text-[10px] font-semibold text-text-secondary uppercase tracking-widest mb-1">
                  2. ΣFy = 0
                </h4>
                <div className="space-y-0.5 tabular-mono text-[11px] text-text">
                  {output.fyEquation.map((line, i) => (
                    <div key={`fy-${i}`} className="whitespace-nowrap">
                      {line}
                    </div>
                  ))}
                </div>
              </div>

              {/* Step 3: ΣM_A = 0 */}
              <div>
                <h4 className="text-[10px] font-semibold text-text-secondary uppercase tracking-widest mb-1">
                  3. {output.momentTitle}
                </h4>
                <div className="space-y-0.5 tabular-mono text-[11px] text-text">
                  {output.momentEquation.map((line, i) => (
                    <div key={`m-${i}`} className="whitespace-nowrap">
                      {line}
                    </div>
                  ))}
                </div>
              </div>

              {/* Step 4: Solved reactions */}
              <div>
                <h4 className="text-[10px] font-semibold text-text-secondary uppercase tracking-widest mb-1">
                  4. Solved Reactions
                </h4>
                <div className="space-y-0.5 tabular-mono text-[11px] font-semibold text-reaction">
                  {output.solvedReactions.map((r, i) => (
                    <div key={`sr-${i}`} className="whitespace-nowrap">
                      {r.text}
                    </div>
                  ))}
                </div>
              </div>

              {/* Step 5: Solver verification check */}
              {output.checks.length > 0 && (
                <div className="border-t border-border pt-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-mono text-[11px]">
                    {output.allMatch ? (
                      <span className="inline-flex items-center gap-1 text-reaction">
                        <Check size={12} aria-hidden="true" />
                        Matches solver (within {EQUILIBRIUM_TOLERANCE})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-danger font-medium">
                        <AlertTriangle size={12} aria-hidden="true" />
                        Does not match solver (tol {EQUILIBRIUM_TOLERANCE}):
                      </span>
                    )}
                    {output.checks.map((c, i) => (
                      <span
                        key={`chk-${i}`}
                        className={c.ok ? 'text-muted' : 'text-danger'}
                      >
                        {c.label}: eq={fmtNum(c.computed, 6)} / solver={fmtNum(c.solver, 6)} {c.unit}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
