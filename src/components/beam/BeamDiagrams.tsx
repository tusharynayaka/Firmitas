import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import type { BeamConfig, BeamResult } from "../../types/beam.types";
import { useThemeTokens, type ThemeTokens } from "../../hooks/useThemeTokens";
import {
  BEAM_SYNC_ID,
  CHART_MARGIN_LEFT,
  CHART_MARGIN_RIGHT,
  CHART_MARGIN_TOP,
  CHART_MARGIN_BOTTOM,
  CHART_YAXIS_WIDTH,
  computeNiceTicks,
  getGuidePositions,
} from "./beamChartLayout";

interface BeamDiagramsProps {
  config: BeamConfig;
  result: BeamResult;
  tokensOverride?: ThemeTokens;
  hideTooltip?: boolean;
  syncId?: string;
  afterReactions?: React.ReactNode;
}

export const BeamDiagrams: React.FC<BeamDiagramsProps> = ({
  config,
  result,
  tokensOverride,
  hideTooltip = false,
  syncId = BEAM_SYNC_ID,
  afterReactions,
}) => {
  const tokens = useThemeTokens(tokensOverride);

  const length = Math.max(0.1, Number(config.length) || 0.1);
  const xTicks = computeNiceTicks(config.length);
  const guidePositions = getGuidePositions(config);

  const data = result.points.map((p) => ({
    x: Number(p.x.toFixed(2)),
    v: p.v,
    m: p.m,
    d: p.d * 1000, // Convert m to mm for display
  }));

  const tickStyle = {
    fontSize: 10,
    fill: tokens.axis,
    fontFamily: "var(--font-mono)",
  };

  const chartMargin = {
    top: CHART_MARGIN_TOP,
    right: CHART_MARGIN_RIGHT,
    left: CHART_MARGIN_LEFT,
    bottom: CHART_MARGIN_BOTTOM,
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div
          className="px-2.5 py-1.5 rounded-sm text-xs border"
          style={{
            backgroundColor: tokens.tooltipBg,
            borderColor: tokens.tooltipBorder,
            color: tokens.text,
          }}
        >
          <p
            className="tabular-mono font-semibold mb-0.5"
            style={{ color: tokens.text }}
          >
            x = {label} m
          </p>
          {payload.map((entry: any, index: number) => (
            <p
              key={index}
              className="tabular-mono"
              style={{ color: entry.color }}
            >
              {entry.name}: {Number(entry.value.toFixed(2))}{" "}
              {entry.dataKey === "v"
                ? "kN"
                : entry.dataKey === "m"
                  ? "kNm"
                  : "mm"}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const renderGuides = () =>
    guidePositions.map((pos) => (
      <ReferenceLine
        key={`guide-${pos}`}
        x={pos}
        stroke={tokens.guide}
        strokeDasharray="3 3"
        strokeWidth={1}
        ifOverflow="extendDomain"
      />
    ));

  return (
    <div className="space-y-2">
      {/* Support Reactions Output */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
        {result.reactions.map((r, i) => {
          const hasForce = Math.abs(r.R) > 1e-4;
          const forceDir = hasForce ? (r.R >= 0 ? " ↑" : " ↓") : "";
          const hasMoment = Math.abs(r.M) > 1e-4;
          // Solver stores M = -reactF[2*node+1], so r.M < 0 is CCW (↺) resisting moment
          const momentDir = r.M < 0 ? " ↺" : " ↻";
          return (
            <div
              key={i}
              className="bg-subtle px-2.5 py-1.5 rounded-sm border border-border"
            >
              <p className="text-[10px] font-mono text-muted uppercase tracking-wider leading-tight">
                Support @ {r.x.toFixed(2)} m
              </p>
              <p className="text-xs tabular-mono font-semibold text-text leading-snug">
                Ry: {Number(Math.abs(r.R).toFixed(2))}
                <span className="text-muted font-normal"> kN{forceDir}</span>
              </p>
              {hasMoment && (
                <p className="text-xs tabular-mono font-semibold text-text leading-snug">
                  M: {Number(Math.abs(r.M).toFixed(2))}
                  <span className="text-muted font-normal">
                    {" "}
                    kNm{momentDir}
                  </span>
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Collapsible Equilibrium Equations Drawer slot */}
      {afterReactions}

      {/* Shear Force Diagram */}
      <div>
        <div className="flex items-center justify-between mb-0.5">
          <h3 className="text-[10px] font-semibold text-text-secondary uppercase tracking-widest">
            Shear Force Diagram (V)
          </h3>
          <span className="text-[10px] font-mono text-muted">kN</span>
        </div>
        <div className="h-[168px] bg-surface border border-border rounded-sm py-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={chartMargin} syncId={syncId}>
              <CartesianGrid
                strokeDasharray="2 3"
                stroke={tokens.grid}
                vertical={false}
              />
              <XAxis
                dataKey="x"
                type="number"
                domain={[0, length]}
                ticks={xTicks}
                tick={tickStyle}
                axisLine={{ stroke: tokens.border }}
                tickLine={{ stroke: tokens.border }}
              />
              <YAxis
                tick={tickStyle}
                tickFormatter={(v) => Number(v.toFixed(2)).toString()}
                axisLine={{ stroke: tokens.border }}
                tickLine={{ stroke: tokens.border }}
                width={CHART_YAXIS_WIDTH}
              />
              {renderGuides()}
              <ReferenceLine y={0} stroke={tokens.refLine} />
              {!hideTooltip && (
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ stroke: tokens.refLine, strokeWidth: 1 }}
                />
              )}
              <Area
                type="monotone"
                dataKey="v"
                name="Shear"
                stroke={tokens.shear}
                strokeWidth={1.75}
                fillOpacity={1}
                fill={tokens.shearFill}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bending Moment Diagram */}
      <div>
        <div className="flex items-center justify-between mb-0.5">
          <h3 className="text-[10px] font-semibold text-text-secondary uppercase tracking-widest">
            Bending Moment Diagram (M)
          </h3>
          <span className="text-[10px] font-mono text-muted">kNm</span>
        </div>
        <div className="h-[168px] bg-surface border border-border rounded-sm py-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={chartMargin} syncId={syncId}>
              <CartesianGrid
                strokeDasharray="2 3"
                stroke={tokens.grid}
                vertical={false}
              />
              <XAxis
                dataKey="x"
                type="number"
                domain={[0, length]}
                ticks={xTicks}
                tick={tickStyle}
                axisLine={{ stroke: tokens.border }}
                tickLine={{ stroke: tokens.border }}
              />
              <YAxis
                tick={tickStyle}
                tickFormatter={(v) => Number(v.toFixed(2)).toString()}
                axisLine={{ stroke: tokens.border }}
                tickLine={{ stroke: tokens.border }}
                width={CHART_YAXIS_WIDTH}
              />
              {renderGuides()}
              <ReferenceLine y={0} stroke={tokens.refLine} />
              {!hideTooltip && (
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ stroke: tokens.refLine, strokeWidth: 1 }}
                />
              )}
              <Area
                type="step"
                dataKey="m"
                name="Moment"
                stroke={tokens.moment}
                strokeWidth={1.75}
                fillOpacity={1}
                fill={tokens.momentFill}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Deflection Diagram
      <div>
        <div className="flex items-center justify-between mb-0.5">
          <h3 className="text-[10px] font-semibold text-text-secondary uppercase tracking-widest">
            Deflection (δ)
          </h3>
          <span className="text-[10px] font-mono text-muted">mm</span>
        </div>
        <div className="h-[164px] bg-surface border border-border rounded-sm py-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={chartMargin} syncId={syncId}>
              <CartesianGrid strokeDasharray="2 3" stroke={tokens.grid} vertical={false} />
              <XAxis
                dataKey="x"
                type="number"
                domain={[0, length]}
                ticks={xTicks}
                tick={tickStyle}
                axisLine={{ stroke: tokens.border }}
                tickLine={{ stroke: tokens.border }}
              />
              <YAxis
                tick={tickStyle}
                tickFormatter={v => Number(v.toFixed(3)).toString()}
                axisLine={{ stroke: tokens.border }}
                tickLine={{ stroke: tokens.border }}
                width={CHART_YAXIS_WIDTH}
              />
              {renderGuides()}
              <ReferenceLine y={0} stroke={tokens.refLine} />
              {!hideTooltip && (
                <Tooltip content={<CustomTooltip />} cursor={{ stroke: tokens.refLine, strokeWidth: 1 }} />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div> */}
    </div>
  );
};
