import { describe, it, expect } from 'vitest';
import {
  SCORING_PRESETS,
  buildAutoAssignPlan,
  evaluateSubstitutes,
  findNextAvailableWindow,
  findTwoStepSwaps,
  normalizeWeights,
  rebalanceWeights,
} from './substituteEngine';
import {
  applyAutoAssignPlan,
  assignSubstitute,
  toggleCleanerSick,
  unassignShift,
} from './reassignmentActions';
import { createInitialSeedState } from '../../shared/seedData';
import { OFFICE_KEY_DETOUR_MINUTES } from '../../shared/travelMatrix';
import type { AppState, Cleaner, Shift } from '../../shared/types';

const targetShift: Shift = {
  id: 'shift-target',
  homeId: 'home-kallio-1',
  customerName: 'Virtanen Family',
  address: 'Hämeentie 15',
  district: 'Kallio',
  startMinutes: 600, // 10:00
  endMinutes: 720, // 12:00
  status: 'NEEDS_COVER',
  assignedCleanerId: null,
  expectedCleanerId: 'c-sick',
  hasPets: true,
  requiresCar: false,
  keyLocation: 'CUSTOMER_HOME',
  keyInfo: 'Door code 1234',
};

describe('evaluateSubstitutes', () => {
  it('disqualifies cleaners with pet allergy when home has pets', () => {
    const allergicCleaner: Cleaner = {
      id: 'c-allergic',
      name: 'Mikko',
      status: 'AVAILABLE',
      hasPetAllergy: true,
      hasCar: true,
      pastVisitsByHome: {},
    };

    const [result] = evaluateSubstitutes(
      targetShift,
      [allergicCleaner],
      [targetShift],
    );
    expect(result.eligible).toBe(false);
    expect(result.disqualificationReasons[0]).toContain('Pet allergy');
  });

  it('disqualifies cleaners without a car when shift requires a car', () => {
    const transitCleaner: Cleaner = {
      id: 'c-transit',
      name: 'Laura',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: {},
    };

    const carShift: Shift = { ...targetShift, hasPets: false, requiresCar: true };
    const [result] = evaluateSubstitutes(carShift, [transitCleaner], [carShift]);

    expect(result.eligible).toBe(false);
    expect(result.disqualificationReasons[0]).toContain('Requires car');
  });

  it('disqualifies cleaners when travel time from previous shift exceeds gap', () => {
    const cleaner: Cleaner = {
      id: 'c-far',
      name: 'Laura',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: {},
    };

    const prevShift: Shift = {
      ...targetShift,
      id: 'shift-prev',
      district: 'Leppävaara',
      startMinutes: 480,
      endMinutes: 580,
      status: 'SCHEDULED',
      assignedCleanerId: 'c-far',
      hasPets: false,
    };

    const [result] = evaluateSubstitutes(
      targetShift,
      [cleaner],
      [targetShift, prevShift],
    );
    expect(result.eligible).toBe(false);
    expect(result.disqualificationReasons[0]).toContain(
      'Travel conflict from Leppävaara',
    );
  });

  it('disqualifies cleaners when travel time to following shift exceeds gap', () => {
    const cleaner: Cleaner = {
      id: 'c-next-conflict',
      name: 'Laura',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: {},
    };

    // Target ends at 12:00 (720) in Kallio; Tapiola needs 30 min, next starts at 12:20 (740)
    const nextShift: Shift = {
      ...targetShift,
      id: 'shift-next',
      district: 'Tapiola',
      startMinutes: 740,
      endMinutes: 840,
      status: 'SCHEDULED',
      assignedCleanerId: 'c-next-conflict',
      hasPets: false,
    };

    const [result] = evaluateSubstitutes(
      targetShift,
      [cleaner],
      [targetShift, nextShift],
    );
    expect(result.eligible).toBe(false);
    expect(result.disqualificationReasons[0]).toContain(
      'Travel conflict to Tapiola',
    );
  });

  it('allows a cleaner when transit gap equals exact travel duration (boundary)', () => {
    const cleaner: Cleaner = {
      id: 'c-exact',
      name: 'Laura',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: {},
    };

    // Töölö -> Kallio takes exactly 10 min; prev ends at 590 (09:50), target starts at 600 (10:00)
    const prevShift: Shift = {
      ...targetShift,
      id: 'shift-exact-prev',
      district: 'Töölö',
      startMinutes: 480,
      endMinutes: 590,
      status: 'SCHEDULED',
      assignedCleanerId: 'c-exact',
      hasPets: false,
    };

    const nonPetTarget: Shift = { ...targetShift, hasPets: false };
    const [result] = evaluateSubstitutes(
      nonPetTarget,
      [cleaner],
      [nonPetTarget, prevShift],
    );
    expect(result.eligible).toBe(true);
  });

  it('ranks a familiar cleaner slightly farther away higher than a closer stranger', () => {
    const familiarCleaner: Cleaner = {
      id: 'c-familiar',
      name: 'Anna',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: { 'home-kallio-1': 2 },
    };

    const closerStranger: Cleaner = {
      id: 'c-stranger',
      name: 'Pekka',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: {},
    };

    const annaPrev: Shift = {
      ...targetShift,
      id: 's-anna',
      district: 'Töölö',
      startMinutes: 480,
      endMinutes: 570,
      status: 'SCHEDULED',
      assignedCleanerId: 'c-familiar',
      hasPets: false,
    };

    const pekkaPrev: Shift = {
      ...targetShift,
      id: 's-pekka',
      district: 'Kallio',
      startMinutes: 480,
      endMinutes: 570,
      status: 'SCHEDULED',
      assignedCleanerId: 'c-stranger',
      hasPets: false,
    };

    const results = evaluateSubstitutes(
      targetShift,
      [closerStranger, familiarCleaner],
      [targetShift, annaPrev, pekkaPrev],
    );

    expect(results[0].cleanerId).toBe('c-familiar');
    expect(results[0].score).toBeGreaterThan(results[1].score);
  });

  it('applies a workload penalty when taking the shift exceeds 7.5 hours', () => {
    const busyCleaner: Cleaner = {
      id: 'c-busy',
      name: 'Pekka',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: true,
      pastVisitsByHome: {},
    };

    const longShift: Shift = {
      ...targetShift,
      id: 's-long',
      district: 'Kallio',
      startMinutes: 180, // 03:00
      endMinutes: 540, // 09:00 (6 hours already worked)
      status: 'SCHEDULED',
      assignedCleanerId: 'c-busy',
      hasPets: false,
    };

    const nonPetTarget: Shift = { ...targetShift, hasPets: false };
    const [result] = evaluateSubstitutes(
      nonPetTarget,
      [busyCleaner],
      [nonPetTarget, longShift],
    );

    expect(result.eligible).toBe(true);
    expect(
      result.reasons.some((r) => r.points === -10 && r.label.includes('7.5h')),
    ).toBe(true);
  });

  it('adds 0 detour minutes for CUSTOMER_HOME key custody', () => {
    const cleaner: Cleaner = {
      id: 'c-home-key',
      name: 'Laura',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: {},
    };

    // Töölö -> Kallio takes 10 min; gap is 10 min (exact fit with 0 key detour)
    const prevShift: Shift = {
      ...targetShift,
      id: 's-prev-home-key',
      district: 'Töölö',
      startMinutes: 480,
      endMinutes: 590,
      status: 'SCHEDULED',
      assignedCleanerId: 'c-home-key',
      hasPets: false,
    };

    const homeKeyTarget: Shift = {
      ...targetShift,
      hasPets: false,
      keyLocation: 'CUSTOMER_HOME',
    };

    const [result] = evaluateSubstitutes(
      homeKeyTarget,
      [cleaner],
      [homeKeyTarget, prevShift],
    );

    expect(result.eligible).toBe(true);
    expect(result.requiresKeyPickup).toBe(false);
    expect(result.keyDetourMinutes).toBe(0);
  });

  it('applies office key-safe detour penalty for OFFICE custody and blocks when detour exceeds travel buffer', () => {
    const cleaner: Cleaner = {
      id: 'c-detour',
      name: 'Pekka',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: true,
      pastVisitsByHome: {},
    };

    // Töölö -> Kallio base travel is 10 min; gap is 20 min.
    // Direct travel fits (20 >= 10), but with 15 min office key detour (25 > 20) it is blocked.
    const prevTightShift: Shift = {
      ...targetShift,
      id: 's-prev-tight',
      district: 'Töölö',
      startMinutes: 480,
      endMinutes: 580,
      status: 'SCHEDULED',
      assignedCleanerId: 'c-detour',
      hasPets: false,
    };

    const officeKeyTarget: Shift = {
      ...targetShift,
      hasPets: false,
      keyLocation: 'OFFICE',
      keyInfo: 'Key pickup from Pitäjänmäki office',
    };

    const [blockedResult] = evaluateSubstitutes(
      officeKeyTarget,
      [cleaner],
      [officeKeyTarget, prevTightShift],
    );

    expect(blockedResult.eligible).toBe(false);
    expect(blockedResult.requiresKeyPickup).toBe(true);
    expect(blockedResult.keyDetourMinutes).toBe(OFFICE_KEY_DETOUR_MINUTES);
    expect(blockedResult.disqualificationBlocks).toEqual([
      {
        code: 'KEY_DETOUR_TRAVEL_CONFLICT',
        fromDistrict: 'Töölö',
        toDistrict: 'Kallio',
        travelMinutes: 10,
        keyDetourMinutes: OFFICE_KEY_DETOUR_MINUTES,
        requiredMinutes: 10 + OFFICE_KEY_DETOUR_MINUTES,
        availableGapMinutes: 20,
        message: expect.stringContaining('Office key-safe detour conflict'),
      },
    ]);

    // When gap equals base travel + detour (25 min), cleaner becomes eligible
    const prevSufficientShift: Shift = {
      ...prevTightShift,
      endMinutes: 575,
    };

    const [eligibleResult] = evaluateSubstitutes(
      officeKeyTarget,
      [cleaner],
      [officeKeyTarget, prevSufficientShift],
    );

    expect(eligibleResult.eligible).toBe(true);
    expect(eligibleResult.requiresKeyPickup).toBe(true);
    expect(eligibleResult.keyDetourMinutes).toBe(OFFICE_KEY_DETOUR_MINUTES);
  });

  it('applies office detour when keyLocation is CLEANER and original cleaner is SICK, but 0 detour when AVAILABLE', () => {
    const sickHolder: Cleaner = {
      id: 'c-sick',
      name: 'Maria',
      status: 'SICK',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: {},
    };

    const substitute: Cleaner = {
      id: 'c-sub',
      name: 'Anna',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: {},
    };

    // Töölö -> Kallio base travel is 10 min; gap is 15 min (fits without detour, fails with 15 min detour)
    const prevShift: Shift = {
      ...targetShift,
      id: 's-prev-sub',
      district: 'Töölö',
      startMinutes: 480,
      endMinutes: 585,
      status: 'SCHEDULED',
      assignedCleanerId: 'c-sub',
      hasPets: false,
    };

    const cleanerKeyTarget: Shift = {
      ...targetShift,
      hasPets: false,
      expectedCleanerId: 'c-sick',
      keyLocation: 'CLEANER',
      keyInfo: 'Spare key with Maria',
    };

    const whenSickResults = evaluateSubstitutes(
      cleanerKeyTarget,
      [sickHolder, substitute],
      [cleanerKeyTarget, prevShift],
    );
    const subWhenSick = whenSickResults.find((r) => r.cleanerId === 'c-sub');

    expect(subWhenSick?.eligible).toBe(false);
    expect(subWhenSick?.requiresKeyPickup).toBe(true);
    expect(subWhenSick?.keyDetourMinutes).toBe(OFFICE_KEY_DETOUR_MINUTES);
    expect(subWhenSick?.disqualificationBlocks[0]?.code).toBe(
      'KEY_DETOUR_TRAVEL_CONFLICT',
    );

    const availableHolder: Cleaner = { ...sickHolder, status: 'AVAILABLE' };
    const whenAvailableResults = evaluateSubstitutes(
      cleanerKeyTarget,
      [availableHolder, substitute],
      [cleanerKeyTarget, prevShift],
    );
    const subWhenAvailable = whenAvailableResults.find(
      (r) => r.cleanerId === 'c-sub',
    );

    expect(subWhenAvailable?.eligible).toBe(true);
    expect(subWhenAvailable?.requiresKeyPickup).toBe(false);
    expect(subWhenAvailable?.keyDetourMinutes).toBe(0);
  });

  it('seedData showcases both a key-safe detour and a 2-step swap when Maria K. calls in sick', () => {
    const initial = createInitialSeedState();
    const afterSick = toggleCleanerSick(initial, 'c-maria');

    const s1 = afterSick.shifts.find((s) => s.id === 's-1');
    const s2 = afterSick.shifts.find((s) => s.id === 's-2');
    expect(s1?.status).toBe('NEEDS_COVER');
    expect(s2?.status).toBe('NEEDS_COVER');

    // s-2 (Korhonen Residence) is solvable directly and triggers the office key-safe detour
    const s2Evals = evaluateSubstitutes(s2!, afterSick.cleaners, afterSick.shifts);
    const s2Eligible = s2Evals.filter((e) => e.eligible);
    expect(s2Eligible.length).toBeGreaterThanOrEqual(1);
    expect(s2Eligible.every((e) => e.requiresKeyPickup)).toBe(true);
    expect(
      s2Eligible.every((e) => e.keyDetourMinutes === OFFICE_KEY_DETOUR_MINUTES),
    ).toBe(true);

    const pekkaOnS2 = s2Evals.find((e) => e.cleanerId === 'c-pekka');
    expect(pekkaOnS2?.eligible).toBe(false);
    expect(pekkaOnS2?.disqualificationBlocks[0]?.code).toBe(
      'KEY_DETOUR_TRAVEL_CONFLICT',
    );

    // s-1 (Virtanen Family) has ZERO direct eligible substitutes
    const s1DirectEvals = evaluateSubstitutes(
      s1!,
      afterSick.cleaners,
      afterSick.shifts,
    );
    expect(s1DirectEvals.filter((e) => e.eligible)).toHaveLength(0);

    // 1-hop 2-step swap: move Anna's s-8 to Mikko, then assign s-1 to Anna
    const step1Unassign = unassignShift(afterSick, 's-8');
    const s8 = step1Unassign.shifts.find((s) => s.id === 's-8');
    const s8Evals = evaluateSubstitutes(
      s8!,
      step1Unassign.cleaners,
      step1Unassign.shifts,
    );
    expect(s8Evals.some((e) => e.eligible && e.cleanerId === 'c-mikko')).toBe(
      true,
    );

    const step1AssignMikko = assignSubstitute(step1Unassign, 's-8', 'c-mikko');
    const s1AfterSwapEvals = evaluateSubstitutes(
      s1!,
      step1AssignMikko.cleaners,
      step1AssignMikko.shifts,
    );
    expect(
      s1AfterSwapEvals.some((e) => e.eligible && e.cleanerId === 'c-anna'),
    ).toBe(true);
  });
});

