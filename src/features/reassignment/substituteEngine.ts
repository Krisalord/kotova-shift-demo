import type {
  AppState,
  AutoAssignPlan,
  AutoAssignPlanStep,
  Cleaner,
  DispatchStrategyPreset,
  DisqualificationBlock,
  DisqualificationReasonCode,
  ScoreBreakdown,
  ScoreFactorBreakdown,
  ScoreReason,
  ScoringWeights,
  Shift,
  SubstituteEvaluation,
  TimeShiftOption,
  TwoStepSwapOption,
  UnresolvedShiftPlanItem,
} from '../../shared/types';
import {
  OFFICE_KEY_DETOUR_MINUTES,
  calculateKeyPickupDetour,
  formatMinutes,
  getTravelTimeMinutes,
} from '../../shared/travelMatrix';

export const MAX_DAILY_WORK_MINUTES = 450; // 7.5 hours
export const SAME_DAY_CUTOFF_MINUTES = 18 * 60; // 18:00
export const TIME_SHIFT_STEP_MINUTES = 15;

export const SCORING_PRESETS: Record<DispatchStrategyPreset, ScoringWeights> = {
  BALANCED: {
    proximity: 35,
    continuity: 30,
    keyReadiness: 15,
    workloadBalance: 20,
  },
  FASTEST_ARRIVAL: {
    proximity: 50,
    keyReadiness: 35,
    continuity: 10,
    workloadBalance: 5,
  },
  CUSTOMER_CONTINUITY: {
    continuity: 50,
    workloadBalance: 30,
    proximity: 15,
    keyReadiness: 5,
  },
};

const WEIGHT_KEYS: readonly (keyof ScoringWeights)[] = [
  'proximity',
  'continuity',
  'keyReadiness',
  'workloadBalance',
];

export function normalizeWeights(weights: ScoringWeights): ScoringWeights {
  const sanitized = WEIGHT_KEYS.map((key) => {
    const value = weights[key];
    return Number.isFinite(value) && value > 0 ? value : 0;
  });

  const total = sanitized.reduce((sum, v) => sum + v, 0);
  if (total === 0) {
    return {
      proximity: 25,
      continuity: 25,
      keyReadiness: 25,
      workloadBalance: 25,
    };
  }

  const exact = sanitized.map((v) => (v / total) * 100);
  const floors = exact.map((v) => Math.floor(v));
  const remainder = 100 - floors.reduce((sum, v) => sum + v, 0);

  // Largest-remainder allocation guarantees integer weights always sum to exactly 100.
  const order = exact
    .map((v, index) => ({ index, frac: v - floors[index] }))
    .sort((a, b) => b.frac - a.frac || a.index - b.index);

  for (let i = 0; i < remainder; i++) {
    floors[order[i].index] += 1;
  }

  return {
    proximity: floors[0],
    continuity: floors[1],
    keyReadiness: floors[2],
    workloadBalance: floors[3],
  };
}

export function rebalanceWeights(
  currentWeights: ScoringWeights,
  changedKey: keyof ScoringWeights,
  nextValue: number,
): ScoringWeights {
  const clampedTarget = Number.isFinite(nextValue)
    ? Math.max(0, Math.min(100, Math.round(nextValue)))
    : 0;
  const remainingBudget = 100 - clampedTarget;
  const otherKeys = WEIGHT_KEYS.filter((k) => k !== changedKey);

  if (remainingBudget === 0) {
    return {
      proximity: changedKey === 'proximity' ? 100 : 0,
      continuity: changedKey === 'continuity' ? 100 : 0,
      keyReadiness: changedKey === 'keyReadiness' ? 100 : 0,
      workloadBalance: changedKey === 'workloadBalance' ? 100 : 0,
    };
  }

  const sanitizedOthers = otherKeys.map((k) => {
    const val = currentWeights[k];
    return Number.isFinite(val) && val > 0 ? val : 0;
  });
  const otherSum = sanitizedOthers.reduce((sum, v) => sum + v, 0);

  const exactOthers =
    otherSum === 0
      ? otherKeys.map(() => remainingBudget / otherKeys.length)
      : sanitizedOthers.map((v) => (v / otherSum) * remainingBudget);

  const floors = exactOthers.map((v) => Math.floor(v));
  const leftover = remainingBudget - floors.reduce((sum, v) => sum + v, 0);
  const order = exactOthers
    .map((v, index) => ({ index, frac: v - floors[index] }))
    .sort((a, b) => b.frac - a.frac || a.index - b.index);

  for (let i = 0; i < leftover; i++) {
    floors[order[i].index] += 1;
  }

  const next: ScoringWeights = {
    proximity: 0,
    continuity: 0,
    keyReadiness: 0,
    workloadBalance: 0,
  };
  next[changedKey] = clampedTarget;
  otherKeys.forEach((k, idx) => {
    next[k] = floors[idx];
  });
  return next;
}

