import React, { useEffect, useRef, useState } from 'react';
import type { BeamConfig, BeamResult } from '../../types/beam.types';
import { useThemeTokens, type ThemeTokens } from '../../hooks/useThemeTokens';
import {
  PLOT_LEFT_OFFSET,
  PLOT_RIGHT_OFFSET,
  computeNiceTicks,
  getLoadGuidePositions,
  formatMag,
} from './beamChartLayout';

interface BeamPreviewProps {
  config: BeamConfig;
  result?: BeamResult | null;
  tokensOverride?: ThemeTokens;
  fixedWidth?: number;
  compact?: boolean;
}

function assignLabelRows(items: { id: string; x: number; halfW: number }[]): Map<string, number> {
  const sorted = [...items].sort((a, b) => a.x - b.x);
  const rowEnds: number[] = [];
  const result = new Map<string, number>();

  for (const item of sorted) {
    const start = item.x - item.halfW;
    const end = item.x + item.halfW;
    let placed = -1;
    for (let r = 0; r < rowEnds.length; r++) {
      if (start >= rowEnds[r] + 8) {
        rowEnds[r] = end;
        placed = r;
        break;
      }
    }
    if (placed === -1) {
      placed = rowEnds.length;
      rowEnds.push(end);
    }
    result.set(item.id, placed);
  }
  return result;
}

