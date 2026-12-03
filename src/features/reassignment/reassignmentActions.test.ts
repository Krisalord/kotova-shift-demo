import { describe, it, expect } from 'vitest';
import { createInitialSeedState } from '../../shared/seedData';
import {
  applyAutoAssignPlan,
  assignSubstitute,
  createShift,
  deleteShift,
  executeTimeShiftCover,
  executeTwoStepSwap,
  toggleCleanerSick,
  unassignShift,
} from './reassignmentActions';
import {
  buildAutoAssignPlan,
  findNextAvailableWindow,
  findTwoStepSwaps,
} from './substituteEngine';
import { previewAutoAssignSms } from '../integrations/notificationBuilder';

describe('reassignmentActions', () => {
  it('returns both original and picked-up substitute shifts to NEEDS_COVER when the substitute calls in sick', () => {
    const initial = createInitialSeedState();

    const afterMariaSick = toggleCleanerSick(initial, 'c-maria');
    const afterAnnaCovers = assignSubstitute(afterMariaSick, 's-1', 'c-anna');
    const afterAnnaSick = toggleCleanerSick(afterAnnaCovers, 'c-anna');

    const s1Final = afterAnnaSick.shifts.find((s) => s.id === 's-1');
    const s4Final = afterAnnaSick.shifts.find((s) => s.id === 's-4');
    const s3Completed = afterAnnaSick.shifts.find((s) => s.id === 's-3');

    expect(s1Final?.status).toBe('NEEDS_COVER');
    expect(s1Final?.assignedCleanerId).toBeNull();
    expect(s1Final?.expectedCleanerId).toBe('c-anna');

    expect(s4Final?.status).toBe('NEEDS_COVER');
    expect(s4Final?.assignedCleanerId).toBeNull();

    expect(s3Completed?.status).toBe('COMPLETED');
    expect(s3Completed?.assignedCleanerId).toBe('c-anna');
  });

  it('logs a system entry when marking a cleaner back to AVAILABLE', () => {
    const initial = createInitialSeedState();
    const afterSick = toggleCleanerSick(initial, 'c-maria');
    expect(afterSick.logs[0].message).toBe(
      'Maria K. marked sick — 2 shift(s) need cover.',
    );
    expect(afterSick.logs[0].idempotencyKey).toBeTruthy();

    const afterAvailable = toggleCleanerSick(afterSick, 'c-maria');

    expect(
      afterAvailable.cleaners.find((c) => c.id === 'c-maria')?.status,
    ).toBe('AVAILABLE');
    expect(afterAvailable.logs[0].message).toContain(
      'Maria K. marked available.',
    );
  });

  it('unassigns an upcoming shift without marking the cleaner sick', () => {
    const initial = createInitialSeedState();
    const next = unassignShift(initial, 's-1');

    const s1 = next.shifts.find((s) => s.id === 's-1');
    const maria = next.cleaners.find((c) => c.id === 'c-maria');

    expect(s1?.status).toBe('NEEDS_COVER');
    expect(s1?.assignedCleanerId).toBeNull();
    expect(s1?.expectedCleanerId).toBe('c-maria');
    expect(maria?.status).toBe('AVAILABLE');
    expect(next.logs[0].message).toContain('unassigned from Maria K.');
  });

  it('does not unassign or delete COMPLETED or IN_PROGRESS shifts', () => {
    const initial = createInitialSeedState();

    // s-3 is COMPLETED, s-7 is IN_PROGRESS
    const afterUnassignCompleted = unassignShift(initial, 's-3');
    const afterDeleteCompleted = deleteShift(afterUnassignCompleted, 's-3');
    const afterUnassignInProgress = unassignShift(afterDeleteCompleted, 's-7');
    const afterDeleteInProgress = deleteShift(afterUnassignInProgress, 's-7');

    expect(
      afterDeleteInProgress.shifts.find((s) => s.id === 's-3')?.status,
    ).toBe('COMPLETED');
    expect(
      afterDeleteInProgress.shifts.find((s) => s.id === 's-7')?.status,
    ).toBe('IN_PROGRESS');
    expect(afterDeleteInProgress.shifts.length).toBe(initial.shifts.length);
  });

  it('deletes an upcoming scheduled shift and logs both SYSTEM entry and SMS_CUSTOMER cancellation notice', () => {
    const initial = createInitialSeedState();
    const next = deleteShift(initial, 's-2');

    expect(next.shifts.find((s) => s.id === 's-2')).toBeUndefined();
    expect(next.shifts.length).toBe(initial.shifts.length - 1);

    const newLogs = next.logs.slice(0, next.logs.length - initial.logs.length);
    expect(newLogs).toHaveLength(2);

    const systemEntry = newLogs.find((l) => l.channel === 'SYSTEM');
    const customerSms = newLogs.find((l) => l.channel === 'SMS_CUSTOMER');

    expect(systemEntry?.message).toContain('Korhonen Residence');
    expect(customerSms?.recipient).toBe('Korhonen Residence');
    expect(customerSms?.message).toContain('Korhonen Residence');
    expect(customerSms?.message).toContain('13:00–15:00');
    expect(customerSms?.message).toContain('cancelled');
    expect(customerSms?.message).toContain('reply');

    const nextFi = deleteShift(initial, 's-2', 'fi');
    const fiNewLogs = nextFi.logs.slice(
      0,
      nextFi.logs.length - initial.logs.length,
    );
    const fiSystemEntry = fiNewLogs.find((l) => l.channel === 'SYSTEM');
    const fiCustomerSms = fiNewLogs.find((l) => l.channel === 'SMS_CUSTOMER');

    expect(fiSystemEntry?.message).toContain('peruttiin');
    expect(fiCustomerSms?.recipient).toBe('Korhonen Residence');
    expect(fiCustomerSms?.message).toContain('13:00–15:00');
    expect(fiCustomerSms?.message).toContain('peruttu');
    expect(fiCustomerSms?.message).toContain('Vastaa');
  });

  it('skips customer SMS when an unassigned shift is restored to the cleaner the customer already expects', () => {
    const initial = createInitialSeedState();
    const afterUnassign = unassignShift(initial, 's-1');
    const afterRestore = assignSubstitute(afterUnassign, 's-1', 'c-maria');

    const newLogs = afterRestore.logs.slice(
      0,
      afterRestore.logs.length - afterUnassign.logs.length,
    );

    expect(newLogs).toHaveLength(1);
    expect(newLogs[0].channel).toBe('SMS_CLEANER');
    expect(newLogs[0].message).toContain('re-confirmed on your schedule');
    expect(newLogs.some((l) => l.channel === 'SMS_CUSTOMER')).toBe(false);
  });

  it('handles multi-hop swaps cleanly by always comparing against the last cleaner notified to the customer', () => {
    const initial = createInitialSeedState();

    const step1DropAnna = unassignShift(initial, 's-4');
    const step2AssignMaria = assignSubstitute(step1DropAnna, 's-4', 'c-maria');

    const step3DropMaria = unassignShift(step2AssignMaria, 's-4');
    const step4RestoreAnna = assignSubstitute(step3DropMaria, 's-4', 'c-anna');

    const newLogs = step4RestoreAnna.logs.slice(
      0,
      step4RestoreAnna.logs.length - step3DropMaria.logs.length,
    );

    const cleanerSms = newLogs.find((l) => l.channel === 'SMS_CLEANER');
    const customerSms = newLogs.find((l) => l.channel === 'SMS_CUSTOMER');

    expect(cleanerSms?.message).toContain("cover Maria K.'s shift");
    expect(customerSms?.message).toContain(
      'Maria K. is unavailable today, so our cleaner Anna M. will arrive',
    );
  });

  it('emits cleaner and customer confirmation SMS when creating a pre-assigned shift', () => {
    const initial = createInitialSeedState();
    const next = createShift(initial, {
      id: 's-new',
      homeId: 'home-new',
      customerName: 'Lindqvist Family',
      address: 'Vaasankatu 12',
      district: 'Kallio',
      startMinutes: 600,
      endMinutes: 720,
      status: 'SCHEDULED',
      assignedCleanerId: 'c-pekka',
      expectedCleanerId: 'c-pekka',
      hasPets: false,
      requiresCar: false,
      keyLocation: 'CUSTOMER_HOME',
      keyInfo: 'Door code 1234',
    });

    expect(next.shifts.length).toBe(initial.shifts.length + 1);
    expect(next.logs[0].channel).toBe('SMS_CLEANER');
    expect(next.logs[1].channel).toBe('SMS_CUSTOMER');
  });

  it('executes a 2-step swap atomically and logs cleaner and customer SMS for both legs', () => {
    const initial = createInitialSeedState();
    const afterSick = toggleCleanerSick(initial, 'c-maria');
    const [swap] = findTwoStepSwaps('s-1', afterSick);

    expect(swap).toBeDefined();
    const afterSwap = executeTwoStepSwap(swap, afterSick);

    const s8 = afterSwap.shifts.find((s) => s.id === 's-8');
    const s1 = afterSwap.shifts.find((s) => s.id === 's-1');

    expect(s8?.status).toBe('SCHEDULED');
    expect(s8?.assignedCleanerId).toBe('c-mikko');
    expect(s8?.expectedCleanerId).toBe('c-mikko');

    expect(s1?.status).toBe('SCHEDULED');
    expect(s1?.assignedCleanerId).toBe('c-anna');
    expect(s1?.expectedCleanerId).toBe('c-anna');

    const newLogs = afterSwap.logs.slice(
      0,
      afterSwap.logs.length - afterSick.logs.length,
    );
    expect(newLogs).toHaveLength(4);
    expect(
      newLogs.some(
        (l) =>
          l.channel === 'SMS_CLEANER' &&
          l.recipient === 'Mikko S.' &&
          l.message.includes("cover Anna M.'s shift"),
      ),
    ).toBe(true);
    expect(
      newLogs.some(
        (l) =>
          l.channel === 'SMS_CUSTOMER' &&
          l.recipient === 'Rantanen Studio' &&
          l.message.includes('Anna M. is unavailable today, so our cleaner Mikko S. will arrive'),
      ),
    ).toBe(true);
    expect(
      newLogs.some(
        (l) =>
          l.channel === 'SMS_CLEANER' &&
          l.recipient === 'Anna M.' &&
          l.message.includes("cover Maria K.'s shift"),
      ),
    ).toBe(true);
    expect(
      newLogs.some(
        (l) =>
          l.channel === 'SMS_CUSTOMER' &&
          l.recipient === 'Virtanen Family' &&
          l.message.includes('Maria K. is unavailable today, so our cleaner Anna M. will arrive'),
      ),
    ).toBe(true);
  });

  it('leaves state untouched if executeTwoStepSwap is called with a stale or infeasible option', () => {
    const initial = createInitialSeedState();
    const afterSick = toggleCleanerSick(initial, 'c-maria');
    const [swap] = findTwoStepSwaps('s-1', afterSick);

    const afterMikkoSick = toggleCleanerSick(afterSick, 'c-mikko');
    const result = executeTwoStepSwap(swap, afterMikkoSick);

    expect(result).toBe(afterMikkoSick);
    expect(result.shifts.find((s) => s.id === 's-1')?.status).toBe(
      'NEEDS_COVER',
    );
    expect(result.shifts.find((s) => s.id === 's-8')?.assignedCleanerId).toBe(
      'c-anna',
    );
  });

  it('commits a multi-step AutoAssignPlan atomically and logs all queued SMS notifications', () => {
    const initial = createInitialSeedState();
    const afterSick = toggleCleanerSick(initial, 'c-maria');
    const plan = buildAutoAssignPlan(afterSick);

    const committed = applyAutoAssignPlan(plan, afterSick);
    expect(committed.shifts.filter((s) => s.status === 'NEEDS_COVER')).toHaveLength(0);
    expect(committed.logs.length - afterSick.logs.length).toBe(
      plan.summary.queuedSmsCount,
    );

    // If state becomes stale before applying, applyAutoAssignPlan rolls back cleanly
    const staleState = toggleCleanerSick(afterSick, 'c-mikko');
    expect(applyAutoAssignPlan(plan, staleState)).toBe(staleState);
  });

  it('emits Finnish notifications and office key-pickup instructions when lang is fi', () => {
    const initial = createInitialSeedState();
    const afterSickFi = toggleCleanerSick(initial, 'c-maria', 'fi');
    expect(afterSickFi.logs[0].message).toContain('merkitty sairaaksi');

    // s-2 (Korhonen Residence) has OFFICE key custody requiring +15 min detour
    const afterAssignFi = assignSubstitute(afterSickFi, 's-2', 'c-anna', 'fi');
    const cleanerSms = afterAssignFi.logs.find(
      (l) => l.channel === 'SMS_CLEANER',
    );
    const customerSms = afterAssignFi.logs.find(
      (l) => l.channel === 'SMS_CUSTOMER',
    );

    expect(cleanerSms?.message).toContain('Pitäjänmäen toimiston avainkaapista');
    expect(cleanerSms?.message).toContain('+15 min kiertomatka');
    expect(customerSms?.message).toContain('aikataulupäivitys');
  });

  it('previews exact queued SMS notifications for an AutoAssignPlan in both EN and FI', () => {
    const initial = createInitialSeedState();
    const afterSick = toggleCleanerSick(initial, 'c-maria');
    const plan = buildAutoAssignPlan(afterSick);

    const previewEn = previewAutoAssignSms(plan, afterSick, 'en');
    const committedEn = applyAutoAssignPlan(plan, afterSick, undefined, 'en');
    const committedNewLogsEn = committedEn.logs.slice(
      0,
      committedEn.logs.length - afterSick.logs.length,
    );

    expect(previewEn).toHaveLength(plan.summary.queuedSmsCount);
    expect(previewEn.map((l) => l.message).sort()).toEqual(
      committedNewLogsEn.map((l) => l.message).sort(),
    );

    const previewFi = previewAutoAssignSms(plan, afterSick, 'fi');
    const committedFi = applyAutoAssignPlan(plan, afterSick, undefined, 'fi');
    const committedNewLogsFi = committedFi.logs.slice(
      0,
      committedFi.logs.length - afterSick.logs.length,
    );

    expect(previewFi).toHaveLength(plan.summary.queuedSmsCount);
    expect(previewFi.map((l) => l.message).sort()).toEqual(
      committedNewLogsFi.map((l) => l.message).sort(),
    );
    expect(
      previewFi.some((l) => l.message.includes('Pitäjänmäen toimiston avainkaapista')),
    ).toBe(true);
  });

  it('executes executeTimeShiftCover, updating window/cleaner and logging both CLEANER and CUSTOMER SMS in EN and FI', () => {
    const initial = createInitialSeedState();
    const afterSick = toggleCleanerSick(initial, 'c-maria');

    // Make Anna and Laura busy during s-1's original 09:30-11:30 window so no direct or 2-step swap works,
    // leaving Anna free later in the afternoon after 11:30.
    const constrainedState = {
      ...afterSick,
      cleaners: afterSick.cleaners.map((c) =>
        c.id === 'c-laura' ? { ...c, status: 'SICK' as const } : c,
      ),
      shifts: afterSick.shifts.map((s) =>
        s.id === 's-8'
          ? {
              ...s,
              startMinutes: 540,
              endMinutes: 690, // 09:00-11:30 Kamppi
            }
          : s,
      ),
    };

    const option = findNextAvailableWindow('s-1', constrainedState);
    expect(option).not.toBeNull();
    if (!option) return;

    const committedEn = executeTimeShiftCover(option, constrainedState, 'en');
    const updatedS1 = committedEn.shifts.find((s) => s.id === 's-1');
    expect(updatedS1?.status).toBe('SCHEDULED');
    expect(updatedS1?.assignedCleanerId).toBe(option.candidate.cleanerId);
    expect(updatedS1?.startMinutes).toBe(option.newStartTime);
    expect(updatedS1?.endMinutes).toBe(option.newEndTime);

    const newLogsEn = committedEn.logs.slice(
      0,
      committedEn.logs.length - constrainedState.logs.length,
    );
    expect(newLogsEn).toHaveLength(2);
    const cleanerSmsEn = newLogsEn.find((l) => l.channel === 'SMS_CLEANER');
    const customerSmsEn = newLogsEn.find((l) => l.channel === 'SMS_CUSTOMER');

    expect(cleanerSmsEn?.recipient).toBe(option.candidate.cleanerName);
    expect(cleanerSmsEn?.message).toContain('rescheduled window');
    expect(customerSmsEn?.recipient).toBe('Virtanen Family');
    expect(customerSmsEn?.message).toContain('09:30–11:30');
    expect(customerSmsEn?.message).toContain(`+${option.delayMinutes} min`);

    const committedFi = executeTimeShiftCover(option, constrainedState, 'fi');
    const newLogsFi = committedFi.logs.slice(
      0,
      committedFi.logs.length - constrainedState.logs.length,
    );
    const cleanerSmsFi = newLogsFi.find((l) => l.channel === 'SMS_CLEANER');
    const customerSmsFi = newLogsFi.find((l) => l.channel === 'SMS_CUSTOMER');

    expect(cleanerSmsFi?.message).toContain('siirretylle ajalle');
    expect(customerSmsFi?.message).toContain('siirretty tänään');

    // Stale state guard: if the cleaner becomes sick before committing, state stays unchanged
    const staleState = toggleCleanerSick(
      constrainedState,
      option.candidate.cleanerId,
    );
    expect(executeTimeShiftCover(option, staleState)).toBe(staleState);
  });

  it('commits Tier 3 timeShiftCovers via applyAutoAssignPlan atomically and matches previewAutoAssignSms in EN and FI', () => {
    const initial = createInitialSeedState();
    const afterSick = toggleCleanerSick(initial, 'c-maria');

    // Only s-1 needs cover and falls back to Tier 3 when Laura is SICK and Anna is busy until 11:30.
    // Assign s-2 directly first so plan.steps is empty and only timeShiftCovers is present,
    // plus verify mixed DIRECT + timeShiftCovers below.
    const mixedState = {
      ...afterSick,
      cleaners: afterSick.cleaners.map((c) =>
        c.id === 'c-laura' ? { ...c, status: 'SICK' as const } : c,
      ),
      shifts: afterSick.shifts.map((s) =>
        s.id === 's-8' ? { ...s, startMinutes: 540, endMinutes: 690 } : s,
      ),
    };

    const mixedPlan = buildAutoAssignPlan(mixedState);
    expect(mixedPlan.steps).toHaveLength(1);
    expect(mixedPlan.timeShiftCovers).toHaveLength(1);

    const previewEn = previewAutoAssignSms(mixedPlan, mixedState, 'en');
    const committedEn = applyAutoAssignPlan(mixedPlan, mixedState, undefined, 'en');
    const committedLogsEn = committedEn.logs.slice(
      0,
      committedEn.logs.length - mixedState.logs.length,
    );

    expect(committedEn.shifts.filter((s) => s.status === 'NEEDS_COVER')).toHaveLength(0);
    const shiftedS1 = committedEn.shifts.find((s) => s.id === 's-1');
    expect(shiftedS1?.startMinutes).toBe(mixedPlan.timeShiftCovers[0].newStartTime);
    expect(shiftedS1?.endMinutes).toBe(mixedPlan.timeShiftCovers[0].newEndTime);
    expect(shiftedS1?.assignedCleanerId).toBe(
      mixedPlan.timeShiftCovers[0].candidate.cleanerId,
    );

    expect(previewEn).toHaveLength(mixedPlan.summary.queuedSmsCount);
    expect(previewEn.map((l) => l.message).sort()).toEqual(
      committedLogsEn.map((l) => l.message).sort(),
    );
    expect(
      committedLogsEn.some(
        (l) => l.channel === 'SMS_CLEANER' && l.message.includes('rescheduled window'),
      ),
    ).toBe(true);
    expect(
      committedLogsEn.some(
        (l) => l.channel === 'SMS_CUSTOMER' && l.message.includes('has been moved to'),
      ),
    ).toBe(true);

    // Finnish preview/commit parity and standalone Tier 3 (steps empty)
    const timeShiftOnlyState = assignSubstitute(mixedState, 's-2', 'c-mikko');
    const timeShiftOnlyPlan = buildAutoAssignPlan(timeShiftOnlyState);
    expect(timeShiftOnlyPlan.steps).toHaveLength(0);
    expect(timeShiftOnlyPlan.timeShiftCovers).toHaveLength(1);

    const previewFi = previewAutoAssignSms(
      timeShiftOnlyPlan,
      timeShiftOnlyState,
      'fi',
    );
    const committedFi = applyAutoAssignPlan(
      timeShiftOnlyPlan,
      timeShiftOnlyState,
      undefined,
      'fi',
    );
    const committedLogsFi = committedFi.logs.slice(
      0,
      committedFi.logs.length - timeShiftOnlyState.logs.length,
    );
    expect(previewFi.map((l) => l.message).sort()).toEqual(
      committedLogsFi.map((l) => l.message).sort(),
    );
    expect(
      committedLogsFi.some((l) => l.message.includes('siirretty tänään')),
    ).toBe(true);

    // Atomic rollback if cleaner becomes unavailable after plan creation
    const staleMixed = toggleCleanerSick(
      mixedState,
      mixedPlan.timeShiftCovers[0].candidate.cleanerId,
    );
    expect(applyAutoAssignPlan(mixedPlan, staleMixed)).toBe(staleMixed);
  });
});