describe('normalizeWeights & dispatch strategy presets', () => {
  it('normalizes arbitrary, fractional, and edge-case weights to sum to exactly 100', () => {
    const sum = (w: ReturnType<typeof normalizeWeights>) =>
      w.proximity + w.continuity + w.keyReadiness + w.workloadBalance;

    const scaled = normalizeWeights({
      proximity: 1,
      continuity: 1,
      keyReadiness: 1,
      workloadBalance: 0,
    });
    expect(scaled).toEqual({
      proximity: 34,
      continuity: 33,
      keyReadiness: 33,
      workloadBalance: 0,
    });
    expect(sum(scaled)).toBe(100);

    const withNegatives = normalizeWeights({
      proximity: -20,
      continuity: 30,
      keyReadiness: 10,
      workloadBalance: Number.NaN,
    });
    expect(withNegatives).toEqual({
      proximity: 0,
      continuity: 75,
      keyReadiness: 25,
      workloadBalance: 0,
    });
    expect(sum(withNegatives)).toBe(100);

    const allZero = normalizeWeights({
      proximity: 0,
      continuity: 0,
      keyReadiness: 0,
      workloadBalance: 0,
    });
    expect(allZero).toEqual({
      proximity: 25,
      continuity: 25,
      keyReadiness: 25,
      workloadBalance: 25,
    });
    expect(sum(allZero)).toBe(100);

    for (const preset of Object.values(SCORING_PRESETS)) {
      expect(sum(preset)).toBe(100);
    }
  });

  it('exposes structured scoreBreakdown and 0-100 score using normalized weights', () => {
    const cleaner: Cleaner = {
      id: 'c-breakdown',
      name: 'Anna',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: { 'home-kallio-1': 2 },
    };

    const nonPetTarget: Shift = { ...targetShift, hasPets: false };
    const [evaluation] = evaluateSubstitutes(
      nonPetTarget,
      [cleaner],
      [nonPetTarget],
      {
        proximity: 2,
        continuity: 2,
        keyReadiness: 1,
        workloadBalance: 0,
      },
    );

    expect(evaluation.eligible).toBe(true);
    expect(evaluation.score).toBeGreaterThanOrEqual(0);
    expect(evaluation.score).toBeLessThanOrEqual(100);
    expect(evaluation.scoreBreakdown).toEqual({
      proximity: { factor: 1, weight: 40, points: 40 },
      continuity: { factor: 1, weight: 40, points: 40 },
      keyReadiness: { factor: 1, weight: 20, points: 20 },
      workloadBalance: { factor: 0.73, weight: 0, points: 0 },
    });
    expect(evaluation.score).toBe(100);
  });

  it('changes candidate ranking on the same shift when switching between FASTEST_ARRIVAL and CUSTOMER_CONTINUITY', () => {
    const fastNearbyStranger: Cleaner = {
      id: 'c-fast-stranger',
      name: 'Pekka',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: true,
      pastVisitsByHome: {},
    };

    const familiarLightCleaner: Cleaner = {
      id: 'c-familiar-light',
      name: 'Anna',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: { 'home-kallio-1': 3 },
    };

    // Pekka is right in Kallio (5 min travel) but already worked 4h today
    const pekkaPrev: Shift = {
      ...targetShift,
      id: 's-pekka-heavy',
      district: 'Kallio',
      startMinutes: 300, // 05:00
      endMinutes: 540, // 09:00 (4h)
      status: 'SCHEDULED',
      assignedCleanerId: 'c-fast-stranger',
      hasPets: false,
    };

    // Anna is farther away in Tapiola (30 min travel) with only 1h worked today
    const annaPrev: Shift = {
      ...targetShift,
      id: 's-anna-light',
      district: 'Tapiola',
      startMinutes: 480, // 08:00
      endMinutes: 540, // 09:00 (1h)
      status: 'SCHEDULED',
      assignedCleanerId: 'c-familiar-light',
      hasPets: false,
    };

    const nonPetTarget: Shift = { ...targetShift, hasPets: false };
    const cleaners = [fastNearbyStranger, familiarLightCleaner];
    const shifts = [nonPetTarget, pekkaPrev, annaPrev];

    const fastestRanking = evaluateSubstitutes(
      nonPetTarget,
      cleaners,
      shifts,
      SCORING_PRESETS.FASTEST_ARRIVAL,
    );
    expect(fastestRanking[0].cleanerId).toBe('c-fast-stranger');
    expect(fastestRanking[0].score).toBeGreaterThan(fastestRanking[1].score);

    const continuityRanking = evaluateSubstitutes(
      nonPetTarget,
      cleaners,
      shifts,
      SCORING_PRESETS.CUSTOMER_CONTINUITY,
    );
    expect(continuityRanking[0].cleanerId).toBe('c-familiar-light');
    expect(continuityRanking[0].score).toBeGreaterThan(
      continuityRanking[1].score,
    );
  });
});

