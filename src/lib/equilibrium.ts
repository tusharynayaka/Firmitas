import type { BeamConfig, BeamResult } from '../types/beam.types';

export const UNSUPPORTED_EQUILIBRIUM_MSG =
  'Equations are shown for statically determinate beams (pin + roller, or a single fixed support).';

export const EQUILIBRIUM_TOLERANCE = 1e-6;

export interface EquivalentLoad {
  label: string;
  formula: string;
  force: number; // kN (+ up, - down)
  x: number; // m from left end
}

export interface EquilibriumCheckItem {
  label: string;
  computed: number;
  solver: number;
  diff: number;
  ok: boolean;
  unit: 'kN' | 'kNm';
}

export interface EquilibriumReactionLine {
  symbol: string;
  value: number; // physical sign (+ up / CCW, - down / CW)
  unit: 'kN' | 'kNm';
  direction: '↑' | '↓' | '↺' | '↻' | '';
  text: string;
}

export interface EquilibriumSolution {
  supported: true;
  caseType: 'pin-roller' | 'cantilever';
  convention: string;
  equivalentLoads: EquivalentLoad[];
  appliedMoments: { label: string; value: number; x: number }[];
  fyEquation: string[];
  momentTitle: string;
  momentEquation: string[];
  solvedReactions: EquilibriumReactionLine[];
  checks: EquilibriumCheckItem[];
  allMatch: boolean;
}

export interface EquilibriumUnsupported {
  supported: false;
  message: string;
}

export type EquilibriumOutput = EquilibriumSolution | EquilibriumUnsupported;

/** Format a number with at most 3 decimals, trimming trailing zeros. Never returns NaN/Infinity. */
export function fmtNum(value: number, maxDecimals = 3): string {
  if (!Number.isFinite(value)) return '0';
  const cleaned = Math.abs(value) < 1e-9 ? 0 : value;
  const rounded = Number(cleaned.toFixed(maxDecimals));
  return Object.is(rounded, -0) ? '0' : rounded.toString();
}

function fmtAbs(value: number, maxDecimals = 3): string {
  return fmtNum(Math.abs(value), maxDecimals);
}

function fmtForceWithDir(value: number): string {
  if (!Number.isFinite(value) || Math.abs(value) < 1e-9) return '0 kN';
  return `${fmtAbs(value)} kN ${value > 0 ? '↑' : '↓'}`;
}

function fmtMomentWithDir(value: number): string {
  if (!Number.isFinite(value) || Math.abs(value) < 1e-9) return '0 kNm';
  return `${fmtAbs(value)} kNm ${value > 0 ? '↺' : '↻'}`;
}

function fmtSigned(value: number, isFirst: boolean): string {
  if (isFirst) return fmtNum(value);
  return value >= 0 ? `+ ${fmtAbs(value)}` : `− ${fmtAbs(value)}`;
}

function isFiniteInput(val: number | '' | undefined): val is number {
  return typeof val === 'number' && Number.isFinite(val);
}

/**
 * Pure static-equilibrium hand-calculation solver matching src/lib/beamSolver.ts conventions.
 * Does NOT modify solver output; optionally checks solved reactions against solver `result`.
 */
