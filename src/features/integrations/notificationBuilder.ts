import type {
  AppState,
  AutoAssignPlan,
  Cleaner,
  IntegrationLogEntry,
  Shift,
  TimeShiftOption,
} from '../../shared/types';
import {
  OFFICE_KEY_DETOUR_MINUTES,
  calculateKeyPickupDetour,
  formatMinutes,
} from '../../shared/travelMatrix';
import { type Lang, t } from '../../i18n';

export function getCurrentTimeStamp(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function buildSystemLog(
  message: string,
  keyPrefix: string,
  lang: Lang = 'en',
): IntegrationLogEntry {
  return {
    id: `log-${crypto.randomUUID()}`,
    timestamp: getCurrentTimeStamp(),
    channel: 'SYSTEM',
    recipient: t(lang, 'sms.system.recipient'),
    message,
    idempotencyKey: `${keyPrefix}-${Date.now()}`,
    status: 'DELIVERED',
  };
}

export function buildSickLeaveLog(
  cleaner: Cleaner,
  affectedShiftCount: number,
  lang: Lang = 'en',
): IntegrationLogEntry {
  return buildSystemLog(
    t(lang, 'sms.system.markedSick', {
      cleaner: cleaner.name,
      count: affectedShiftCount,
    }),
    `sick-${cleaner.id}`,
    lang,
  );
}

export function buildCustomerCancellationSms(
  shift: Shift,
  lang: Lang = 'en',
): IntegrationLogEntry {
  const timeRange = `${formatMinutes(shift.startMinutes)}–${formatMinutes(shift.endMinutes)}`;
  return {
    id: `log-${crypto.randomUUID()}`,
    timestamp: getCurrentTimeStamp(),
    channel: 'SMS_CUSTOMER',
    recipient: shift.customerName,
    message: t(lang, 'sms.customer.shiftCancelled', {
      customer: shift.customerName,
      timeRange,
    }),
    idempotencyKey: `cancel-${shift.id}-customer-${Date.now()}`,
    status: 'DELIVERED',
  };
}

export function buildTimeShiftCoverNotifications(
  shift: Shift,
  option: TimeShiftOption,
  newCleaner: Cleaner,
  lang: Lang = 'en',
): IntegrationLogEntry[] {
  const originalTime = `${formatMinutes(option.originalStartMinutes)}–${formatMinutes(option.originalEndMinutes)}`;
  const newTimeRange = `${formatMinutes(option.newStartTime)}–${formatMinutes(option.newEndTime)}`;
  const timestamp = getCurrentTimeStamp();
  const baseKey = `timeshift-${shift.id}-${newCleaner.id}-${option.newStartTime}`;
  const { keyDetourMinutes } = option.candidate;

  const cleanerMessage =
    keyDetourMinutes > 0
      ? t(lang, 'sms.cleaner.timeShiftCoverWithKeyPickup', {
          cleaner: newCleaner.name,
          customer: shift.customerName,
          address: shift.address,
          district: shift.district,
          newTimeRange,
          delayMinutes: option.delayMinutes,
          keyDetourMinutes,
          keyInfo: shift.keyInfo,
        })
      : t(lang, 'sms.cleaner.timeShiftCover', {
          cleaner: newCleaner.name,
          customer: shift.customerName,
          address: shift.address,
          district: shift.district,
          newTimeRange,
          delayMinutes: option.delayMinutes,
          keyInfo: shift.keyInfo,
        });

  const customerMessage = t(lang, 'sms.customer.timeShiftCover', {
    customer: shift.customerName,
    originalTime,
    newTimeRange,
    delayMinutes: option.delayMinutes,
    newCleaner: newCleaner.name,
  });

  return [
    {
      id: `log-${crypto.randomUUID()}`,
      timestamp,
      channel: 'SMS_CLEANER',
      recipient: newCleaner.name,
      message: cleanerMessage,
      idempotencyKey: `${baseKey}-cleaner`,
      status: 'DELIVERED',
    },
    {
      id: `log-${crypto.randomUUID()}`,
      timestamp,
      channel: 'SMS_CUSTOMER',
      recipient: shift.customerName,
      message: customerMessage,
      idempotencyKey: `${baseKey}-customer`,
      status: 'DELIVERED',
    },
  ];
}

export function buildReassignmentNotifications(
  shift: Shift,
  newCleaner: Cleaner,
  expectedCleanerName: string | null,
  lang: Lang = 'en',
  keyDetourMinutes = 0,
): IntegrationLogEntry[] {
  const timeRange = `${formatMinutes(shift.startMinutes)}–${formatMinutes(shift.endMinutes)}`;
  const startTime = formatMinutes(shift.startMinutes);
  const timestamp = getCurrentTimeStamp();
  const baseKey = `assign-${shift.id}-${newCleaner.id}`;

  const isBrandNewShift = shift.expectedCleanerId === null;
  const isSameAsExpected = shift.expectedCleanerId === newCleaner.id;
  const fallbackExpected = expectedCleanerName ?? t(lang, 'cleaner.unknown');

  let cleanerMessage: string;
  if (isBrandNewShift) {
    cleanerMessage = t(lang, 'sms.cleaner.newShift', {
      cleaner: newCleaner.name,
      address: shift.address,
      district: shift.district,
      timeRange,
      keyInfo: shift.keyInfo,
    });
  } else if (isSameAsExpected) {
    cleanerMessage = t(lang, 'sms.cleaner.reconfirmed', {
      cleaner: newCleaner.name,
      address: shift.address,
      district: shift.district,
      timeRange,
      keyInfo: shift.keyInfo,
    });
  } else if (keyDetourMinutes > 0) {
    cleanerMessage = t(lang, 'sms.cleaner.coverWithOfficeKeyPickup', {
      cleaner: newCleaner.name,
      expectedCleaner: fallbackExpected,
      address: shift.address,
      district: shift.district,
      timeRange,
      keyDetourMinutes,
      keyInfo: shift.keyInfo,
    });
  } else {
    cleanerMessage = t(lang, 'sms.cleaner.coverDirect', {
      cleaner: newCleaner.name,
      expectedCleaner: fallbackExpected,
      address: shift.address,
      district: shift.district,
      timeRange,
      keyInfo: shift.keyInfo,
    });
  }

  const logs: IntegrationLogEntry[] = [
    {
      id: `log-${crypto.randomUUID()}`,
      timestamp,
      channel: 'SMS_CLEANER',
      recipient: newCleaner.name,
      message: cleanerMessage,
      idempotencyKey: `${baseKey}-cleaner`,
      status: 'DELIVERED',
    },
  ];

  // Customer SMS: only notify when the arriving cleaner changes
  if (!isSameAsExpected) {
    const customerMessage = isBrandNewShift
      ? t(lang, 'sms.customer.newShift', {
          customer: shift.customerName,
          newCleaner: newCleaner.name,
          startTime,
        })
      : t(lang, 'sms.customer.substitute', {
          customer: shift.customerName,
          expectedCleaner: fallbackExpected,
          newCleaner: newCleaner.name,
          startTime,
        });

    logs.push({
      id: `log-${crypto.randomUUID()}`,
      timestamp,
      channel: 'SMS_CUSTOMER',
      recipient: shift.customerName,
      message: customerMessage,
      idempotencyKey: `${baseKey}-customer`,
      status: 'DELIVERED',
    });
  }

  return logs;
}

export function previewAutoAssignSms(
  plan: AutoAssignPlan,
  state: AppState,
  lang: Lang = 'en',
): IntegrationLogEntry[] {
  const previews: IntegrationLogEntry[] = [];
  let simulatedShifts = state.shifts;

  const findCleanerStatus = (id: string | null) =>
    id ? state.cleaners.find((c) => c.id === id) : undefined;

  for (const step of plan.steps) {
    if (step.kind === 'DIRECT') {
      const shift = simulatedShifts.find((s) => s.id === step.shiftId);
      const cleaner = state.cleaners.find((c) => c.id === step.cleanerId);
      if (!shift || !cleaner) continue;

      const expectedCleaner = findCleanerStatus(shift.expectedCleanerId);
      const { keyDetourMinutes } = calculateKeyPickupDetour(
        shift.keyLocation,
        expectedCleaner?.status,
        OFFICE_KEY_DETOUR_MINUTES,
      );

      previews.push(
        ...buildReassignmentNotifications(
          shift,
          cleaner,
          expectedCleaner?.name ?? null,
          lang,
          keyDetourMinutes,
        ),
      );

      simulatedShifts = simulatedShifts.map((s) =>
        s.id === shift.id
          ? {
              ...s,
              assignedCleanerId: cleaner.id,
              expectedCleanerId: cleaner.id,
              status: 'SCHEDULED' as const,
            }
          : s,
      );
    } else {
      const { leg1, leg2 } = step.swapOption;
      for (const leg of [leg1, leg2]) {
        const shift = simulatedShifts.find((s) => s.id === leg.shiftId);
        const cleaner = state.cleaners.find((c) => c.id === leg.toCleanerId);
        if (!shift || !cleaner) continue;

        const expectedCleaner = findCleanerStatus(shift.expectedCleanerId);
        const { keyDetourMinutes } = calculateKeyPickupDetour(
          shift.keyLocation,
          expectedCleaner?.status,
          OFFICE_KEY_DETOUR_MINUTES,
        );

        previews.push(
          ...buildReassignmentNotifications(
            shift,
            cleaner,
            expectedCleaner?.name ?? null,
            lang,
            keyDetourMinutes,
          ),
        );

        simulatedShifts = simulatedShifts.map((s) =>
          s.id === shift.id
            ? {
                ...s,
                assignedCleanerId: cleaner.id,
                expectedCleanerId: cleaner.id,
                status: 'SCHEDULED' as const,
              }
            : s,
        );
      }
    }
  }

  for (const timeShift of plan.timeShiftCovers) {
    const shift = simulatedShifts.find((s) => s.id === timeShift.shiftId);
    const cleaner = state.cleaners.find(
      (c) => c.id === timeShift.candidate.cleanerId,
    );
    if (!shift || !cleaner) continue;

    previews.push(
      ...buildTimeShiftCoverNotifications(shift, timeShift, cleaner, lang),
    );

    simulatedShifts = simulatedShifts.map((s) =>
      s.id === shift.id
        ? {
            ...s,
            startMinutes: timeShift.newStartTime,
            endMinutes: timeShift.newEndTime,
            assignedCleanerId: cleaner.id,
            expectedCleanerId: cleaner.id,
            status: 'SCHEDULED' as const,
          }
        : s,
    );
  }

  return previews;
}