describe('findTwoStepSwaps', () => {
  it('discovers the ranked 1-hop 2-step swap for Virtanen Family when Maria K. calls in sick', () => {
    const initial = createInitialSeedState();
    const afterSick = toggleCleanerSick(initial, 'c-maria');

    const swaps = findTwoStepSwaps('s-1', afterSick);

    expect(swaps).toHaveLength(1);
    const [swap] = swaps;
    expect(swap.targetShiftId).toBe('s-1');
    expect(swap.displacedShiftId).toBe('s-8');
    expect(swap.leg1.shiftId).toBe('s-8');
    expect(swap.leg1.fromCleanerId).toBe('c-anna');
    expect(swap.leg1.toCleanerId).toBe('c-mikko');
    expect(swap.leg1.keyDetourMinutes).toBe(0);
    expect(swap.leg2.shiftId).toBe('s-1');
    expect(swap.leg2.toCleanerId).toBe('c-anna');
    expect(swap.leg2.keyDetourMinutes).toBe(0);
    expect(swap.totalKeyDetourMinutes).toBe(0);
    expect(swap.requiresKeyPickup).toBe(false);
    expect(swap.combinedScore).toBeGreaterThan(0);
    expect(swap.combinedScore).toBeLessThanOrEqual(100);
  });

  it('rejects swaps when Leg 2 violates a hard constraint (allergy, car, key detour, or daily hours)', () => {
    const cleanerA: Cleaner = {
      id: 'c-a',
      name: 'Cleaner A',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: {},
    };
    const cleanerB: Cleaner = {
      id: 'c-b',
      name: 'Cleaner B',
      status: 'AVAILABLE',
      hasPetAllergy: true,
      hasCar: false,
      pastVisitsByHome: {},
    };

    const uncoveredSa: Shift = {
      ...targetShift,
      id: 's-a',
      hasPets: true,
      requiresCar: false,
      keyLocation: 'CUSTOMER_HOME',
    };
    const displacedSb: Shift = {
      ...targetShift,
      id: 's-b',
      assignedCleanerId: 'c-b',
      expectedCleanerId: 'c-b',
      status: 'SCHEDULED',
      hasPets: false,
    };

    // Leg 2 blocked by pet allergy on Cleaner B
    const allergyState: AppState = {
      cleaners: [cleanerA, cleanerB],
      shifts: [uncoveredSa, displacedSb],
      logs: [],
    };
    expect(findTwoStepSwaps('s-a', allergyState)).toEqual([]);

    // Leg 2 blocked by car requirement on Cleaner B
    const carState: AppState = {
      cleaners: [cleanerA, { ...cleanerB, hasPetAllergy: false }],
      shifts: [{ ...uncoveredSa, hasPets: false, requiresCar: true }, displacedSb],
      logs: [],
    };
    expect(findTwoStepSwaps('s-a', carState)).toEqual([]);

    // Leg 2 blocked by office key detour exceeding travel gap for Cleaner B
    const bPriorShift: Shift = {
      ...targetShift,
      id: 's-b-prior',
      district: 'Töölö',
      startMinutes: 480,
      endMinutes: 580, // 20 min gap to Kallio (10 min base travel + 15 min detour = 25 min needed)
      status: 'SCHEDULED',
      assignedCleanerId: 'c-b',
      expectedCleanerId: 'c-b',
      hasPets: false,
    };
    const keyDetourState: AppState = {
      cleaners: [cleanerA, { ...cleanerB, hasPetAllergy: false }],
      shifts: [
        { ...uncoveredSa, hasPets: false, keyLocation: 'OFFICE' },
        displacedSb,
        bPriorShift,
      ],
      logs: [],
    };
    expect(findTwoStepSwaps('s-a', keyDetourState)).toEqual([]);

    // Leg 2 blocked by exceeding 7.5h daily work hours on Cleaner B
    const bLongShift: Shift = {
      ...targetShift,
      id: 's-b-long',
      district: 'Kallio',
      startMinutes: 120,
      endMinutes: 510, // 6.5h; adding 2h S_a exceeds 7.5h cap
      status: 'SCHEDULED',
      assignedCleanerId: 'c-b',
      expectedCleanerId: 'c-b',
      hasPets: false,
    };
    const dailyCapState: AppState = {
      cleaners: [cleanerA, { ...cleanerB, hasPetAllergy: false }],
      shifts: [{ ...uncoveredSa, hasPets: false }, displacedSb, bLongShift],
      logs: [],
    };
    expect(findTwoStepSwaps('s-a', dailyCapState)).toEqual([]);
  });

  it('rejects swaps when Leg 1 violates a hard constraint (allergy, travel/key detour, or daily hours)', () => {
    const cleanerA: Cleaner = {
      id: 'c-a',
      name: 'Cleaner A',
      status: 'AVAILABLE',
      hasPetAllergy: true,
      hasCar: false,
      pastVisitsByHome: {},
    };
    const cleanerB: Cleaner = {
      id: 'c-b',
      name: 'Cleaner B',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: {},
    };

    const uncoveredSa: Shift = {
      ...targetShift,
      id: 's-a',
      hasPets: false,
      keyLocation: 'CUSTOMER_HOME',
    };
    const displacedSbWithPets: Shift = {
      ...targetShift,
      id: 's-b',
      assignedCleanerId: 'c-b',
      expectedCleanerId: 'c-b',
      status: 'SCHEDULED',
      hasPets: true,
    };

    // Leg 1 blocked by Cleaner A pet allergy on S_b
    const leg1AllergyState: AppState = {
      cleaners: [cleanerA, cleanerB],
      shifts: [uncoveredSa, displacedSbWithPets],
      logs: [],
    };
    expect(findTwoStepSwaps('s-a', leg1AllergyState)).toEqual([]);

    // Leg 1 blocked by office key detour on S_b exceeding Cleaner A's travel gap
    const aPriorShift: Shift = {
      ...targetShift,
      id: 's-a-prior',
      district: 'Töölö',
      startMinutes: 480,
      endMinutes: 580, // 20 min gap (< 10 base + 15 detour)
      status: 'COMPLETED',
      assignedCleanerId: 'c-a',
      expectedCleanerId: 'c-a',
      hasPets: false,
    };
    const leg1KeyDetourState: AppState = {
      cleaners: [{ ...cleanerA, hasPetAllergy: false }, cleanerB],
      shifts: [
        uncoveredSa,
        { ...displacedSbWithPets, hasPets: false, keyLocation: 'OFFICE' },
        aPriorShift,
      ],
      logs: [],
    };
    expect(findTwoStepSwaps('s-a', leg1KeyDetourState)).toEqual([]);

    // Leg 1 blocked by Cleaner A exceeding 7.5h daily work hours when taking S_b
    const aLongShift: Shift = {
      ...targetShift,
      id: 's-a-long',
      district: 'Kallio',
      startMinutes: 120,
      endMinutes: 510, // 6.5h; adding 2h S_b exceeds 7.5h cap
      status: 'COMPLETED',
      assignedCleanerId: 'c-a',
      expectedCleanerId: 'c-a',
      hasPets: false,
    };
    const leg1HoursState: AppState = {
      cleaners: [{ ...cleanerA, hasPetAllergy: false }, cleanerB],
      shifts: [
        uncoveredSa,
        { ...displacedSbWithPets, hasPets: false },
        aLongShift,
      ],
      logs: [],
    };
    expect(findTwoStepSwaps('s-a', leg1HoursState)).toEqual([]);
  });
});