export function computeEquilibrium(
  config: BeamConfig,
  result?: BeamResult | null
): EquilibriumOutput {
  // Validate beam length
  if (!isFiniteInput(config.length) || config.length <= 0) {
    return { supported: false, message: UNSUPPORTED_EQUILIBRIUM_MSG };
  }
  const L = config.length;

  // Validate supports (need finite positions, no empty strings)
  if (!config.supports.length || config.supports.some(s => !isFiniteInput(s.x) || s.x < -1e-6 || s.x > L + 1e-6)) {
    return { supported: false, message: UNSUPPORTED_EQUILIBRIUM_MSG };
  }

  // Classify determinate support configuration
  let caseType: 'pin-roller' | 'cantilever';
  let supportA: { x: number; type: string };
  let supportB: { x: number; type: string } | null = null;

  if (config.supports.length === 1 && config.supports[0].type === 'fixed') {
    caseType = 'cantilever';
    supportA = { x: config.supports[0].x as number, type: 'fixed' };
  } else if (config.supports.length === 2) {
    const types = config.supports.map(s => s.type).sort().join('+');
    if (types !== 'pin+roller') {
      return { supported: false, message: UNSUPPORTED_EQUILIBRIUM_MSG };
    }
    const sorted = [...config.supports].sort((a, b) => (a.x as number) - (b.x as number));
    if (Math.abs((sorted[1].x as number) - (sorted[0].x as number)) < 1e-6) {
      return { supported: false, message: UNSUPPORTED_EQUILIBRIUM_MSG };
    }
    caseType = 'pin-roller';
    supportA = { x: sorted[0].x as number, type: sorted[0].type };
    supportB = { x: sorted[1].x as number, type: sorted[1].type };
  } else {
    return { supported: false, message: UNSUPPORTED_EQUILIBRIUM_MSG };
  }

  // Validate loads and build equivalent point loads
  const eqLoads: EquivalentLoad[] = [];
  const appliedMoments: { label: string; value: number; x: number }[] = [];

  for (let i = 0; i < config.loads.length; i++) {
    const load = config.loads[i];
    const idxLabel = `Load ${i + 1}`;
    if (!isFiniteInput(load.x) || !isFiniteInput(load.magnitude)) {
      return { supported: false, message: UNSUPPORTED_EQUILIBRIUM_MSG };
    }

    if (load.type === 'point') {
      const mag = load.magnitude;
      const x = load.x;
      eqLoads.push({
        label: `${idxLabel} (Point)`,
        formula: `${fmtForceWithDir(mag)} at x = ${fmtNum(x)} m`,
        force: mag,
        x,
      });
    } else if (load.type === 'moment') {
      appliedMoments.push({
        label: `${idxLabel} (Moment)`,
        value: load.magnitude,
        x: load.x,
      });
    } else if (load.type === 'distributed') {
      if (!isFiniteInput(load.endX)) {
        return { supported: false, message: UNSUPPORTED_EQUILIBRIUM_MSG };
      }
      const x1 = load.x;
      const x2 = load.endX;
      const segLen = x2 - x1;
      if (segLen < -1e-9) {
        return { supported: false, message: UNSUPPORTED_EQUILIBRIUM_MSG };
      }
      const w1 = load.magnitude;
      const w2 =
        load.endMagnitude === undefined || load.endMagnitude === ''
          ? w1
          : load.endMagnitude;
      if (!Number.isFinite(w2)) {
        return { supported: false, message: UNSUPPORTED_EQUILIBRIUM_MSG };
      }
      if (segLen <= 1e-9) {
        eqLoads.push({
          label: `${idxLabel} (UDL, zero length)`,
          formula: `F = 0 kN`,
          force: 0,
          x: x1,
        });
        continue;
      }

      if (Math.abs(w1 - w2) < 1e-9) {
        // Uniform distributed load
        const force = w1 * segLen;
        const xc = x1 + segLen / 2;
        eqLoads.push({
          label: `${idxLabel} (UDL)`,
          formula: `${fmtNum(w1)} kN/m × ${fmtNum(segLen)} m = ${fmtForceWithDir(force)} at x = ${fmtNum(xc)} m`,
          force,
          x: xc,
        });
      } else if (w1 * w2 >= 0) {
        // Same-sign trapezoid: split into rectangle + triangle
        const sign = w1 !== 0 ? Math.sign(w1) : Math.sign(w2);
        const absMin = Math.min(Math.abs(w1), Math.abs(w2));
        const wRect = sign * absMin;
        if (absMin > 1e-9) {
          const fRect = wRect * segLen;
          const xRect = x1 + segLen / 2;
          eqLoads.push({
            label: `${idxLabel} (Rect)`,
            formula: `${fmtNum(wRect)} kN/m × ${fmtNum(segLen)} m = ${fmtForceWithDir(fRect)} at x = ${fmtNum(xRect)} m`,
            force: fRect,
            x: xRect,
          });
        }
        const leftHeavy = Math.abs(w1) > Math.abs(w2);
        const wTri = leftHeavy ? w1 - wRect : w2 - wRect;
        const fTri = 0.5 * wTri * segLen;
        const xTri = leftHeavy ? x1 + segLen / 3 : x1 + (2 * segLen) / 3;
        const triOffsetStr = leftHeavy ? `${fmtNum(segLen)}/3` : `2×${fmtNum(segLen)}/3`;
        eqLoads.push({
          label: `${idxLabel} (Tri)`,
          formula: `0.5 × ${fmtNum(wTri)} kN/m × ${fmtNum(segLen)} m = ${fmtForceWithDir(fTri)} at x = ${fmtNum(x1)} + ${triOffsetStr} = ${fmtNum(xTri)} m`,
          force: fTri,
          x: xTri,
        });
      } else {
        // Reversing-sign trapezoid: split into two triangles at zero crossing
        const l1 = segLen * (Math.abs(w1) / (Math.abs(w1) + Math.abs(w2)));
        const l2 = segLen - l1;
        const xZero = x1 + l1;
        const f1 = 0.5 * w1 * l1;
        const xc1 = x1 + l1 / 3;
        const f2 = 0.5 * w2 * l2;
        const xc2 = x2 - l2 / 3;
        eqLoads.push({
          label: `${idxLabel} (Tri 1)`,
          formula: `0.5 × ${fmtNum(w1)} kN/m × ${fmtNum(l1)} m = ${fmtForceWithDir(f1)} at x = ${fmtNum(xc1)} m (zero @ ${fmtNum(xZero)} m)`,
          force: f1,
          x: xc1,
        });
        eqLoads.push({
          label: `${idxLabel} (Tri 2)`,
          formula: `0.5 × ${fmtNum(w2)} kN/m × ${fmtNum(l2)} m = ${fmtForceWithDir(f2)} at x = ${fmtNum(xc2)} m`,
          force: f2,
          x: xc2,
        });
      }
    }
  }

  // Sum forces and moments about support A
  const xA = supportA.x;
  const sumForces = eqLoads.reduce((acc, l) => acc + l.force, 0);
  const sumLoadMoments =
    eqLoads.reduce((acc, l) => acc + l.force * (l.x - xA), 0) +
    appliedMoments.reduce((acc, m) => acc + m.value, 0);

  if (!Number.isFinite(sumForces) || !Number.isFinite(sumLoadMoments)) {
    return { supported: false, message: UNSUPPORTED_EQUILIBRIUM_MSG };
  }

  // Build moment terms string about A
  const momentTermParts: string[] = [];
  eqLoads.forEach(l => {
    const lever = l.x - xA;
    if (Math.abs(l.force) < 1e-9 || Math.abs(lever) < 1e-9) return;
    const term = l.force * lever;
    const prefix = momentTermParts.length === 0 ? '' : term >= 0 ? ' + ' : ' − ';
    momentTermParts.push(`${prefix}${fmtAbs(term)}`);
  });
  appliedMoments.forEach(m => {
    if (Math.abs(m.value) < 1e-9) return;
    const prefix = momentTermParts.length === 0 ? '' : m.value >= 0 ? ' + ' : ' − ';
    momentTermParts.push(`${prefix}${fmtAbs(m.value)}`);
  });

  const momentDetailParts: string[] = [];
  eqLoads.forEach(l => {
    const lever = l.x - xA;
    if (Math.abs(l.force) < 1e-9) return;
    momentDetailParts.push(`(${fmtNum(l.force)} × ${fmtNum(lever)})`);
  });
  appliedMoments.forEach(m => {
    if (Math.abs(m.value) < 1e-9) return;
    momentDetailParts.push(`(${fmtNum(m.value)})`);
  });

  const fyLoadTerms = eqLoads
    .filter(l => Math.abs(l.force) >= 1e-9)
    .map((l, i) => fmtSigned(l.force, i === 0));

  const solvedReactions: EquilibriumReactionLine[] = [];
  const checks: EquilibriumCheckItem[] = [];
  const fyEquation: string[] = [];
  const momentEquation: string[] = [];

  if (caseType === 'pin-roller' && supportB) {
    const xB = supportB.x;
    const span = xB - xA;
    const rB = -sumLoadMoments / span;
    const rA = -sumForces - rB;

    const loadsFyStr = fyLoadTerms.length ? fyLoadTerms.join(' ') : '0';
    fyEquation.push(`R_A + R_B ${loadsFyStr.startsWith('−') || loadsFyStr === '0' ? loadsFyStr : `+ ${loadsFyStr}`} = 0`);
    fyEquation.push(`R_A = ${fmtNum(-sumForces)} − (${fmtNum(rB)}) = ${fmtNum(rA)} kN`);

    const detStr = momentDetailParts.length ? momentDetailParts.join(' + ') : '0';
    momentEquation.push(`R_B × ${fmtNum(span)} + ${detStr} = 0`);
    if (momentTermParts.length) {
      momentEquation.push(`R_B × ${fmtNum(span)} + (${momentTermParts.join('')}) = 0`);
    }
    momentEquation.push(`R_B = ${fmtNum(-sumLoadMoments)} / ${fmtNum(span)} = ${fmtNum(rB)} kN`);

    solvedReactions.push({
      symbol: 'R_A',
      value: rA,
      unit: 'kN',
      direction: Math.abs(rA) < 1e-9 ? '' : rA > 0 ? '↑' : '↓',
      text: `R_A (x = ${fmtNum(xA)} m) = ${fmtForceWithDir(rA)}`,
    });
    solvedReactions.push({
      symbol: 'R_B',
      value: rB,
      unit: 'kN',
      direction: Math.abs(rB) < 1e-9 ? '' : rB > 0 ? '↑' : '↓',
      text: `R_B (x = ${fmtNum(xB)} m) = ${fmtForceWithDir(rB)}`,
    });

    if (result && result.reactions.length > 0) {
      const findSolver = (targetX: number) =>
        result.reactions.reduce((best, cur) =>
          Math.abs(cur.x - targetX) < Math.abs(best.x - targetX) ? cur : best
        );
      const sA = findSolver(xA);
      const sB = findSolver(xB);
      const diffA = Math.abs(rA - sA.R);
      const diffB = Math.abs(rB - sB.R);
      checks.push({
        label: 'R_A',
        computed: rA,
        solver: sA.R,
        diff: diffA,
        ok: diffA <= EQUILIBRIUM_TOLERANCE,
        unit: 'kN',
      });
      checks.push({
        label: 'R_B',
        computed: rB,
        solver: sB.R,
        diff: diffB,
        ok: diffB <= EQUILIBRIUM_TOLERANCE,
        unit: 'kN',
      });
    }
  } else {
    // Cantilever (single fixed support at xA)
    const rA = -sumForces;
    const mAPhys = -sumLoadMoments; // + = CCW (↺), - = CW (↻)
    // beamSolver.ts stores M = -reactF[2*node+1], so solver sign is negated relative to physical CCW+
    const mASolverExpected = -mAPhys;

    const loadsFyStr = fyLoadTerms.length ? fyLoadTerms.join(' ') : '0';
    fyEquation.push(`R_A ${loadsFyStr.startsWith('−') || loadsFyStr === '0' ? loadsFyStr : `+ ${loadsFyStr}`} = 0`);
    fyEquation.push(`R_A = ${fmtNum(rA)} kN`);

    const detStr = momentDetailParts.length ? momentDetailParts.join(' + ') : '0';
    momentEquation.push(`M_A + ${detStr} = 0`);
    if (momentTermParts.length) {
      momentEquation.push(`M_A + (${momentTermParts.join('')}) = 0`);
    }
    momentEquation.push(`M_A = ${fmtNum(mAPhys)} kNm`);

    solvedReactions.push({
      symbol: 'R_A',
      value: rA,
      unit: 'kN',
      direction: Math.abs(rA) < 1e-9 ? '' : rA > 0 ? '↑' : '↓',
      text: `R_A (x = ${fmtNum(xA)} m) = ${fmtForceWithDir(rA)}`,
    });
    solvedReactions.push({
      symbol: 'M_A',
      value: mAPhys,
      unit: 'kNm',
      direction: Math.abs(mAPhys) < 1e-9 ? '' : mAPhys > 0 ? '↺' : '↻',
      text: `M_A (x = ${fmtNum(xA)} m) = ${fmtMomentWithDir(mAPhys)}`,
    });

    if (result && result.reactions.length > 0) {
      const sA = result.reactions[0];
      const diffR = Math.abs(rA - sA.R);
      const diffM = Math.abs(mASolverExpected - sA.M);
      checks.push({
        label: 'R_A',
        computed: rA,
        solver: sA.R,
        diff: diffR,
        ok: diffR <= EQUILIBRIUM_TOLERANCE,
        unit: 'kN',
      });
      checks.push({
        label: 'M_A',
        computed: mASolverExpected,
        solver: sA.M,
        diff: diffM,
        ok: diffM <= EQUILIBRIUM_TOLERANCE,
        unit: 'kNm',
      });
    }
  }

  const allMatch = checks.every(c => c.ok);

  return {
    supported: true,
    caseType,
    convention: 'Convention: ↑ +Fy, ↓ −Fy, ↺ +M (CCW), ↻ −M (CW). Moments taken about A (left support).',
    equivalentLoads: eqLoads,
    appliedMoments,
    fyEquation,
    momentTitle: `ΣM_A = 0 (about x = ${fmtNum(xA)} m)`,
    momentEquation,
    solvedReactions,
    checks,
    allMatch,
  };
}
