import React, { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Download, Table2 } from 'lucide-react';
import type { TrussConfig, TrussResult } from '../../types/truss.types';
import { solveTruss } from '../../lib/trussSolver';
import { TrussInputs } from './TrussInputs';
import { TrussDiagram } from './TrussDiagram';
import { exportAsPNG, exportAsCSV } from '../../lib/exportUtils';
import { useThemeTokens } from '../../hooks/useThemeTokens';

// Simple Pratt Truss template
const generatePrattTruss = (span: number, height: number, panels: number): TrussConfig => {
    let nodes = [];
    let members = [];
    let supports = [];
    let loads = [];
    
    const panelWidth = span / panels;
    
    // Nodes
    for(let i=0; i<=panels; i++) {
        // Bottom chord nodes
        nodes.push({ id: `b${i}`, x: i * panelWidth, y: 0 });
        // Top chord nodes (for internal panels)
        if (i > 0 && i < panels) {
            nodes.push({ id: `t${i}`, x: i * panelWidth, y: height });
        }
    }
    
    // Material/Section
    const E = 200e9; // Steel N/m^2
    const A = 0.005; // 50 cm^2
    
    // Members
    // Bottom chord
    for(let i=0; i<panels; i++) {
        members.push({ id: `bc${i}`, source: `b${i}`, target: `b${i+1}`, E, A });
    }
    // Top chord
    for(let i=1; i<panels-1; i++) {
        members.push({ id: `tc${i}`, source: `t${i}`, target: `t${i+1}`, E, A });
    }
    // End diagonals
    members.push({ id: 'ed1', source: 'b0', target: 't1', E, A });
    members.push({ id: `ed2`, source: `t${panels-1}`, target: `b${panels}`, E, A });
    
    // Verticals
    for(let i=1; i<panels; i++) {
        members.push({ id: `v${i}`, source: `b${i}`, target: `t${i}`, E, A });
    }
    // Internal diagonals (Pratt: tension diagonals towards center)
    const midPanel = panels / 2;
    for(let i=1; i<panels-1; i++) {
        if (i < midPanel) {
            members.push({ id: `d${i}`, source: `t${i}`, target: `b${i+1}`, E, A });
        } else if (i >= midPanel) {
            members.push({ id: `d${i}`, source: `b${i}`, target: `t${i+1}`, E, A });
        }
    }
    
    // Supports
    supports.push({ nodeId: 'b0', rx: true, ry: true });
    supports.push({ nodeId: `b${panels}`, rx: false, ry: true });
    
    // Load at center
    const centerNode = panels % 2 === 0 ? `b${panels/2}` : `b${Math.floor(panels/2)}`;
    loads.push({ id: uuidv4(), nodeId: centerNode, fx: 0, fy: -10000 }); // 10kN down
    
    return { nodes, members, supports, loads };
};

export const TrussCalculator = () => {
    const [config, setConfig] = useState<TrussConfig>(() => generatePrattTruss(20, 5, 4));
    const [result, setResult] = useState<TrussResult | null>(null);
    const tokens = useThemeTokens();

    useEffect(() => {
        const handler = setTimeout(() => {
            const res = solveTruss(config);
            setResult(res);
        }, 100);
        return () => clearTimeout(handler);
    }, [config]);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 space-y-4">
                <TrussInputs config={config} onChange={setConfig} generateTemplate={generatePrattTruss} />
            </div>
            <div className="lg:col-span-8 flex flex-col gap-4">
                <section className="bg-panel rounded-md border border-border overflow-hidden flex flex-col min-h-[600px]">
                    <div className="bg-panel-header px-4 py-2.5 border-b border-border flex justify-between items-center gap-3">
                        <h2 className="text-[11px] font-semibold text-text-secondary uppercase tracking-widest">
                            Truss Analysis
                        </h2>
                        <div className="flex gap-1.5">
                            <button
                                type="button"
                                onClick={() => exportAsCSV(result?.memberResults.map(r => ({ ...r, force: (r.force/1000).toFixed(3) })) || [], 'truss-results')}
                                aria-label="Export truss results as CSV"
                                className="px-2.5 py-1 text-xs font-mono text-text-secondary bg-surface border border-border hover:border-border-strong hover:text-text rounded-sm flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
                            >
                                <Table2 size={13} aria-hidden="true" />
                                CSV
                            </button>
                            <button
                                type="button"
                                onClick={() => exportAsPNG('truss-diagram-container', 'truss-diagram')}
                                aria-label="Export truss diagram as PNG"
                                className="px-2.5 py-1 text-xs font-mono text-text-secondary bg-surface border border-border hover:border-border-strong hover:text-text rounded-sm flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
                            >
                                <Download size={13} aria-hidden="true" />
                                PNG
                            </button>
                        </div>
                    </div>
                    <div
                        id="truss-diagram-container"
                        className="flex-1 flex flex-col gap-4 p-4 bg-panel"
                        style={{ backgroundColor: tokens.panel }}
                    >
                        {result ? (
                            <TrussDiagram config={config} result={result} />
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-muted bg-surface rounded-sm border border-dashed border-border-strong p-8 text-center">
                                <span className="text-xs font-semibold text-danger mb-2 uppercase tracking-wider">
                                    Unstable Structure or Singular Matrix
                                </span>
                                <p className="text-xs max-w-md">
                                    Truss configuration is invalid. Ensure you have at least 3 constraints (e.g., one pin and one roller) and that the truss is fully triangulated without mechanisms.
                                </p>
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
};