describe('buildAutoAssignPlan', () => {
  it('solves a multi-shift cascade (2-step swap + direct cover with key detour) without mutating live state', () => {
    const initial = createInitialSeedState();
    const afterSick = toggleCleanerSick(initial, 'c-maria');
    const snapshotBefore = JSON.stringify(afterSick);

    const plan = buildAutoAssignPlan(afterSick);

    // Live state must remain completely unmutated during dry-run planning
    expect(JSON.stringify(afterSick)).toBe(snapshotBefore);

    // Most-constrained-first orders s-1 (0 direct candidates) before s-2 (2 direct candidates)
    expect(plan.steps).toHaveLength(2);
    expect(plan.steps[0].kind).toBe('TWO_STEP_SWAP');
    expect(plan.steps[0].shiftId).toBe('s-1');

    expect(plan.steps[1].kind).toBe('DIRECT');
    expect(plan.steps[1].shiftId).toBe('s-2');
    if (plan.steps[1].kind === 'DIRECT') {
      expect(plan.steps[1].requiresKeyPickup).toBe(true);
      expect(plan.steps[1].keyDetourMinutes).toBe(OFFICE_KEY_DETOUR_MINUTES);
    }

    expect(plan.timeShiftCovers).toHaveLength(0);
    expect(plan.unresolvedShifts).toHaveLength(0);
    expect(plan.summary).toEqual({
      totalUncovered: 2,
      directMovesCount: 1,
      twoStepSwapsCount: 1,
      timeShiftCoversCount: 0,
      totalCoveredCount: 2,
      unresolvedCount: 0,
      totalKeyDetourMinutes: OFFICE_KEY_DETOUR_MINUTES,
      keyPickupCount: 1,
      queuedSmsCount: 6,
    });

    const committed = applyAutoAssignPlan(plan, afterSick);
    expect(committed.shifts.filter((s) => s.status === 'NEEDS_COVER')).toHaveLength(0);
    expect(committed.logs.length - afterSick.logs.length).toBe(
      plan.summary.queuedSmsCount,
    );
  });

  it('updates travel times, overlaps, and Tier 3 time-shifts dynamically between consecutive picks', () => {
    const cleanerOnly: Cleaner = {
      id: 'c-only',
      name: 'Anna',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: {},
    };
    const cleanerPetAllergic: Cleaner = {
      id: 'c-allergic',
      name: 'Mikko',
      status: 'AVAILABLE',
      hasPetAllergy: true,
      hasCar: true,
      pastVisitsByHome: {},
    };

    // Shift 1 (09:00-11:00 Leppävaara, hasPets: true) -> only c-only is eligible (most constrained: 1)
    const shift1: Shift = {
      ...targetShift,
      id: 'u-1',
      customerName: 'First Home',
      district: 'Leppävaara',
      startMinutes: 540,
      endMinutes: 660,
      hasPets: true,
      keyLocation: 'CUSTOMER_HOME',
    };

    // Shift 2 (11:15-13:15 Kallio, hasPets: false) -> initially both cleaners are eligible (2),
    // but after c-only takes u-1 and u-3 shifts into 11:45-13:45 on c-only,
    // u-2 dynamically routes to c-allergic.
    const shift2: Shift = {
      ...targetShift,
      id: 'u-2',
      customerName: 'Second Home',
      district: 'Kallio',
      startMinutes: 675,
      endMinutes: 795,
      hasPets: false,
      keyLocation: 'CUSTOMER_HOME',
    };

    // Shift 3 (11:15-13:15 Kallio, hasPets: true) -> after u-1 (ends 11:00 Leppävaara, 35 min travel),
    // c-only cannot reach 11:15 and c-allergic has PET_ALLERGY, so Tier 3 shifts u-3 to 11:45-13:45.
    const shift3: Shift = {
      ...targetShift,
      id: 'u-3',
      customerName: 'Third Home',
      district: 'Kallio',
      startMinutes: 675,
      endMinutes: 795,
      hasPets: true,
      keyLocation: 'CUSTOMER_HOME',
    };

    const state: AppState = {
      cleaners: [cleanerOnly, cleanerPetAllergic],
      shifts: [shift1, shift2, shift3],
      logs: [],
    };

    const plan = buildAutoAssignPlan(state);

    const u1Step = plan.steps.find((s) => s.shiftId === 'u-1');
    const u2Step = plan.steps.find((s) => s.shiftId === 'u-2');
    expect(u1Step?.kind).toBe('DIRECT');
    if (u1Step?.kind === 'DIRECT') {
      expect(u1Step.cleanerId).toBe('c-only');
    }
    expect(u2Step?.kind).toBe('DIRECT');
    if (u2Step?.kind === 'DIRECT') {
      expect(u2Step.cleanerId).toBe('c-allergic');
    }

    expect(plan.timeShiftCovers).toHaveLength(1);
    expect(plan.timeShiftCovers[0].shiftId).toBe('u-3');
    expect(plan.timeShiftCovers[0].candidate.cleanerId).toBe('c-only');
    expect(plan.timeShiftCovers[0].newStartTime).toBe(705); // 11:45
    expect(plan.timeShiftCovers[0].newEndTime).toBe(825); // 13:45
    expect(plan.timeShiftCovers[0].delayMinutes).toBe(30);
    expect(plan.unresolvedShifts).toHaveLength(0);
    expect(plan.summary.totalCoveredCount).toBe(3);

    const committed = applyAutoAssignPlan(plan, state);
    expect(committed.shifts.filter((s) => s.status === 'NEEDS_COVER')).toHaveLength(0);
  });

  it('falls back to Tier 3 time-shift cover when direct and 2-step swaps fail, including key detour and SMS counts', () => {
    const initial = createInitialSeedState();
    const afterSick = toggleCleanerSick(initial, 'c-maria');

    // Busy Laura + extended morning shift for Anna leaves s-1 (09:30-11:30)
    // with 0 direct and 0 swap options, while s-2 can still be covered directly.
    const constrainedState: AppState = {
      ...afterSick,
      cleaners: afterSick.cleaners.map((c) =>
        c.id === 'c-laura' ? { ...c, status: 'SICK' } : c,
      ),
      shifts: afterSick.shifts.map((s) => {
        if (s.id === 's-8') return { ...s, startMinutes: 540, endMinutes: 690 };
        if (s.id === 's-1') return { ...s, keyLocation: 'OFFICE' };
        return s;
      }),
    };

    const plan = buildAutoAssignPlan(constrainedState);

    expect(plan.timeShiftCovers).toHaveLength(1);
    expect(plan.timeShiftCovers[0].shiftId).toBe('s-1');
    expect(plan.timeShiftCovers[0].candidate.cleanerId).toBe('c-pekka');
    expect(plan.timeShiftCovers[0].candidate.keyDetourMinutes).toBe(
      OFFICE_KEY_DETOUR_MINUTES,
    );
    expect(plan.steps).toHaveLength(1);
    expect(plan.steps[0].shiftId).toBe('s-2');
    expect(plan.unresolvedShifts).toHaveLength(0);
    expect(plan.summary).toEqual({
      totalUncovered: 2,
      directMovesCount: 1,
      twoStepSwapsCount: 0,
      timeShiftCoversCount: 1,
      totalCoveredCount: 2,
      unresolvedCount: 0,
      totalKeyDetourMinutes: OFFICE_KEY_DETOUR_MINUTES * 2,
      keyPickupCount: 2,
      queuedSmsCount: 4,
    });
  });

  it('respects newly claimed Tier 3 time-shift windows and daily hours for subsequent shifts in the batch', () => {
    const cleanerAnna: Cleaner = {
      id: 'c-anna',
      name: 'Anna',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: {},
    };
    const cleanerMikko: Cleaner = {
      id: 'c-mikko',
      name: 'Mikko',
      status: 'AVAILABLE',
      hasPetAllergy: true,
      hasCar: false,
      pastVisitsByHome: {},
    };

    // Anna works 08:30-11:00 (150 min) in Kamppi and 13:30-15:30 (120 min) in Kallio = 270 min (4.5h),
    // both with pets so Mikko cannot swap onto them.
    const existingMorning: Shift = {
      ...targetShift,
      id: 's-existing-morning',
      district: 'Kamppi',
      startMinutes: 510,
      endMinutes: 660,
      status: 'SCHEDULED',
      assignedCleanerId: 'c-anna',
      expectedCleanerId: 'c-anna',
      hasPets: true,
      keyLocation: 'CUSTOMER_HOME',
    };
    const existingAfternoon: Shift = {
      ...targetShift,
      id: 's-existing-afternoon',
      district: 'Kallio',
      startMinutes: 810,
      endMinutes: 930,
      status: 'SCHEDULED',
      assignedCleanerId: 'c-anna',
      expectedCleanerId: 'c-anna',
      hasPets: true,
      keyLocation: 'CUSTOMER_HOME',
    };

    // s-a (09:00-11:00 Kallio, hasPets: true, 120 min): Tier 1 & 2 fail;
    // Kamppi->Kallio is 12 min, so Tier 3 shifts s-a to 11:15-13:15 on Anna -> Anna reaches 390 min (6.5h).
    const shiftA: Shift = {
      ...targetShift,
      id: 's-a',
      customerName: 'Home A',
      district: 'Kallio',
      startMinutes: 540,
      endMinutes: 660,
      hasPets: true,
      keyLocation: 'CUSTOMER_HOME',
    };

    // s-c (14:00-15:30 Kallio, hasPets: true, 90 min): overlaps existingAfternoon (13:30-15:30).
    // Without s-a, Anna (270 + 90 = 360 <= 450) could cover s-c via Tier 3 at 15:45-17:15;
    // with s-a's Tier 3 assignment (390 min), adding 90 min hits 480 > 450 daily cap so Tier 3 returns null -> unresolved.
    const shiftC: Shift = {
      ...targetShift,
      id: 's-c',
      customerName: 'Home C',
      district: 'Kallio',
      startMinutes: 840,
      endMinutes: 930,
      hasPets: true,
      keyLocation: 'CUSTOMER_HOME',
    };

    // s-b (12:00-13:30 Kallio, hasPets: false, 90 min): initially both Anna and Mikko look free at 12:00;
    // after s-a occupies 11:15-13:15 on Anna, s-b must route to Mikko instead of overlapping Anna.
    const shiftB: Shift = {
      ...targetShift,
      id: 's-b',
      customerName: 'Home B',
      district: 'Kallio',
      startMinutes: 720,
      endMinutes: 810,
      hasPets: false,
      keyLocation: 'CUSTOMER_HOME',
    };

    const state: AppState = {
      cleaners: [cleanerAnna, cleanerMikko],
      shifts: [existingMorning, existingAfternoon, shiftA, shiftB, shiftC],
      logs: [],
    };

    const plan = buildAutoAssignPlan(state);

    expect(plan.timeShiftCovers).toHaveLength(1);
    expect(plan.timeShiftCovers[0].shiftId).toBe('s-a');
    expect(plan.timeShiftCovers[0].candidate.cleanerId).toBe('c-anna');
    expect(plan.timeShiftCovers[0].newStartTime).toBe(675); // 11:15
    expect(plan.timeShiftCovers[0].newEndTime).toBe(795); // 13:15

    expect(plan.steps).toHaveLength(1);
    expect(plan.steps[0].kind).toBe('DIRECT');
    if (plan.steps[0].kind === 'DIRECT') {
      expect(plan.steps[0].shiftId).toBe('s-b');
      expect(plan.steps[0].cleanerId).toBe('c-mikko');
    }

    expect(plan.unresolvedShifts).toHaveLength(1);
    expect(plan.unresolvedShifts[0].shiftId).toBe('s-c');
    expect(plan.unresolvedShifts[0].blockCodes).toEqual(
      expect.arrayContaining(['SHIFT_OVERLAP', 'PET_ALLERGY']),
    );
  });

  it('gracefully records genuinely unresolvable shifts with structured block codes when all 3 tiers fail', () => {
    const transitAllergic: Cleaner = {
      id: 'c-1',
      name: 'Mikko',
      status: 'AVAILABLE',
      hasPetAllergy: true,
      hasCar: false,
      pastVisitsByHome: {},
    };
    const sickCleaner: Cleaner = {
      id: 'c-2',
      name: 'Maria',
      status: 'SICK',
      hasPetAllergy: false,
      hasCar: true,
      pastVisitsByHome: {},
    };

    const impossibleShift: Shift = {
      ...targetShift,
      id: 's-impossible',
      hasPets: true,
      requiresCar: true,
      keyLocation: 'OFFICE',
    };

    const state: AppState = {
      cleaners: [transitAllergic, sickCleaner],
      shifts: [impossibleShift],
      logs: [],
    };

    const plan = buildAutoAssignPlan(state);

    expect(plan.steps).toHaveLength(0);
    expect(plan.timeShiftCovers).toHaveLength(0);
    expect(plan.unresolvedShifts).toHaveLength(1);
    expect(plan.unresolvedShifts[0].shiftId).toBe('s-impossible');
    expect(plan.unresolvedShifts[0].blockCodes).toEqual(
      expect.arrayContaining([
        'PET_ALLERGY',
        'CAR_REQUIRED',
        'CLEANER_UNAVAILABLE',
      ]),
    );
    expect(plan.summary).toEqual({
      totalUncovered: 1,
      directMovesCount: 0,
      twoStepSwapsCount: 0,
      timeShiftCoversCount: 0,
      totalCoveredCount: 0,
      unresolvedCount: 1,
      totalKeyDetourMinutes: 0,
      keyPickupCount: 0,
      queuedSmsCount: 0,
    });

    expect(applyAutoAssignPlan(plan, state)).toBe(state);
  });
});

