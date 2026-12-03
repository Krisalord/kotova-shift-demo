import type {
  AppState,
  AutoAssignPlan,
  CleanerStatus,
  ScoringWeights,
  Shift,
  TwoStepSwapOption,
} from '../../shared/types';
import {
  buildReassignmentNotifications,
  buildSickLeaveLog,
  buildSystemLog,
} from '../integrations/notificationBuilder';
import {
  type SubstituteEngineOptions,
  evaluateSubstitutes,
  findTwoStepSwaps,
} from './substituteEngine';

const findCleaner = (state: AppState, id: string | null) =>
  id ? state.cleaners.find((c) => c.id === id) : undefined;

const findShift = (state: AppState, id: string) =>
  state.shifts.find((s) => s.id === id);

const isShiftLocked = (shift: Shift): boolean =>
  shift.status === 'COMPLETED' || shift.status === 'IN_PROGRESS';

const updateShiftById = (
  shifts: Shift[],
  shiftId: string,
  patch: Partial<Shift>,
): Shift[] => shifts.map((s) => (s.id === shiftId ? { ...s, ...patch } : s));

export function toggleCleanerSick(state: AppState, cleanerId: string): AppState {
  const cleaner = findCleaner(state, cleanerId);
  if (!cleaner) return state;

  const markingSick = cleaner.status === 'AVAILABLE';
  const nextStatus: CleanerStatus = markingSick ? 'SICK' : 'AVAILABLE';

  let uncoveredCount = 0;
  const shifts = state.shifts.map((s) => {
    if (markingSick && s.assignedCleanerId === cleanerId && !isShiftLocked(s)) {
      uncoveredCount++;
      return { ...s, status: 'NEEDS_COVER' as const, assignedCleanerId: null };
    }
    return s;
  });

  const log = markingSick
    ? buildSickLeaveLog(cleaner, uncoveredCount)
    : buildSystemLog(`${cleaner.name} marked AVAILABLE.`, `avail-${cleaner.id}`);

  return {
    ...state,
    cleaners: state.cleaners.map((c) =>
      c.id === cleanerId ? { ...c, status: nextStatus } : c,
    ),
    shifts,
    logs: [log, ...state.logs],
  };
}

export function assignSubstitute(
  state: AppState,
  shiftId: string,
  cleanerId: string,
): AppState {
  const shift = findShift(state, shiftId);
  const newCleaner = findCleaner(state, cleanerId);
  if (!shift || !newCleaner) return state;

  const expectedName = findCleaner(state, shift.expectedCleanerId)?.name ?? null;
  const notifications = buildReassignmentNotifications(
    shift,
    newCleaner,
    expectedName,
  );

  return {
    ...state,
    shifts: updateShiftById(state.shifts, shiftId, {
      assignedCleanerId: cleanerId,
      expectedCleanerId: cleanerId,
      status: 'SCHEDULED',
    }),
    logs: [...notifications, ...state.logs],
  };
}

export function executeTwoStepSwap(
  swapOption: TwoStepSwapOption,
  state: AppState,
): AppState {
  const shiftSb = findShift(state, swapOption.leg1.shiftId);
  const shiftSa = findShift(state, swapOption.leg2.shiftId);
  const cleanerA = findCleaner(state, swapOption.leg1.toCleanerId);
  const cleanerB = findCleaner(state, swapOption.leg2.toCleanerId);

  if (
    !shiftSb ||
    !shiftSa ||
    !cleanerA ||
    !cleanerB ||
    cleanerA.id === cleanerB.id ||
    cleanerA.status !== 'AVAILABLE' ||
    cleanerB.status !== 'AVAILABLE' ||
    shiftSa.status !== 'NEEDS_COVER' ||
    shiftSb.status !== 'SCHEDULED' ||
    shiftSb.assignedCleanerId !== cleanerB.id
  ) {
    return state;
  }

  const validSwaps = findTwoStepSwaps(shiftSa.id, state);
  const isStillFeasible = validSwaps.some(
    (opt) =>
      opt.leg1.shiftId === shiftSb.id &&
      opt.leg1.toCleanerId === cleanerA.id &&
      opt.leg2.shiftId === shiftSa.id &&
      opt.leg2.toCleanerId === cleanerB.id,
  );
  if (!isStillFeasible) {
    return state;
  }

  const expectedNameSb =
    findCleaner(state, shiftSb.expectedCleanerId)?.name ?? null;
  const leg1Logs = buildReassignmentNotifications(
    shiftSb,
    cleanerA,
    expectedNameSb,
  );

  const expectedNameSa =
    findCleaner(state, shiftSa.expectedCleanerId)?.name ?? null;
  const leg2Logs = buildReassignmentNotifications(
    shiftSa,
    cleanerB,
    expectedNameSa,
  );

  const shifts = state.shifts.map((s) => {
    if (s.id === shiftSb.id) {
      return {
        ...s,
        assignedCleanerId: cleanerA.id,
        expectedCleanerId: cleanerA.id,
        status: 'SCHEDULED' as const,
      };
    }
    if (s.id === shiftSa.id) {
      return {
        ...s,
        assignedCleanerId: cleanerB.id,
        expectedCleanerId: cleanerB.id,
        status: 'SCHEDULED' as const,
      };
    }
    return s;
  });

  return {
    ...state,
    shifts,
    logs: [...leg2Logs, ...leg1Logs, ...state.logs],
  };
}