export interface SubstituteEngineOptions {
  officeKeyDetourMinutes?: number;
  weights?: ScoringWeights;
}

function isScoringWeights(
  value: SubstituteEngineOptions | ScoringWeights,
): value is ScoringWeights {
  return (
    'proximity' in value &&
    'continuity' in value &&
    'keyReadiness' in value &&
    'workloadBalance' in value
  );
}

export function evaluateSubstitutes(
  targetShift: Shift,
  cleaners: Cleaner[],
  allShifts: Shift[],
  optionsOrWeights?: SubstituteEngineOptions | ScoringWeights,
): SubstituteEvaluation[] {
  const options: SubstituteEngineOptions = optionsOrWeights
    ? isScoringWeights(optionsOrWeights)
      ? { weights: optionsOrWeights }
      : optionsOrWeights
    : {};

  const officeKeyDetourMinutes =
    options.officeKeyDetourMinutes ?? OFFICE_KEY_DETOUR_MINUTES;
  const weights = normalizeWeights(options.weights ?? SCORING_PRESETS.BALANCED);

  const evaluations = cleaners.map((cleaner) =>
    evaluateSingleCleaner(
      targetShift,
      cleaner,
      cleaners,
      allShifts,
      officeKeyDetourMinutes,
      weights,
    ),
  );

  return evaluations.sort((a, b) => {
    if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
    if (a.eligible && b.eligible && b.score !== a.score) {
      return b.score - a.score;
    }
    return a.cleanerName.localeCompare(b.cleanerName);
  });
}

function evaluateSingleCleaner(
  target: Shift,
  cleaner: Cleaner,
  cleaners: Cleaner[],
  allShifts: Shift[],
  officeKeyDetourMinutes: number,
  weights: ScoringWeights,
): SubstituteEvaluation {
  const cleanerShifts = getCleanerActiveShifts(cleaner.id, target.id, allShifts);
  const { prevShift, nextShift } = findAdjacentShifts(cleanerShifts, target);

  const originalCleaner = target.expectedCleanerId
    ? cleaners.find((c) => c.id === target.expectedCleanerId)
    : undefined;

  const { requiresKeyPickup, keyDetourMinutes } = calculateKeyPickupDetour(
    target.keyLocation,
    originalCleaner?.status,
    officeKeyDetourMinutes,
  );

  const disqualificationBlocks = evaluateHardConstraints(
    target,
    cleaner,
    cleanerShifts,
    prevShift,
    nextShift,
    keyDetourMinutes,
  );

  if (disqualificationBlocks.length > 0) {
    return {
      cleanerId: cleaner.id,
      cleanerName: cleaner.name,
      eligible: false,
      score: 0,
      scoreBreakdown: buildZeroBreakdown(weights),
      requiresKeyPickup,
      keyDetourMinutes,
      reasons: [],
      disqualificationBlocks,
      disqualificationReasons: disqualificationBlocks.map((b) => b.message),
    };
  }

  const { score, scoreBreakdown, reasons } = calculateSoftScore(
    target,
    cleaner,
    cleanerShifts,
    prevShift,
    nextShift,
    requiresKeyPickup,
    keyDetourMinutes,
    weights,
  );

  return {
    cleanerId: cleaner.id,
    cleanerName: cleaner.name,
    eligible: true,
    score,
    scoreBreakdown,
    requiresKeyPickup,
    keyDetourMinutes,
    reasons,
    disqualificationBlocks: [],
    disqualificationReasons: [],
  };
}