describe('rebalanceWeights', () => {
  it('preserves the changed weight and proportionally rebalances the remaining three to total 100', () => {
    const start = SCORING_PRESETS.BALANCED; // 35, 30, 20, 15
    const next = rebalanceWeights(start, 'proximity', 60);

    expect(next.proximity).toBe(60);
    expect(
      next.proximity +
        next.continuity +
        next.keyReadiness +
        next.workloadBalance,
    ).toBe(100);
    expect(next.continuity).toBeGreaterThan(next.workloadBalance);
    expect(next.workloadBalance).toBeGreaterThan(next.keyReadiness);
  });

  it('handles extreme values 0, 100, and when all other weights start at zero', () => {
    const maxed = rebalanceWeights(SCORING_PRESETS.BALANCED, 'keyReadiness', 100);
    expect(maxed).toEqual({
      proximity: 0,
      continuity: 0,
      keyReadiness: 100,
      workloadBalance: 0,
    });

    const fromAllOtherZero = rebalanceWeights(maxed, 'keyReadiness', 40);
    expect(fromAllOtherZero).toEqual({
      proximity: 20,
      continuity: 20,
      keyReadiness: 40,
      workloadBalance: 20,
    });

    const zeroed = rebalanceWeights(
      SCORING_PRESETS.FASTEST_ARRIVAL,
      'proximity',
      0,
    );
    expect(zeroed.proximity).toBe(0);
    expect(
      zeroed.proximity +
        zeroed.continuity +
        zeroed.keyReadiness +
        zeroed.workloadBalance,
    ).toBe(100);
  });
});

