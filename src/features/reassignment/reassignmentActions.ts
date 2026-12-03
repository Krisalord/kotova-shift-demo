import type {
  AppState,
  AutoAssignPlan,
  CleanerStatus,
  ScoringWeights,
  Shift,
  TimeShiftOption,
  TwoStepSwapOption,
} from '../../shared/types';
import {
  OFFICE_KEY_DETOUR_MINUTES,
  calculateKeyPickupDetour,
} from '../../shared/travelMatrix';
import { type Lang, t } from '../../i18n';
import {
  buildCustomerCancellationSms,
  buildReassignmentNotifications,
  buildSickLeaveLog,
  buildSystemLog,
  buildTimeShiftCoverNotifications,
} from '../integrations/notificationBuilder';
import {
  type SubstituteEngineOptions,
  evaluateSubstitutes,
  exceedsDailyWorkLimit,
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

export function toggleCleanerSick(
  state: AppState,
  cleanerId: string,
  lang: Lang = 'en',
): AppState {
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
    ? buildSickLeaveLog(cleaner, uncoveredCount, lang)
    : buildSystemLog(
        t(lang, 'sms.system.markedAvailable', { cleaner: cleaner.name }),
        `avail-${cleaner.id}`,
        lang,
      );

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
  lang: Lang = 'en',
): AppState {
  const shift = findShift(state, shiftId);
  const newCleaner = findCleaner(state, cleanerId);
  if (!shift || !newCleaner) return state;

  const expectedCleaner = findCleaner(state, shift.expectedCleanerId);
  const expectedName = expectedCleaner?.name ?? null;
  const { keyDetourMinutes } = calculateKeyPickupDetour(
    shift.keyLocation,
    expectedCleaner?.status,
    OFFICE_KEY_DETOUR_MINUTES,
  );
  const notifications = buildReassignmentNotifications(
    shift,
    newCleaner,
    expectedName,
    lang,
    keyDetourMinutes,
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
  lang: Lang = 'en',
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

  const expectedCleanerSb = findCleaner(state, shiftSb.expectedCleanerId);
  const expectedNameSb = expectedCleanerSb?.name ?? null;
  const leg1Detour = calculateKeyPickupDetour(
    shiftSb.keyLocation,
    expectedCleanerSb?.status,
    OFFICE_KEY_DETOUR_MINUTES,
  );
  const leg1Logs = buildReassignmentNotifications(
    shiftSb,
    cleanerA,
    expectedNameSb,
    lang,
    leg1Detour.keyDetourMinutes,
  );

  const expectedCleanerSa = findCleaner(state, shiftSa.expectedCleanerId);
  const expectedNameSa = expectedCleanerSa?.name ?? null;
  const leg2Detour = calculateKeyPickupDetour(
    shiftSa.keyLocation,
    expectedCleanerSa?.status,
    OFFICE_KEY_DETOUR_MINUTES,
  );
  const leg2Logs = buildReassignmentNotifications(
    shiftSa,
    cleanerB,
    expectedNameSa,
    lang,
    leg2Detour.keyDetourMinutes,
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

export function executeTimeShiftCover(
  option: TimeShiftOption,
  state: AppState,
  lang: Lang = 'en',
): AppState {
  const shift = findShift(state, option.shiftId);
  const cleaner = findCleaner(state, option.candidate.cleanerId);
  if (
    !shift ||
    !cleaner ||
    shift.status !== 'NEEDS_COVER' ||
    cleaner.status !== 'AVAILABLE' ||
    option.newEndTime <= option.newStartTime
  ) {
    return state;
  }

  const shiftedShift: Shift = {
    ...shift,
    startMinutes: option.newStartTime,
    endMinutes: option.newEndTime,
  };
  const candidateEval = evaluateSubstitutes(
    shiftedShift,
    state.cleaners,
    state.shifts,
  ).find((e) => e.cleanerId === cleaner.id);

  if (
    !candidateEval ||
    !candidateEval.eligible ||
    exceedsDailyWorkLimit(cleaner.id, shiftedShift, state.shifts)
  ) {
    return state;
  }

  const verifiedOption: TimeShiftOption = {
    ...option,
    candidate: candidateEval,
  };
  const notifications = buildTimeShiftCoverNotifications(
    shift,
    verifiedOption,
    cleaner,
    lang,
  );

  return {
    ...state,
    shifts: updateShiftById(state.shifts, shift.id, {
      startMinutes: option.newStartTime,
      endMinutes: option.newEndTime,
      assignedCleanerId: cleaner.id,
      expectedCleanerId: cleaner.id,
      status: 'SCHEDULED',
    }),
    logs: [...notifications, ...state.logs],
  };
}

export function applyAutoAssignPlan(
  plan: AutoAssignPlan,
  state: AppState,
  optionsOrWeights?: SubstituteEngineOptions | ScoringWeights,
  lang: Lang = 'en',
): AppState {
  if (plan.steps.length === 0 && plan.timeShiftCovers.length === 0) {
    return state;
  }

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

      nextState = assignSubstitute(
        nextState,
        step.shiftId,
        step.cleanerId,
        lang,
      );
    } else {
      const swapped = executeTwoStepSwap(step.swapOption, nextState, lang);
      if (swapped === nextState) {
        return state;
      }
      nextState = swapped;
    }
  }

  for (const timeShift of plan.timeShiftCovers) {
    const shifted = executeTimeShiftCover(timeShift, nextState, lang);
    if (shifted === nextState) {
      return state;
    }
    nextState = shifted;
  }

  return nextState;
}

export function createShift(
  state: AppState,
  newShift: Shift,
  lang: Lang = 'en',
): AppState {
  const assignedCleaner = findCleaner(state, newShift.assignedCleanerId);

  const newLogs = assignedCleaner
    ? buildReassignmentNotifications(
        { ...newShift, expectedCleanerId: null },
        assignedCleaner,
        null,
        lang,
      )
    : [
        buildSystemLog(
          t(lang, 'sms.system.shiftCreated', {
            customer: newShift.customerName,
            district: newShift.district,
          }),
          `create-${newShift.id}`,
          lang,
        ),
      ];

  return {
    ...state,
    shifts: [...state.shifts, newShift],
    logs: [...newLogs, ...state.logs],
  };
}

export function unassignShift(
  state: AppState,
  shiftId: string,
  lang: Lang = 'en',
): AppState {
  const shift = findShift(state, shiftId);
  if (!shift || isShiftLocked(shift) || shift.status === 'NEEDS_COVER') {
    return state;
  }

  const previousName =
    findCleaner(state, shift.assignedCleanerId)?.name ??
    t(lang, 'cleaner.assignedCleanerFallback');

  const log = buildSystemLog(
    t(lang, 'sms.system.shiftUnassigned', {
      customer: shift.customerName,
      district: shift.district,
      cleaner: previousName,
    }),
    `unassign-${shift.id}`,
    lang,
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

export function deleteShift(
  state: AppState,
  shiftId: string,
  lang: Lang = 'en',
): AppState {
  const shift = findShift(state, shiftId);
  if (!shift || isShiftLocked(shift)) return state;

  const systemLog = buildSystemLog(
    t(lang, 'sms.system.shiftDeleted', {
      customer: shift.customerName,
      address: shift.address,
      district: shift.district,
    }),
    `delete-${shift.id}`,
    lang,
  );
  const customerSms = buildCustomerCancellationSms(shift, lang);

  return {
    ...state,
    shifts: state.shifts.filter((s) => s.id !== shiftId),
    logs: [systemLog, customerSms, ...state.logs],
  };
}