export const BeamPreview: React.FC<BeamPreviewProps> = ({
  config,
  result = null,
  tokensOverride,
  fixedWidth,
  compact = false,
}) => {
  const tokens = useThemeTokens(tokensOverride);
  const containerRef = useRef<HTMLDivElement>(null);
  const [measuredWidth, setMeasuredWidth] = useState<number>(fixedWidth ?? 760);

  useEffect(() => {
    if (fixedWidth !== undefined) {
      setMeasuredWidth(fixedWidth);
      return;
    }
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      if (el.clientWidth > 0) setMeasuredWidth(el.clientWidth);
    };
    update();

    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fixedWidth]);

  const svgWidth = Math.max(240, fixedWidth ?? measuredWidth);
  const padLeft = PLOT_LEFT_OFFSET;
  const padRight = PLOT_RIGHT_OFFSET;
  const W = Math.max(120, svgWidth - padLeft - padRight);
  const L = Math.max(0.1, Number(config.length) || 0.1);
  const scale = W / L;
  const bH = 10;

  const hasReactions = Boolean(result && result.reactions.length > 0);
  const hasMomentReaction = Boolean(
    result && result.reactions.some(r => Math.abs(r.M) > 1e-4)
  );

  // Pre-compute label staggering for applied loads (above beam)
  const loadLabelItems: { id: string; x: number; halfW: number }[] = [];
  config.loads.forEach(load => {
    if (load.type === 'point') {
      const sx = padLeft + (Number(load.x) || 0) * scale;
      loadLabelItems.push({ id: `${load.id}-pt`, x: sx, halfW: 36 });
    } else if (load.type === 'moment') {
      const sx = padLeft + (Number(load.x) || 0) * scale;
      loadLabelItems.push({ id: `${load.id}-mom`, x: sx, halfW: 40 });
    } else if (load.type === 'distributed') {
      const loadX = Number(load.x) || 0;
      const endX = Number(load.endX);
      const safeEnd = Number.isFinite(endX) && endX > loadX ? endX : loadX;
      const dsx = padLeft + loadX * scale;
      const ex = padLeft + Math.min(L, safeEnd) * scale;
      loadLabelItems.push({ id: `${load.id}-s`, x: dsx, halfW: 34 });
      if (Math.abs(ex - dsx) > 4) {
        loadLabelItems.push({ id: `${load.id}-e`, x: ex, halfW: 34 });
      }
    }
  });
  const loadRows = assignLabelRows(loadLabelItems);
  const maxLoadRow = Math.max(0, ...Array.from(loadRows.values()));

  // Pre-compute label staggering for support reactions (below beam)
  const reactionLabelItems: { id: string; x: number; halfW: number }[] = [];
  if (result) {
    result.reactions.forEach((r, i) => {
      const sx = padLeft + r.x * scale;
      reactionLabelItems.push({ id: `r-${i}`, x: sx, halfW: 46 });
    });
  }
  const reactionRows = assignLabelRows(reactionLabelItems);
  const maxReactionRow = hasReactions ? Math.max(0, ...Array.from(reactionRows.values())) : 0;

  // Dynamic vertical layout to prevent overlap while keeping preview compact
  const loadAreaAbove = 58 + maxLoadRow * 14;
  const beamY = loadAreaAbove + 18;
  const supportBottom = beamY + bH / 2 + 22;
  const reactionSectionHeight = hasReactions
    ? 44 + maxReactionRow * 15 + (hasMomentReaction ? 22 : 0)
    : 12;
  const rulerY = supportBottom + reactionSectionHeight + 6;
  const H = rulerY + 18;

  const ticks = computeNiceTicks(config.length);
  const loadGuides = getLoadGuidePositions(config, true);

  // Unique safe marker IDs per instance so dark preview and offscreen print export never clash
  const markerPrefix = fixedWidth !== undefined ? 'exp-' : 'live-';

  const getSafeTextAnchor = (
    x: number,
    edgeThreshold = 58
  ): { x: number; anchor: 'start' | 'middle' | 'end' } => {
    if (x < padLeft + edgeThreshold) {
      return { x: Math.max(padLeft - 4, x - 4), anchor: 'start' };
    }
    if (x > padLeft + W - edgeThreshold) {
      return { x: Math.min(padLeft + W + 4, x + 4), anchor: 'end' };
    }
    return { x, anchor: 'middle' };
  };

  const monoStyle: React.CSSProperties = {
    fontFamily: 'var(--font-mono)',
    fontVariantNumeric: 'tabular-nums',
  };

  return (
    <section className="bg-panel rounded-md border border-border overflow-hidden flex flex-col">
      <div className="bg-panel-header px-3 py-2 border-b border-border flex justify-between items-center gap-2">
        <h2 className="text-[11px] font-semibold text-text-secondary uppercase tracking-widest">
          Beam Model (Free-Body Diagram)
        </h2>
        <div className="flex items-center gap-3 text-[10px] font-mono text-muted">
          <span className="hidden sm:inline-flex items-center gap-1">
            <span className="inline-block w-2.5 h-0.5" style={{ backgroundColor: tokens.load }} />
            Load
          </span>
          {hasReactions && (
            <span className="hidden sm:inline-flex items-center gap-1">
              <span className="inline-block w-2.5 h-0.5" style={{ backgroundColor: tokens.reaction }} />
              Reaction
            </span>
          )}
          <span className="tabular-mono">L = {config.length === '' ? '—' : config.length} m</span>
        </div>
      </div>

      <div className={compact ? 'px-2 py-2' : 'px-3 py-2'}>
        <div
          ref={containerRef}
          className="w-full overflow-hidden bg-surface border border-border rounded-sm"
        >
          <svg
            width={svgWidth}
            height={H}
            viewBox={`0 0 ${svgWidth} ${H}`}
            className="block"
            role="img"
            aria-label={`Beam free-body diagram of length ${config.length} meters`}
          >
            <defs>
              <marker
                id={`${markerPrefix}arrow-load`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill={tokens.load} />
              </marker>
              <marker
                id={`${markerPrefix}arrow-moment`}
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill={tokens.momentLoad} />
              </marker>
              <marker
                id={`${markerPrefix}arrow-reaction`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill={tokens.reaction} />
              </marker>
              <pattern
                id={`${markerPrefix}fixed-hatch`}
                width="7"
                height="7"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <line x1="0" y1="0" x2="0" y2="7" stroke={tokens.hatch} strokeWidth="1.75" />
              </pattern>
            </defs>

            {/* Dashed vertical load guide lines (drawn behind beam, loads, and reactions) */}
            {loadGuides.map(gxPos => {
              const gx = padLeft + gxPos * scale;
              return (
                <line
                  key={`load-guide-${gxPos}`}
                  x1={gx}
                  y1={0}
                  x2={gx}
                  y2={rulerY}
                  stroke={tokens.guide}
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
              );
            })}

            {/* Faint vertical alignment guides matching chart x positions */}
            {ticks.map(t => {
              const tx = padLeft + t * scale;
              return (
                <line
                  key={`tick-guide-${t}`}
                  x1={tx}
                  y1={rulerY - 3}
                  x2={tx}
                  y2={rulerY + 3}
                  stroke={tokens.refLine}
                  strokeWidth="1"
                />
              );
            })}

            {/* Dimension baseline */}
            <line
              x1={padLeft}
              y1={rulerY}
              x2={padLeft + W}
              y2={rulerY}
              stroke={tokens.refLine}
              strokeWidth="1"
            />
            {ticks.map(t => {
              const tx = padLeft + t * scale;
              return (
                <text
                  key={`tick-lbl-${t}`}
                  x={tx}
                  y={rulerY + 13}
                  textAnchor="middle"
                  fill={tokens.axis}
                  fontSize="10"
                  style={monoStyle}
                >
                  {t}
                </text>
              );
            })}

            {/* Supports (below beam) */}
            {config.supports.map(sup => {
              const supX = Number(sup.x) || 0;
              const sx = padLeft + supX * scale;
              const bottomY = beamY + bH / 2;

              if (sup.type === 'fixed') {
                const isRight = supX > L * 0.5;
                return (
                  <g key={sup.id}>
                    <rect
                      x={sx + (isRight ? 0 : -12)}
                      y={beamY - 22}
                      width={12}
                      height={44}
                      fill={`url(#${markerPrefix}fixed-hatch)`}
                      stroke={tokens.beamStroke}
                      strokeWidth="1.25"
                    />
                    <line
                      x1={sx}
                      y1={beamY - 22}
                      x2={sx}
                      y2={beamY + 22}
                      stroke={tokens.fixedLine}
                      strokeWidth="3"
                    />
                  </g>
                );
              }
              if (sup.type === 'pin') {
                return (
                  <g key={sup.id}>
                    <polygon
                      points={`${sx},${bottomY} ${sx - 10},${bottomY + 17} ${sx + 10},${bottomY + 17}`}
                      fill={tokens.supportFill}
                      stroke={tokens.beamStroke}
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                    <line
                      x1={sx - 14}
                      y1={bottomY + 17}
                      x2={sx + 14}
                      y2={bottomY + 17}
                      stroke={tokens.beamStroke}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </g>
                );
              }
              if (sup.type === 'roller') {
                return (
                  <g key={sup.id}>
                    <polygon
                      points={`${sx},${bottomY} ${sx - 10},${bottomY + 13} ${sx + 10},${bottomY + 13}`}
                      fill={tokens.supportFill}
                      stroke={tokens.beamStroke}
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                    <circle cx={sx - 5} cy={bottomY + 16.5} r="3" fill={tokens.supportFill} stroke={tokens.beamStroke} strokeWidth="1.5" />
                    <circle cx={sx + 5} cy={bottomY + 16.5} r="3" fill={tokens.supportFill} stroke={tokens.beamStroke} strokeWidth="1.5" />
                    <line
                      x1={sx - 14}
                      y1={bottomY + 20}
                      x2={sx + 14}
                      y2={bottomY + 20}
                      stroke={tokens.beamStroke}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </g>
                );
              }
              return null;
            })}

            {/* Beam Body */}
            <rect
              x={padLeft}
              y={beamY - bH / 2}
              width={W}
              height={bH}
              fill={tokens.beamBody}
              stroke={tokens.beamStroke}
              strokeWidth="1.5"
              rx="1"
            />

            {/* Applied Loads (always drawn ABOVE beam for clean FBD separation) */}
            {config.loads.map(load => {
              const sx = padLeft + (Number(load.x) || 0) * scale;
              const mag = Number(load.magnitude) || 0;
              const yBeamTop = beamY - bH / 2 - 2;

              if (load.type === 'point') {
                const isUp = mag > 0;
                const isZero = Math.abs(mag) < 1e-9;
                const yOuter = yBeamTop - 42;
                const row = loadRows.get(`${load.id}-pt`) ?? 0;
                const labelY = yOuter - 7 - row * 14;
                const pos = getSafeTextAnchor(sx, 40);
                const dirSym = isZero ? '' : isUp ? ' ↑' : ' ↓';

                return (
                  <g key={load.id}>
                    {!isZero && (
                      <line
                        x1={sx}
                        y1={isUp ? yBeamTop : yOuter}
                        x2={sx}
                        y2={isUp ? yOuter : yBeamTop}
                        stroke={tokens.load}
                        strokeWidth="2.25"
                        markerEnd={`url(#${markerPrefix}arrow-load)`}
                      />
                    )}
                    <text
                      x={pos.x}
                      y={labelY}
                      textAnchor={pos.anchor}
                      fill={tokens.load}
                      fontSize="11"
                      fontWeight="600"
                      style={monoStyle}
                    >
                      {formatMag(mag)} kN{dirSym}
                    </text>
                  </g>
                );
              }

              if (load.type === 'distributed') {
                const loadX = Number(load.x) || 0;
                const rawEndX = Number(load.endX);
                const endX = Number.isFinite(rawEndX) && rawEndX > loadX ? rawEndX : loadX;
                const dsx = padLeft + loadX * scale;
                const ex = padLeft + Math.min(L, endX) * scale;
                const width = Math.max(2, ex - dsx);

                const mag1 = Number(load.magnitude) || 0;
                const mag2 =
                  load.endMagnitude !== undefined && load.endMagnitude !== ''
                    ? Number(load.endMagnitude)
                    : mag1;

                const maxMag = Math.max(0.1, Math.abs(mag1), Math.abs(mag2));
                const h1 = (Math.abs(mag1) / maxMag) * 32;
                const h2 = (Math.abs(mag2) / maxMag) * 32;

                const yTop1 = yBeamTop - h1;
                const yTop2 = yBeamTop - h2;
                const points = `${dsx},${yBeamTop} ${dsx},${yTop1} ${ex},${yTop2} ${ex},${yBeamTop}`;

                const arrows = [];
                const numArrows = Math.max(2, Math.floor(width / 26));
                const step = width / numArrows;

                for (let i = 0; i <= numArrows; i++) {
                  const cx = dsx + i * step;
                  const t = numArrows === 0 ? 0 : i / numArrows;
                  const magT = mag1 + t * (mag2 - mag1);
                  if (Math.abs(magT) < 1e-3) continue;

                  const isUpT = magT > 0;
                  const hT = (Math.abs(magT) / maxMag) * 32;
                  const yOuterT = yBeamTop - hT;

                  arrows.push(
                    <line
                      key={i}
                      x1={cx}
                      y1={isUpT ? yBeamTop : yOuterT}
                      x2={cx}
                      y2={isUpT ? yOuterT : yBeamTop}
                      stroke={tokens.load}
                      strokeWidth="1.25"
                      markerEnd={`url(#${markerPrefix}arrow-load)`}
                    />
                  );
                }

                const startRow = loadRows.get(`${load.id}-s`) ?? 0;
                const endRow = loadRows.get(`${load.id}-e`) ?? 0;
                const startDir = Math.abs(mag1) < 1e-9 ? '' : mag1 > 0 ? ' ↑' : ' ↓';
                const endDir = Math.abs(mag2) < 1e-9 ? '' : mag2 > 0 ? ' ↑' : ' ↓';
                const startPos = getSafeTextAnchor(dsx, 42);
                const endPos = getSafeTextAnchor(ex, 42);

                return (
                  <g key={load.id}>
                    <polygon points={points} fill={tokens.loadFill} stroke={tokens.load} strokeWidth="1" />
                    {arrows}
                    <text
                      x={startPos.x}
                      y={yTop1 - 7 - startRow * 14}
                      textAnchor={startPos.anchor}
                      fill={tokens.load}
                      fontSize="10.5"
                      fontWeight="600"
                      style={monoStyle}
                    >
                      {formatMag(mag1)} kN/m{startDir}
                    </text>
                    {Math.abs(ex - dsx) > 4 && (
                      <text
                        x={endPos.x}
                        y={yTop2 - 7 - endRow * 14}
                        textAnchor={endPos.anchor}
                        fill={tokens.load}
                        fontSize="10.5"
                        fontWeight="600"
                        style={monoStyle}
                      >
                        {formatMag(mag2)} kN/m{endDir}
                      </text>
                    )}
                  </g>
                );
              }

              if (load.type === 'moment') {
                // Solver: positive moment = CCW (↺), negative moment = CW (↻)
                const isCCW = mag > 0;
                const isZero = Math.abs(mag) < 1e-9;
                const r = 17;
                const cy = beamY - bH / 2 - 4;
                // Upper semicircle: CCW goes right->top->left (sweep=0), CW goes left->top->right (sweep=1)
                const d = isCCW
                  ? `M ${sx + r} ${cy} A ${r} ${r} 0 0 0 ${sx - r} ${cy}`
                  : `M ${sx - r} ${cy} A ${r} ${r} 0 0 1 ${sx + r} ${cy}`;
                const row = loadRows.get(`${load.id}-mom`) ?? 0;
                const pos = getSafeTextAnchor(sx, 48);
                const dirSym = isZero ? '' : isCCW ? ' ↺' : ' ↻';

                return (
                  <g key={load.id}>
                    {!isZero && (
                      <path
                        d={d}
                        fill="none"
                        stroke={tokens.momentLoad}
                        strokeWidth="2.25"
                        markerEnd={`url(#${markerPrefix}arrow-moment)`}
                      />
                    )}
                    <text
                      x={pos.x}
                      y={cy - r - 8 - row * 14}
                      textAnchor={pos.anchor}
                      fill={tokens.momentLoad}
                      fontSize="11"
                      fontWeight="600"
                      style={monoStyle}
                    >
                      {formatMag(mag)} kNm{dirSym}
                    </text>
                  </g>
                );
              }

              return null;
            })}

            {/* Support Reactions (always drawn BELOW beam when result exists) */}
            {result &&
              result.reactions.map((r, i) => {
                const sx = padLeft + r.x * scale;
                const yStart = supportBottom + 6;
                const yEnd = supportBottom + 32;
                const hasForce = Math.abs(r.R) > 1e-4;
                const isForceUp = r.R >= 0;
                const forceDir = hasForce ? (isForceUp ? ' ↑' : ' ↓') : '';
                const hasMoment = Math.abs(r.M) > 1e-4;
                // Note: beamSolver.ts stores M = -reactF[2*node+1], so r.M < 0 resists CW load => CCW (↺), r.M > 0 => CW (↻)
                const isMomentCCW = r.M < 0;
                const momentDir = isMomentCCW ? ' ↺' : ' ↻';

                const row = reactionRows.get(`r-${i}`) ?? 0;
                const forceLabelY = yEnd + 13 + row * 15;
                const forcePos = getSafeTextAnchor(sx, 54);

                const momentCy = supportBottom + 18;
                const mr = 14;
                // Lower semicircle: CCW goes left->bottom->right (sweep=0), CW goes right->bottom->left (sweep=1)
                const arcD = isMomentCCW
                  ? `M ${sx - mr} ${momentCy} A ${mr} ${mr} 0 0 0 ${sx + mr} ${momentCy}`
                  : `M ${sx + mr} ${momentCy} A ${mr} ${mr} 0 0 1 ${sx - mr} ${momentCy}`;
                const momentLabelY = forceLabelY + 15;
                const momentPos = getSafeTextAnchor(sx, 62);

                return (
                  <g key={`reaction-${i}`}>
                    {hasForce && (
                      <line
                        x1={sx}
                        y1={isForceUp ? yEnd : yStart}
                        x2={sx}
                        y2={isForceUp ? yStart : yEnd}
                        stroke={tokens.reaction}
                        strokeWidth="2.25"
                        markerEnd={`url(#${markerPrefix}arrow-reaction)`}
                      />
                    )}

                    {hasMoment && (
                      <path
                        d={arcD}
                        fill="none"
                        stroke={tokens.reaction}
                        strokeWidth="2"
                        markerEnd={`url(#${markerPrefix}arrow-reaction)`}
                      />
                    )}

                    <text
                      x={forcePos.x}
                      y={forceLabelY}
                      textAnchor={forcePos.anchor}
                      fill={tokens.reaction}
                      fontSize="10.5"
                      fontWeight="600"
                      style={monoStyle}
                    >
                      Ry = {formatMag(r.R)} kN{forceDir}
                    </text>

                    {hasMoment && (
                      <text
                        x={momentPos.x}
                        y={momentLabelY}
                        textAnchor={momentPos.anchor}
                        fill={tokens.reaction}
                        fontSize="10.5"
                        fontWeight="600"
                        style={monoStyle}
                      >
                        M = {formatMag(r.M)} kNm{momentDir}
                      </text>
                    )}
                  </g>
                );
              })}
          </svg>
        </div>
      </div>
    </section>
  );
};