describe('findNextAvailableWindow', () => {
  it('finds the earliest 15-minute delayed window preserving duration when direct and 2-step covers are unavailable', () => {
    const anna: Cleaner = {
      id: 'c-anna',
      name: 'Anna M.',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: {},
    };
    const uncovered: Shift = {
      ...targetShift,
      id: 's-open',
      district: 'Kallio',
      startMinutes: 540, // 09:00
      endMinutes: 660, // 11:00 (120 min)
      hasPets: false,
      keyLocation: 'CUSTOMER_HOME',
    };
    const blockingShift: Shift = {
      ...targetShift,
      id: 's-busy',
      district: 'Töölö',
      startMinutes: 480, // 08:00
      endMinutes: 615, // 10:15
      status: 'SCHEDULED',
      assignedCleanerId: 'c-anna',
      expectedCleanerId: 'c-anna',
      hasPets: false,
    };

    const state: AppState = {
      cleaners: [anna],
      shifts: [uncovered, blockingShift],
      logs: [],
    };

    expect(
      evaluateSubstitutes(uncovered, state.cleaners, state.shifts).some(
        (e) => e.eligible,
      ),
    ).toBe(false);
    expect(findTwoStepSwaps('s-open', state)).toHaveLength(0);

    const option = findNextAvailableWindow('s-open', state);
    expect(option).not.toBeNull();
    // Töölö -> Kallio is 10 min; 10:15 + 10 min = 10:25 -> earliest 15-min increment is 10:30 (630)
    expect(option?.newStartTime).toBe(630);
    expect(option?.newEndTime).toBe(750);
    expect(option?.delayMinutes).toBe(90);
    expect(option?.candidate.cleanerId).toBe('c-anna');
    expect(option?.candidate.keyDetourMinutes).toBe(0);
  });

  it('respects key-safe detour, pet allergy, daily work cap, and 18:00 same-day cutoff', () => {
    const allergicCleaner: Cleaner = {
      id: 'c-mikko',
      name: 'Mikko S.',
      status: 'AVAILABLE',
      hasPetAllergy: true,
      hasCar: true,
      pastVisitsByHome: {},
    };
    const anna: Cleaner = {
      id: 'c-anna',
      name: 'Anna M.',
      status: 'AVAILABLE',
      hasPetAllergy: false,
      hasCar: false,
      pastVisitsByHome: {},
    };
    const officePetShift: Shift = {
      ...targetShift,
      id: 's-pet-office',
      district: 'Kallio',
      startMinutes: 540, // 09:00
      endMinutes: 660, // 11:00
      hasPets: true,
      keyLocation: 'OFFICE', // +15 min detour
    };
    const annaMorning: Shift = {
      ...targetShift,
      id: 's-anna-am',
      district: 'Töölö',
      startMinutes: 480, // 08:00
      endMinutes: 615, // 10:15
      status: 'SCHEDULED',
      assignedCleanerId: 'c-anna',
      expectedCleanerId: 'c-anna',
      hasPets: false,
    };

    const state: AppState = {
      cleaners: [allergicCleaner, anna],
      shifts: [officePetShift, annaMorning],
      logs: [],
    };

    const option = findNextAvailableWindow('s-pet-office', state);
    expect(option).not.toBeNull();
    // Mikko is blocked at every slot by PET_ALLERGY; Anna needs 10m travel + 15m key detour = 25m after 10:15 -> 10:45 (645)
    expect(option?.candidate.cleanerId).toBe('c-anna');
    expect(option?.newStartTime).toBe(645);
    expect(option?.newEndTime).toBe(765);
    expect(option?.delayMinutes).toBe(105);
    expect(option?.candidate.requiresKeyPickup).toBe(true);
    expect(option?.candidate.keyDetourMinutes).toBe(OFFICE_KEY_DETOUR_MINUTES);

    // Pushing Anna's existing work to 6.5h (390m) blocks a 2h (120m) shift against the 7.5h (450m) cap
    const cappedState: AppState = {
      cleaners: [anna],
      shifts: [
        officePetShift,
        {
          ...annaMorning,
          startMinutes: 480,
          endMinutes: 870, // 14:30 (6.5h)
        },
      ],
      logs: [],
    };
    expect(findNextAvailableWindow('s-pet-office', cappedState)).toBeNull();

    // Even under daily hours cap, finishing past 18:00 cutoff returns null
    const lateState: AppState = {
      cleaners: [anna],
      shifts: [
        { ...officePetShift, startMinutes: 900, endMinutes: 1020 }, // 15:00-17:00
        {
          ...annaMorning,
          startMinutes: 840,
          endMinutes: 990, // 14:00-16:30 -> 16:30 + 25m = 16:55 -> 17:00 + 2h = 19:00 > 18:00
        },
      ],
      logs: [],
    };
    expect(findNextAvailableWindow('s-pet-office', lateState)).toBeNull();
  });
});