function buildZeroBreakdown(weights: ScoringWeights): ScoreBreakdown {
  return {
    proximity: { factor: 0, weight: weights.proximity, points: 0 },
    continuity: { factor: 0, weight: weights.continuity, points: 0 },
    keyReadiness: { factor: 0, weight: weights.keyReadiness, points: 0 },
    workloadBalance: { factor: 0, weight: weights.workloadBalance, points: 0 },
  };
}

function getCleanerActiveShifts(
  cleanerId: string,
  targetShiftId: string,
  allShifts: Shift[],
): Shift[] {
  return allShifts
    .filter(
      (s) =>
        s.assignedCleanerId === cleanerId &&
        s.id !== targetShiftId &&
        s.status !== 'NEEDS_COVER',
    )
    .sort((a, b) => a.startMinutes - b.startMinutes);
}

function findAdjacentShifts(
  cleanerShifts: Shift[],
  target: Shift,
): { prevShift: Shift | undefined; nextShift: Shift | undefined } {
  const prevShift = [...cleanerShifts]
    .reverse()
    .find((s) => s.endMinutes <= target.startMinutes);

  const nextShift = cleanerShifts.find(
    (s) => s.startMinutes >= target.endMinutes,
  );

  return { prevShift, nextShift };
}

function evaluateHardConstraints(
  target: Shift,
  cleaner: Cleaner,
  cleanerShifts: Shift[],
  prevShift: Shift | undefined,
  nextShift: Shift | undefined,
  keyDetourMinutes: number,
): DisqualificationBlock[] {
  const blocks: DisqualificationBlock[] = [];

  if (cleaner.status !== 'AVAILABLE') {
    blocks.push({
      code: 'CLEANER_UNAVAILABLE',
      message: 'Marked as sick / unavailable',
    });
  }

  if (target.hasPets && cleaner.hasPetAllergy) {
    blocks.push({
      code: 'PET_ALLERGY',
      message: 'Pet allergy (pets at home)',
    });
  }

  if (target.requiresCar && !cleaner.hasCar) {
    blocks.push({
      code: 'CAR_REQUIRED',
      message: 'Requires car (cleaner has no car)',
    });
  }

  const overlappingShift = cleanerShifts.find(
    (s) => s.startMinutes < target.endMinutes && s.endMinutes > target.startMinutes,
  );
  if (overlappingShift) {
    blocks.push({
      code: 'SHIFT_OVERLAP',
      overlappingShiftId: overlappingShift.id,
      overlapStartMinutes: overlappingShift.startMinutes,
      overlapEndMinutes: overlappingShift.endMinutes,
      message: `Overlaps with shift at ${formatMinutes(overlappingShift.startMinutes)}–${formatMinutes(overlappingShift.endMinutes)}`,
    });
  }

  if (prevShift) {
    const baseTravel = getTravelTimeMinutes(prevShift.district, target.district);
    const requiredTravel = baseTravel + keyDetourMinutes;
    const gap = target.startMinutes - prevShift.endMinutes;
    if (gap < requiredTravel) {
      if (keyDetourMinutes > 0 && gap >= baseTravel) {
        blocks.push({
          code: 'KEY_DETOUR_TRAVEL_CONFLICT',
          fromDistrict: prevShift.district,
          toDistrict: target.district,
          travelMinutes: baseTravel,
          keyDetourMinutes,
          requiredMinutes: requiredTravel,
          availableGapMinutes: gap,
          message: `Office key-safe detour conflict from ${prevShift.district}: needs ${baseTravel} min travel + ${keyDetourMinutes} min key pickup (${requiredTravel} min total), only ${gap} min gap`,
        });
      } else {
        blocks.push({
          code: 'TRAVEL_CONFLICT_PREV',
          fromDistrict: prevShift.district,
          toDistrict: target.district,
          travelMinutes: baseTravel,
          keyDetourMinutes,
          requiredMinutes: requiredTravel,
          availableGapMinutes: gap,
          message:
            keyDetourMinutes > 0
              ? `Travel conflict from ${prevShift.district} (+${keyDetourMinutes} min key detour): needs ${requiredTravel} min, only ${gap} min gap`
              : `Travel conflict from ${prevShift.district}: needs ${baseTravel} min, only ${gap} min gap`,
        });
      }
    }
  }

  if (nextShift) {
    const travelNeeded = getTravelTimeMinutes(target.district, nextShift.district);
    const gap = nextShift.startMinutes - target.endMinutes;
    if (gap < travelNeeded) {
      blocks.push({
        code: 'TRAVEL_CONFLICT_NEXT',
        fromDistrict: target.district,
        toDistrict: nextShift.district,
        travelMinutes: travelNeeded,
        requiredMinutes: travelNeeded,
        availableGapMinutes: gap,
        message: `Travel conflict to ${nextShift.district}: needs ${travelNeeded} min, only ${gap} min gap`,
      });
    }
  }

  return blocks;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function roundTo(value: number, decimals: number): number {
  const scale = 10 ** decimals;
  return Math.round(value * scale) / scale;
}

function travelProximityFactor(minutes: number): number {
  return clamp01(1 - Math.max(0, minutes - 5) / 35);
}

function buildFactorBreakdown(
  factor: number,
  weight: number,
): ScoreFactorBreakdown {
  return {
    factor: roundTo(factor, 2),
    weight,
    points: roundTo(factor * weight, 1),
  };
}

function calculateSoftScore(
  target: Shift,
  cleaner: Cleaner,
  cleanerShifts: Shift[],
  prevShift: Shift | undefined,
  nextShift: Shift | undefined,
  requiresKeyPickup: boolean,
  keyDetourMinutes: number,
  weights: ScoringWeights,
): { score: number; scoreBreakdown: ScoreBreakdown; reasons: ScoreReason[] } {
  const reasons: ScoreReason[] = [];

  const previousVisits = cleaner.pastVisitsByHome[target.homeId] ?? 0;
  const continuityFactor = Math.min(previousVisits / 2, 1);

  const prevTravel = prevShift
    ? getTravelTimeMinutes(prevShift.district, target.district)
    : 0;
  const nextTravel = nextShift
    ? getTravelTimeMinutes(target.district, nextShift.district)
    : 0;

  const prevFactor = prevShift ? travelProximityFactor(prevTravel) : 1;
  const nextFactor = nextShift ? travelProximityFactor(nextTravel) : 1;
  const proximityFactor = 0.65 * prevFactor + 0.35 * nextFactor;

  const keyReadinessFactor = requiresKeyPickup
    ? keyDetourMinutes > 0
      ? clamp01(1 - keyDetourMinutes / 20)
      : 0.75
    : 1;

  const existingMinutes = cleanerShifts.reduce(
    (sum, s) => sum + (s.endMinutes - s.startMinutes),
    0,
  );
  const projectedMinutes =
    existingMinutes + (target.endMinutes - target.startMinutes);
  const workloadBalanceFactor = clamp01(
    1 - projectedMinutes / MAX_DAILY_WORK_MINUTES,
  );

  const scoreBreakdown: ScoreBreakdown = {
    proximity: buildFactorBreakdown(proximityFactor, weights.proximity),
    continuity: buildFactorBreakdown(continuityFactor, weights.continuity),
    keyReadiness: buildFactorBreakdown(keyReadinessFactor, weights.keyReadiness),
    workloadBalance: buildFactorBreakdown(
      workloadBalanceFactor,
      weights.workloadBalance,
    ),
  };

  const rawScore =
    proximityFactor * weights.proximity +
    continuityFactor * weights.continuity +
    keyReadinessFactor * weights.keyReadiness +
    workloadBalanceFactor * weights.workloadBalance;

  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  if (previousVisits > 0) {
    reasons.push({
      code: 'CONTINUITY_VISITS',
      params: { count: previousVisits },
      label: `Cleaned here ${previousVisits}x before`,
      points: Math.round(continuityFactor * weights.continuity),
    });
  }

  reasons.push(
    prevShift
      ? {
          code: 'TRAVEL_FROM_PREV',
          params: { minutes: prevTravel, district: prevShift.district },
          label: `${prevTravel} min travel from ${prevShift.district}`,
          points: Math.round(prevFactor * 0.65 * weights.proximity),
        }
      : {
          code: 'FIRST_SHIFT_OF_DAY',
          label: 'First shift of the day',
          points: Math.round(0.65 * weights.proximity),
        },
  );

  reasons.push(
    nextShift
      ? {
          code: 'TRAVEL_TO_NEXT',
          params: { minutes: nextTravel, district: nextShift.district },
          label: `${nextTravel} min travel to ${nextShift.district}`,
          points: Math.round(nextFactor * 0.35 * weights.proximity),
        }
      : {
          code: 'NO_FOLLOWING_CONFLICT',
          label: 'No following shift conflict',
          points: Math.round(0.35 * weights.proximity),
        },
  );

  if (requiresKeyPickup) {
    reasons.push({
      code: 'KEY_DETOUR_REQUIRED',
      params: { minutes: keyDetourMinutes },
      label: `Office key-safe detour (+${keyDetourMinutes} min)`,
      points: Math.round(keyReadinessFactor * weights.keyReadiness),
    });
  } else {
    reasons.push({
      code: 'DIRECT_KEY_ACCESS',
      label: 'Direct key access (0 min detour)',
      points: weights.keyReadiness,
    });
  }

  if (projectedMinutes > MAX_DAILY_WORK_MINUTES) {
    reasons.push({
      code: 'EXCEEDS_DAILY_WORKLOAD',
      label: 'Exceeds 7.5h daily workload',
      points: -10,
    });
  } else {
    reasons.push({
      code: 'WORKLOAD_HEADROOM',
      params: { hours: Math.round((projectedMinutes / 60) * 10) / 10 },
      label: `Workload headroom (${Math.round((projectedMinutes / 60) * 10) / 10}h / 7.5h)`,
      points: Math.round(workloadBalanceFactor * weights.workloadBalance),
    });
  }

  return { score, scoreBreakdown, reasons };
}

export function exceedsDailyWorkLimit(
  cleanerId: string,
  addedShift: Shift,
  shifts: Shift[],
): boolean {
  const existingMinutes = getCleanerActiveShifts(
    cleanerId,
    addedShift.id,
    shifts,
  ).reduce((sum, s) => sum + (s.endMinutes - s.startMinutes), 0);

  return (
    existingMinutes + (addedShift.endMinutes - addedShift.startMinutes) >
    MAX_DAILY_WORK_MINUTES
  );
}

export function findTwoStepSwaps(
  shiftId: string,
  state: AppState,
  optionsOrWeights?: SubstituteEngineOptions | ScoringWeights,
): TwoStepSwapOption[] {
  const targetShift = state.shifts.find((s) => s.id === shiftId);
  if (!targetShift || targetShift.status !== 'NEEDS_COVER') {
    return [];
  }

  const expectedCleanerName = targetShift.expectedCleanerId
    ? (state.cleaners.find((c) => c.id === targetShift.expectedCleanerId)
        ?.name ?? null)
    : null;

  const options: TwoStepSwapOption[] = [];

  for (const displacedShift of state.shifts) {
    if (
      displacedShift.id === targetShift.id ||
      displacedShift.status !== 'SCHEDULED' ||
      !displacedShift.assignedCleanerId
    ) {
      continue;
    }

    const cleanerB = state.cleaners.find(
      (c) => c.id === displacedShift.assignedCleanerId,
    );
    if (!cleanerB || cleanerB.status !== 'AVAILABLE') {
      continue;
    }

    const shiftsWithoutSb = state.shifts.map((s) =>
      s.id === displacedShift.id
        ? { ...s, assignedCleanerId: null, status: 'NEEDS_COVER' as const }
        : s,
    );

    const leg2Eval = evaluateSubstitutes(
      targetShift,
      state.cleaners,
      shiftsWithoutSb,
      optionsOrWeights,
    ).find((e) => e.cleanerId === cleanerB.id);

    if (
      !leg2Eval ||
      !leg2Eval.eligible ||
      exceedsDailyWorkLimit(cleanerB.id, targetShift, shiftsWithoutSb)
    ) {
      continue;
    }

    const shiftsAfterLeg2 = state.shifts.map((s) => {
      if (s.id === displacedShift.id) {
        return { ...s, assignedCleanerId: null, status: 'NEEDS_COVER' as const };
      }
      if (s.id === targetShift.id) {
        return {
          ...s,
          assignedCleanerId: cleanerB.id,
          status: 'SCHEDULED' as const,
        };
      }
      return s;
    });

    const leg1Evals = evaluateSubstitutes(
      displacedShift,
      state.cleaners,
      shiftsAfterLeg2,
      optionsOrWeights,
    );

    for (const leg1Eval of leg1Evals) {
      if (
        !leg1Eval.eligible ||
        leg1Eval.cleanerId === cleanerB.id ||
        exceedsDailyWorkLimit(
          leg1Eval.cleanerId,
          displacedShift,
          shiftsAfterLeg2,
        )
      ) {
        continue;
      }

      options.push({
        id: `${displacedShift.id}:${leg1Eval.cleanerId}->${targetShift.id}:${cleanerB.id}`,
        targetShiftId: targetShift.id,
        displacedShiftId: displacedShift.id,
        leg1: {
          shiftId: displacedShift.id,
          shiftCustomerName: displacedShift.customerName,
          shiftDistrict: displacedShift.district,
          startMinutes: displacedShift.startMinutes,
          endMinutes: displacedShift.endMinutes,
          fromCleanerId: cleanerB.id,
          fromCleanerName: cleanerB.name,
          toCleanerId: leg1Eval.cleanerId,
          toCleanerName: leg1Eval.cleanerName,
          score: leg1Eval.score,
          scoreBreakdown: leg1Eval.scoreBreakdown,
          requiresKeyPickup: leg1Eval.requiresKeyPickup,
          keyDetourMinutes: leg1Eval.keyDetourMinutes,
        },
        leg2: {
          shiftId: targetShift.id,
          shiftCustomerName: targetShift.customerName,
          shiftDistrict: targetShift.district,
          startMinutes: targetShift.startMinutes,
          endMinutes: targetShift.endMinutes,
          fromCleanerId: targetShift.expectedCleanerId,
          fromCleanerName: expectedCleanerName,
          toCleanerId: cleanerB.id,
          toCleanerName: cleanerB.name,
          score: leg2Eval.score,
          scoreBreakdown: leg2Eval.scoreBreakdown,
          requiresKeyPickup: leg2Eval.requiresKeyPickup,
          keyDetourMinutes: leg2Eval.keyDetourMinutes,
        },
        requiresKeyPickup:
          leg1Eval.requiresKeyPickup || leg2Eval.requiresKeyPickup,
        totalKeyDetourMinutes:
          leg1Eval.keyDetourMinutes + leg2Eval.keyDetourMinutes,
        combinedScore: Math.round((leg1Eval.score + leg2Eval.score) / 2),
      });
    }
  }

  return options.sort((a, b) => {
    if (b.combinedScore !== a.combinedScore) {
      return b.combinedScore - a.combinedScore;
    }
    if (a.totalKeyDetourMinutes !== b.totalKeyDetourMinutes) {
      return a.totalKeyDetourMinutes - b.totalKeyDetourMinutes;
    }
    const leg2Cmp = a.leg2.toCleanerName.localeCompare(b.leg2.toCleanerName);
    if (leg2Cmp !== 0) return leg2Cmp;
    return a.leg1.toCleanerName.localeCompare(b.leg1.toCleanerName);
  });
}

function cloneAppState(state: AppState): AppState {
  return {
    cleaners: state.cleaners.map((c) => ({
      ...c,
      pastVisitsByHome: { ...c.pastVisitsByHome },
    })),
    shifts: state.shifts.map((s) => ({ ...s })),
    logs: [...state.logs],
  };
}

function countReassignmentSms(shift: Shift, newCleanerId: string): number {
  return shift.expectedCleanerId === newCleanerId ? 1 : 2;
}

export function buildAutoAssignPlan(
  state: AppState,
  optionsOrWeights?: SubstituteEngineOptions | ScoringWeights,
): AutoAssignPlan {
  const simState = cloneAppState(state);

  const uncoveredOrdered = simState.shifts
    .filter((s) => s.status === 'NEEDS_COVER')
    .map((shift) => ({
      shift,
      directCount: evaluateSubstitutes(
        shift,
        simState.cleaners,
        simState.shifts,
        optionsOrWeights,
      ).filter((e) => e.eligible).length,
    }))
    .sort((a, b) => {
      if (a.directCount !== b.directCount) {
        return a.directCount - b.directCount;
      }
      if (a.shift.startMinutes !== b.shift.startMinutes) {
        return a.shift.startMinutes - b.shift.startMinutes;
      }
      return a.shift.id.localeCompare(b.shift.id);
    });

  const steps: AutoAssignPlanStep[] = [];
  const timeShiftCovers: TimeShiftOption[] = [];
  const unresolvedShifts: UnresolvedShiftPlanItem[] = [];

  let directMovesCount = 0;
  let twoStepSwapsCount = 0;
  let timeShiftCoversCount = 0;
  let totalKeyDetourMinutes = 0;
  let keyPickupCount = 0;
  let queuedSmsCount = 0;

  for (const { shift: initialShift } of uncoveredOrdered) {
    const shift = simState.shifts.find((s) => s.id === initialShift.id);
    if (!shift || shift.status !== 'NEEDS_COVER') {
      continue;
    }

    const evals = evaluateSubstitutes(
      shift,
      simState.cleaners,
      simState.shifts,
      optionsOrWeights,
    );
    const bestDirect = evals.find((e) => e.eligible);

    if (bestDirect) {
      const smsCount = countReassignmentSms(shift, bestDirect.cleanerId);
      const fromCleanerName = shift.expectedCleanerId
        ? (simState.cleaners.find((c) => c.id === shift.expectedCleanerId)
            ?.name ?? null)
        : null;

      steps.push({
        kind: 'DIRECT',
        shiftId: shift.id,
        customerName: shift.customerName,
        district: shift.district,
        startMinutes: shift.startMinutes,
        endMinutes: shift.endMinutes,
        fromCleanerId: shift.expectedCleanerId,
        fromCleanerName,
        cleanerId: bestDirect.cleanerId,
        cleanerName: bestDirect.cleanerName,
        score: bestDirect.score,
        scoreBreakdown: bestDirect.scoreBreakdown,
        requiresKeyPickup: bestDirect.requiresKeyPickup,
        keyDetourMinutes: bestDirect.keyDetourMinutes,
        queuedSmsCount: smsCount,
      });

      simState.shifts = simState.shifts.map((s) =>
        s.id === shift.id
          ? {
              ...s,
              assignedCleanerId: bestDirect.cleanerId,
              expectedCleanerId: bestDirect.cleanerId,
              status: 'SCHEDULED' as const,
            }
          : s,
      );

      directMovesCount += 1;
      totalKeyDetourMinutes += bestDirect.keyDetourMinutes;
      if (bestDirect.requiresKeyPickup) keyPickupCount += 1;
      queuedSmsCount += smsCount;
      continue;
    }

    const swaps = findTwoStepSwaps(shift.id, simState, optionsOrWeights);
    if (swaps.length > 0) {
      const bestSwap = swaps[0];
      const shiftSb = simState.shifts.find(
        (s) => s.id === bestSwap.leg1.shiftId,
      );
      const leg1Sms = shiftSb
        ? countReassignmentSms(shiftSb, bestSwap.leg1.toCleanerId)
        : 2;
      const leg2Sms = countReassignmentSms(shift, bestSwap.leg2.toCleanerId);
      const stepSms = leg1Sms + leg2Sms;

      steps.push({
        kind: 'TWO_STEP_SWAP',
        shiftId: shift.id,
        swapOption: bestSwap,
        queuedSmsCount: stepSms,
      });

      simState.shifts = simState.shifts.map((s) => {
        if (s.id === bestSwap.leg1.shiftId) {
          return {
            ...s,
            assignedCleanerId: bestSwap.leg1.toCleanerId,
            expectedCleanerId: bestSwap.leg1.toCleanerId,
            status: 'SCHEDULED' as const,
          };
        }
        if (s.id === shift.id) {
          return {
            ...s,
            assignedCleanerId: bestSwap.leg2.toCleanerId,
            expectedCleanerId: bestSwap.leg2.toCleanerId,
            status: 'SCHEDULED' as const,
          };
        }
        return s;
      });

      twoStepSwapsCount += 1;
      totalKeyDetourMinutes += bestSwap.totalKeyDetourMinutes;
      if (bestSwap.leg1.requiresKeyPickup) keyPickupCount += 1;
      if (bestSwap.leg2.requiresKeyPickup) keyPickupCount += 1;
      queuedSmsCount += stepSms;
      continue;
    }

    const timeShiftOption = findNextAvailableWindow(
      shift.id,
      simState,
      optionsOrWeights,
    );
    if (timeShiftOption) {
      timeShiftCovers.push(timeShiftOption);

      simState.shifts = simState.shifts.map((s) =>
        s.id === shift.id
          ? {
              ...s,
              startMinutes: timeShiftOption.newStartTime,
              endMinutes: timeShiftOption.newEndTime,
              assignedCleanerId: timeShiftOption.candidate.cleanerId,
              expectedCleanerId: timeShiftOption.candidate.cleanerId,
              status: 'SCHEDULED' as const,
            }
          : s,
      );

      timeShiftCoversCount += 1;
      totalKeyDetourMinutes += timeShiftOption.candidate.keyDetourMinutes;
      if (timeShiftOption.candidate.requiresKeyPickup) keyPickupCount += 1;
      queuedSmsCount += 2;
      continue;
    }

    const blockCodesSet = new Set<DisqualificationReasonCode>();
    for (const candidate of evals) {
      for (const block of candidate.disqualificationBlocks) {
        blockCodesSet.add(block.code);
      }
    }

    unresolvedShifts.push({
      shiftId: shift.id,
      customerName: shift.customerName,
      district: shift.district,
      startMinutes: shift.startMinutes,
      endMinutes: shift.endMinutes,
      blockCodes: [...blockCodesSet],
      candidateBlocks: evals.map((e) => ({
        cleanerId: e.cleanerId,
        cleanerName: e.cleanerName,
        blocks: e.disqualificationBlocks,
      })),
    });
  }

  return {
    steps,
    timeShiftCovers,
    unresolvedShifts,
    summary: {
      totalUncovered: uncoveredOrdered.length,
      directMovesCount,
      twoStepSwapsCount,
      timeShiftCoversCount,
      totalCoveredCount:
        directMovesCount + twoStepSwapsCount + timeShiftCoversCount,
      unresolvedCount: unresolvedShifts.length,
      totalKeyDetourMinutes,
      keyPickupCount,
      queuedSmsCount,
    },
  };
}

export function findNextAvailableWindow(
  shiftId: string,
  state: AppState,
  optionsOrWeights?: SubstituteEngineOptions | ScoringWeights,
): TimeShiftOption | null {
  const targetShift = state.shifts.find((s) => s.id === shiftId);
  if (!targetShift || targetShift.status !== 'NEEDS_COVER') {
    return null;
  }

  const duration = targetShift.endMinutes - targetShift.startMinutes;
  if (duration <= 0) {
    return null;
  }

  for (
    let candidateStart = targetShift.startMinutes + TIME_SHIFT_STEP_MINUTES;
    candidateStart + duration <= SAME_DAY_CUTOFF_MINUTES;
    candidateStart += TIME_SHIFT_STEP_MINUTES
  ) {
    const candidateEnd = candidateStart + duration;
    const shiftedTarget: Shift = {
      ...targetShift,
      startMinutes: candidateStart,
      endMinutes: candidateEnd,
    };

    const bestCandidate = evaluateSubstitutes(
      shiftedTarget,
      state.cleaners,
      state.shifts,
      optionsOrWeights,
    ).find(
      (candidate) =>
        candidate.eligible &&
        !exceedsDailyWorkLimit(
          candidate.cleanerId,
          shiftedTarget,
          state.shifts,
        ),
    );

    if (bestCandidate) {
      return {
        shiftId: targetShift.id,
        originalStartMinutes: targetShift.startMinutes,
        originalEndMinutes: targetShift.endMinutes,
        newStartTime: candidateStart,
        newEndTime: candidateEnd,
        delayMinutes: candidateStart - targetShift.startMinutes,
        candidate: bestCandidate,
      };
    }
  }

  return null;
}