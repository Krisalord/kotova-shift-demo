import type { Cleaner, IntegrationLogEntry, Shift } from '../../shared/types';
import { formatMinutes } from '../../shared/travelMatrix';

export function getCurrentTimeStamp(): string {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function buildSystemLog(
    message: string,
    keyPrefix: string
): IntegrationLogEntry {
    return {
        id: `log-${crypto.randomUUID()}`,
        timestamp: getCurrentTimeStamp(),
        channel: 'SYSTEM',
        recipient: 'Shift Automation',
        message,
        idempotencyKey: `${keyPrefix}-${Date.now()}`,
        status: 'DELIVERED',
    };
}

export function buildSickLeaveLog(
    cleaner: Cleaner,
    affectedShiftCount: number
): IntegrationLogEntry {
    return buildSystemLog(
        `${cleaner.name} marked SICK. ${affectedShiftCount} shift(s) flagged as NEEDS_COVER.`,
        `sick-${cleaner.id}`
    );
}

export function buildReassignmentNotifications(
    shift: Shift,
    newCleaner: Cleaner,
    expectedCleanerName: string | null
): IntegrationLogEntry[] {
    const timeRange = `${formatMinutes(shift.startMinutes)}–${formatMinutes(shift.endMinutes)}`;
    const startTime = formatMinutes(shift.startMinutes);
    const timestamp = getCurrentTimeStamp();
    const baseKey = `assign-${shift.id}-${newCleaner.id}`;

    const isBrandNewShift = shift.expectedCleanerId === null;
    const isSameAsExpected = shift.expectedCleanerId === newCleaner.id;

    // 1. Cleaner SMS
    let cleanerMessage: string;
    if (isBrandNewShift) {
        cleanerMessage = `Hi ${newCleaner.name}, you have been assigned a new shift at ${shift.address} (${shift.district}) ${timeRange}. Access: ${shift.keyInfo}.`;
    } else if (isSameAsExpected) {
        cleanerMessage = `Hi ${newCleaner.name}, your shift at ${shift.address} (${shift.district}) ${timeRange} has been re-confirmed on your schedule. Access: ${shift.keyInfo}.`;
    } else {
        cleanerMessage = `Hi ${newCleaner.name}, you are assigned to cover ${expectedCleanerName}'s shift at ${shift.address} (${shift.district}) ${timeRange}. Access: ${shift.keyInfo}.`;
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

    // 2. Customer SMS: only notify when the arriving cleaner changes
    if (!isSameAsExpected) {
        const customerMessage = isBrandNewShift
            ? `Hi ${shift.customerName}, your cleaning shift is confirmed. ${newCleaner.name} will arrive as scheduled at ${startTime}.`
            : `Hi ${shift.customerName}, schedule update: ${expectedCleanerName} is unavailable today, so our cleaner ${newCleaner.name} will arrive as scheduled at ${startTime}.`;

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