export function applyAutoAssignPlan(
  plan: AutoAssignPlan,
  state: AppState,
  optionsOrWeights?: SubstituteEngineOptions | ScoringWeights,
): AppState {
  if (plan.steps.length === 0) return state;

  let nextState = state;
  for (const step of plan.steps) {
    if (step.kind === 'DIRECT') {
      const targetShift = findShift(nextState, step.shiftId);
      if (!targetShift || targetShift.status !== 'NEEDS_COVER') {
        return state;
      }

      const isEligible = evaluateSubstitutes(
        targetShift,
        nextState.cleaners,
        nextState.shifts,
        optionsOrWeights,
      ).some((e) => e.eligible && e.cleanerId === step.cleanerId);

      if (!isEligible) {
        return state;
      }

      nextState = assignSubstitute(nextState, step.shiftId, step.cleanerId);
    } else {
      const swapped = executeTwoStepSwap(step.swapOption, nextState);
      if (swapped === nextState) {
        return state;
      }
      nextState = swapped;
    }
  }

  return nextState;
}

export function createShift(state: AppState, newShift: Shift): AppState {
  const assignedCleaner = findCleaner(state, newShift.assignedCleanerId);

  const newLogs = assignedCleaner
    ? buildReassignmentNotifications(
        { ...newShift, expectedCleanerId: null },
        assignedCleaner,
        null,
      )
    : [
        buildSystemLog(
          `New shift created for ${newShift.customerName} (${newShift.district}) and placed in NEEDS_COVER.`,
          `create-${newShift.id}`,
        ),
      ];

  return {
    ...state,
    shifts: [...state.shifts, newShift],
    logs: [...newLogs, ...state.logs],
  };
}

export function unassignShift(state: AppState, shiftId: string): AppState {
  const shift = findShift(state, shiftId);
  if (!shift || isShiftLocked(shift) || shift.status === 'NEEDS_COVER') {
    return state;
  }

  const previousName =
    findCleaner(state, shift.assignedCleanerId)?.name ?? 'Assigned cleaner';

  const log = buildSystemLog(
    `Shift for ${shift.customerName} (${shift.district}) unassigned from ${previousName} and moved to NEEDS_COVER.`,
    `unassign-${shift.id}`,
  );

  return {
    ...state,
    shifts: updateShiftById(state.shifts, shiftId, {
      assignedCleanerId: null,
      status: 'NEEDS_COVER',
    }),
    logs: [log, ...state.logs],
  };
}

export function deleteShift(state: AppState, shiftId: string): AppState {
  const shift = findShift(state, shiftId);
  if (!shift || isShiftLocked(shift)) return state;

  const log = buildSystemLog(
    `Shift for ${shift.customerName} (${shift.address}, ${shift.district}) was cancelled and removed from schedule.`,
    `delete-${shift.id}`,
  );

  return {
    ...state,
    shifts: state.shifts.filter((s) => s.id !== shiftId),
    logs: [log, ...state.logs],
  };
}