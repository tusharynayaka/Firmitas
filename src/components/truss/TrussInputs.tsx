import React, { useState } from 'react';
import type { TrussConfig } from '../../types/truss.types';

interface TrussInputsProps {
    config: TrussConfig;
    onChange: (config: TrussConfig) => void;
    generateTemplate: (span: number, height: number, panels: number) => TrussConfig;
}

export const TrussInputs: React.FC<TrussInputsProps> = ({ config, onChange, generateTemplate }) => {
    const [span, setSpan] = useState(20);
    const [height, setHeight] = useState(5);
    const [panels, setPanels] = useState(4);

    const handleApplyTemplate = () => {
        const newPanels = Math.max(2, Math.floor(panels));
        if (newPanels % 2 !== 0 && false) {
           // Pratt truss usually easier with even panels, but works with any.
        }
        onChange(generateTemplate(span, height, newPanels));
    };

    return (
        <section className="bg-panel rounded-md border border-border overflow-hidden">
            <div className="bg-panel-header px-4 py-2.5 border-b border-border">
                <h2 className="text-[11px] font-semibold text-text-secondary uppercase tracking-widest">
                    Truss Properties (Pratt Template)
                </h2>
            </div>
            <div className="p-4 space-y-4">
                <div>
                    <label htmlFor="truss-span" className="block text-[11px] font-medium text-muted uppercase tracking-wider mb-1.5">
                        Span Length
                    </label>
                    <div className="relative">
                        <input
                            id="truss-span"
                            type="number"
                            value={span}
                            onChange={e => setSpan(Number(e.target.value))}
                            className="eng-input tabular-mono w-full text-xs px-2.5 py-1.5 pr-8 text-right"
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-mono text-muted pointer-events-none">
                            m
                        </span>
                    </div>
                </div>
                <div>
                    <label htmlFor="truss-height" className="block text-[11px] font-medium text-muted uppercase tracking-wider mb-1.5">
                        Height
                    </label>
                    <div className="relative">
                        <input
                            id="truss-height"
                            type="number"
                            value={height}
                            onChange={e => setHeight(Number(e.target.value))}
                            className="eng-input tabular-mono w-full text-xs px-2.5 py-1.5 pr-8 text-right"
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-mono text-muted pointer-events-none">
                            m
                        </span>
                    </div>
                </div>
                <div>
                    <label htmlFor="truss-panels" className="block text-[11px] font-medium text-muted uppercase tracking-wider mb-1.5">
                        Number of Panels
                    </label>
                    <input
                        id="truss-panels"
                        type="number"
                        value={panels}
                        onChange={e => setPanels(Number(e.target.value))}
                        className="eng-input tabular-mono w-full text-xs px-2.5 py-1.5 text-right"
                        min="2"
                        step="1"
                    />
                </div>

                <button
                    type="button"
                    onClick={handleApplyTemplate}
                    className="w-full bg-accent hover:bg-accent-hover text-accent-contrast font-medium py-1.5 px-3 rounded-sm transition-colors duration-150 text-xs cursor-pointer"
                >
                    Apply Pratt Truss Template
                </button>
            </div>
            <div className="px-4 py-3 border-t border-border bg-subtle">
                <p className="text-[11px] text-muted leading-relaxed">
                    Advanced node/member editing is restricted in this template MVP. The template automatically applies a 10kN downward load at the center bottom node.
                </p>
            </div>
        </section>
    );
};
