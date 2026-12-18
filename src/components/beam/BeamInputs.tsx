import React from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Trash2, Plus } from 'lucide-react';
import type { BeamConfig, BeamSupport, BeamLoad, SupportType, LoadType } from '../../types/beam.types';

interface BeamInputsProps {
  config: BeamConfig;
  onChange: (config: Partial<BeamConfig>) => void;
}

function directionHint(val: number | '' | undefined, isMoment: boolean): string {
  if (val === '' || val === undefined) return '';
  const n = Number(val);
  if (!Number.isFinite(n) || n === 0) return '';
  if (isMoment) return n < 0 ? 'Clockwise moment' : 'Counter-clockwise moment';
  return n < 0 ? 'Downward load' : 'Upward load';
}

export const BeamInputs: React.FC<BeamInputsProps> = ({ config, onChange }) => {
  const addSupport = () => {
    onChange({ supports: [...config.supports, { id: uuidv4(), x: config.length / 2, type: 'roller' }] });
  };

  const removeSupport = (id: string) => {
    onChange({ supports: config.supports.filter(s => s.id !== id) });
  };

  const updateSupport = (id: string, updates: Partial<BeamSupport>) => {
    onChange({
      supports: config.supports.map(s => (s.id === id ? { ...s, ...updates } : s)),
    });
  };

  const addLoad = () => {
    onChange({ loads: [...config.loads, { id: uuidv4(), type: 'point', x: config.length / 2, magnitude: -10 }] });
  };

  const removeLoad = (id: string) => {
    onChange({ loads: config.loads.filter(l => l.id !== id) });
  };

  const updateLoad = (id: string, updates: Partial<BeamLoad>) => {
    onChange({
      loads: config.loads.map(l => (l.id === id ? { ...l, ...updates } : l)),
    });
  };

  const applyPreset = (preset: 'ss' | 'cantilever' | 'udl' | 'overhanging') => {
    if (preset === 'ss') {
      onChange({
        length: 10,
        supports: [
          { id: uuidv4(), x: 0, type: 'pin' },
          { id: uuidv4(), x: 10, type: 'roller' },
        ],
        loads: [{ id: uuidv4(), type: 'point', x: 5, magnitude: -10 }],
      });
    } else if (preset === 'cantilever') {
      // Exact existing "Load Cantilever Example" behaviour
      onChange({
        length: 12,
        supports: [{ id: uuidv4(), x: 0, type: 'fixed' }],
        loads: [{ id: uuidv4(), type: 'distributed', x: 0, endX: 12, magnitude: -5 }],
      });
    } else if (preset === 'udl') {
      onChange({
        length: 8,
        supports: [
          { id: uuidv4(), x: 0, type: 'pin' },
          { id: uuidv4(), x: 8, type: 'roller' },
        ],
        loads: [{ id: uuidv4(), type: 'distributed', x: 0, endX: 8, magnitude: -10 }],
      });
    } else if (preset === 'overhanging') {
      onChange({
        length: 10,
        supports: [
          { id: uuidv4(), x: 0, type: 'pin' },
          { id: uuidv4(), x: 6, type: 'roller' },
        ],
        loads: [{ id: uuidv4(), type: 'point', x: 10, magnitude: -6 }],
      });
    }
  };

  return (
    <section className="bg-panel rounded-md border border-border overflow-hidden flex flex-col">
      <div className="bg-panel-header px-3.5 py-2 border-b border-border">
        <h2 className="text-[11px] font-semibold text-text-secondary uppercase tracking-widest">
          Beam Properties
        </h2>
      </div>

      {/* Presets row */}
      <div className="px-3.5 py-2.5 border-b border-border">
        <span className="block text-[10px] font-medium text-muted uppercase tracking-widest mb-1.5">
          Presets
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['ss', 'Simply Supported'],
              ['cantilever', 'Cantilever'],
              ['udl', 'UDL'],
              ['overhanging', 'Overhanging'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => applyPreset(key)}
              className="px-2 py-1 text-[11px] font-medium rounded-sm border border-border bg-surface text-text-secondary hover:text-accent hover:border-accent-border hover:bg-accent-subtle transition-colors duration-150 cursor-pointer"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Beam Length */}
      <div className="px-3.5 py-2.5 border-b border-border flex items-center justify-between gap-3">
        <label htmlFor="beam-length" className="text-[11px] font-medium text-muted uppercase tracking-wider shrink-0">
          Length (L)
        </label>
        <div className="relative w-28">
          <input
            id="beam-length"
            type="number"
            value={config.length}
            onChange={e => onChange({ length: e.target.value === '' ? '' : Math.max(0.1, Number(e.target.value)) })}
            className="eng-input tabular-mono w-full text-xs pl-2 pr-6 py-1 text-right"
            min="0.1"
            step="any"
          />
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono text-muted pointer-events-none">
            m
          </span>
        </div>
      </div>

      {/* Supports — flat rows separated by 1px dividers */}
      <div className="border-b border-border">
        <div className="px-3.5 py-2 flex justify-between items-center bg-subtle border-b border-border">
          <span className="text-[10px] font-semibold text-muted uppercase tracking-widest">
            Supports ({config.supports.length})
          </span>
          <button
            type="button"
            onClick={addSupport}
            className="text-[11px] text-accent hover:text-accent-hover font-medium flex items-center gap-0.5 transition-colors duration-150 cursor-pointer"
          >
            <Plus size={12} aria-hidden="true" /> Add
          </button>
        </div>

        {config.supports.length === 0 ? (
          <p className="px-3.5 py-2.5 text-[11px] text-muted text-center">
            No supports added. Structure unstable.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {config.supports.map((supp, idx) => (
              <div key={supp.id} className="px-3.5 py-1.5 flex items-center gap-1.5">
                <select
                  aria-label={`Support ${idx + 1} type`}
                  className="eng-input flex-1 min-w-0 text-xs px-2 py-1"
                  value={supp.type}
                  onChange={e => updateSupport(supp.id, { type: e.target.value as SupportType })}
                >
                  <option value="pin">Pin</option>
                  <option value="roller">Roller</option>
                  <option value="fixed">Fixed</option>
                </select>
                <div className="relative w-24 shrink-0">
                  <input
                    type="number"
                    aria-label={`Support ${idx + 1} position`}
                    className="eng-input tabular-mono w-full text-xs pl-2 pr-5 py-1 text-right"
                    value={supp.x}
                    onChange={e => updateSupport(supp.id, { x: e.target.value === '' ? '' : Number(e.target.value) })}
                    step="any"
                  />
                  <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-muted pointer-events-none">
                    m
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeSupport(supp.id)}
                  aria-label={`Remove support ${idx + 1}`}
                  className="text-muted hover:text-danger hover:bg-danger-bg p-1 rounded-sm transition-colors duration-150 cursor-pointer shrink-0"
                >
                  <Trash2 size={13} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Loads — compact flat blocks separated by 1px dividers */}
      <div>
        <div className="px-3.5 py-2 flex justify-between items-center bg-subtle border-b border-border">
          <span className="text-[10px] font-semibold text-muted uppercase tracking-widest">
            Loads ({config.loads.length})
          </span>
          <button
            type="button"
            onClick={addLoad}
            className="text-[11px] text-accent hover:text-accent-hover font-medium flex items-center gap-0.5 transition-colors duration-150 cursor-pointer"
          >
            <Plus size={12} aria-hidden="true" /> Add
          </button>
        </div>

        {config.loads.length === 0 ? (
          <p className="px-3.5 py-2.5 text-[11px] text-muted text-center">No loads applied.</p>
        ) : (
          <div className="divide-y divide-border">
            {config.loads.map((load, idx) => {
              const isDist = load.type === 'distributed';
              const isMom = load.type === 'moment';
              const endMagVal = load.endMagnitude === undefined ? load.magnitude : load.endMagnitude;
              const startHint = directionHint(load.magnitude, isMom);
              const endHint = isDist ? directionHint(endMagVal, false) : '';

              return (
                <div key={load.id} className="px-3.5 py-2.5 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-muted w-6 shrink-0">L{idx + 1}</span>
                    <select
                      aria-label={`Load ${idx + 1} type`}
                      className="eng-input flex-1 min-w-0 text-xs px-2 py-1"
                      value={load.type}
                      onChange={e => {
                        const type = e.target.value as LoadType;
                        updateLoad(load.id, {
                          type,
                          endX:
                            type === 'distributed'
                              ? Math.min(Number(config.length) || 1, (Number(load.x) || 0) + 2)
                              : undefined,
                          endMagnitude: type === 'distributed' ? load.magnitude : undefined,
                        });
                      }}
                    >
                      <option value="point">Point Load</option>
                      <option value="distributed">Distributed Load</option>
                      <option value="moment">Moment</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => removeLoad(load.id)}
                      aria-label={`Remove load ${idx + 1}`}
                      className="text-muted hover:text-danger hover:bg-danger-bg p-1 rounded-sm transition-colors duration-150 cursor-pointer shrink-0"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 pl-7">
                    <div>
                      <label className="text-[10px] text-muted block mb-0.5">
                        {isDist ? 'x start' : 'x'}
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          aria-label={`Load ${idx + 1} start position`}
                          className="eng-input tabular-mono w-full text-xs pl-2 pr-5 py-1 text-right"
                          value={load.x}
                          onChange={e => updateLoad(load.id, { x: e.target.value === '' ? '' : Number(e.target.value) })}
                          step="any"
                        />
                        <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-muted pointer-events-none">
                          m
                        </span>
                      </div>
                    </div>

                    {isDist && (
                      <div>
                        <label className="text-[10px] text-muted block mb-0.5">x end</label>
                        <div className="relative">
                          <input
                            type="number"
                            aria-label={`Load ${idx + 1} end position`}
                            className="eng-input tabular-mono w-full text-xs pl-2 pr-5 py-1 text-right"
                            value={load.endX === undefined ? '' : load.endX}
                            onChange={e =>
                              updateLoad(load.id, { endX: e.target.value === '' ? '' : Number(e.target.value) })
                            }
                            step="any"
                          />
                          <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-muted pointer-events-none">
                            m
                          </span>
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="text-[10px] text-muted block mb-0.5">
                        {isDist ? 'w start' : 'Magnitude'}
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          aria-label={`Load ${idx + 1} magnitude`}
                          className={`eng-input tabular-mono w-full text-xs pl-2 py-1 text-right ${
                            isDist ? 'pr-10' : isMom ? 'pr-9' : 'pr-7'
                          }`}
                          value={load.magnitude}
                          onChange={e =>
                            updateLoad(load.id, { magnitude: e.target.value === '' ? '' : Number(e.target.value) })
                          }
                          step="any"
                        />
                        <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-muted pointer-events-none">
                          {isMom ? 'kNm' : isDist ? 'kN/m' : 'kN'}
                        </span>
                      </div>
                      {startHint && (
                        <p className="text-[10px] text-muted mt-0.5 leading-tight">{startHint}</p>
                      )}
                    </div>

                    {isDist && (
                      <div>
                        <label className="text-[10px] text-muted block mb-0.5">w end</label>
                        <div className="relative">
                          <input
                            type="number"
                            aria-label={`Load ${idx + 1} end magnitude`}
                            className="eng-input tabular-mono w-full text-xs pl-2 pr-10 py-1 text-right"
                            value={endMagVal}
                            onChange={e =>
                              updateLoad(load.id, {
                                endMagnitude: e.target.value === '' ? '' : Number(e.target.value),
                              })
                            }
                            step="any"
                          />
                          <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-muted pointer-events-none">
                            kN/m
                          </span>
                        </div>
                        {endHint && (
                          <p className="text-[10px] text-muted mt-0.5 leading-tight">{endHint}</p>
                        )}
                      </div>
                    )}
                  </div>

                  <p className="pl-7 text-[10px] font-mono text-muted">
                    {isMom ? '− clockwise, + counter-clockwise' : '− downward, + upward'}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
