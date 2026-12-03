import { describe, it, expect } from 'vitest';
import { createInitialSeedState } from '../../shared/seedData';
import {
  applyAutoAssignPlan,
  assignSubstitute,
  createShift,
  deleteShift,
  executeTwoStepSwap,
  toggleCleanerSick,
  unassignShift,
} from './reassignmentActions';
import {
  buildAutoAssignPlan,
  findTwoStepSwaps,
} from './substituteEngine';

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
    const afterAvailable = toggleCleanerSick(afterSick, 'c-maria');

    expect(
      afterAvailable.cleaners.find((c) => c.id === 'c-maria')?.status,
    ).toBe('AVAILABLE');
    expect(afterAvailable.logs[0].message).toContain(
      'Maria K. marked AVAILABLE',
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

  it('deletes an upcoming scheduled shift and records a system log entry', () => {
    const initial = createInitialSeedState();
    const next = deleteShift(initial, 's-2');

    expect(next.shifts.find((s) => s.id === 's-2')).toBeUndefined();
    expect(next.shifts.length).toBe(initial.shifts.length - 1);
    expect(next.logs[0].message).toContain('Korhonen Residence');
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
});