import type { AppState, CleanerStatus, Shift } from '../../shared/types';
import {
    buildReassignmentNotifications,
    buildSickLeaveLog,
    buildSystemLog,
} from '../integrations/notificationBuilder';

const findCleaner = (state: AppState, id: string | null) =>
    id ? state.cleaners.find((c) => c.id === id) : undefined;

const findShift = (state: AppState, id: string) =>
    state.shifts.find((s) => s.id === id);

const isShiftLocked = (shift: Shift): boolean =>
    shift.status === 'COMPLETED' || shift.status === 'IN_PROGRESS';

const updateShiftById = (
    shifts: Shift[],
    shiftId: string,
    patch: Partial<Shift>
): Shift[] =>
    shifts.map((s) => (s.id === shiftId ? { ...s, ...patch } : s));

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
            c.id === cleanerId ? { ...c, status: nextStatus } : c
        ),
        shifts,
        logs: [log, ...state.logs],
    };
}

export function assignSubstitute(
    state: AppState,
    shiftId: string,
    cleanerId: string
): AppState {
    const shift = findShift(state, shiftId);
    const newCleaner = findCleaner(state, cleanerId);
    if (!shift || !newCleaner) return state;

    const expectedName = findCleaner(state, shift.expectedCleanerId)?.name ?? null;
    const notifications = buildReassignmentNotifications(shift, newCleaner, expectedName);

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

export function createShift(state: AppState, newShift: Shift): AppState {
    const assignedCleaner = findCleaner(state, newShift.assignedCleanerId);

    const newLogs = assignedCleaner
        ? buildReassignmentNotifications(
            { ...newShift, expectedCleanerId: null },
            assignedCleaner,
            null
        )
        : [
            buildSystemLog(
                `New shift created for ${newShift.customerName} (${newShift.district}) and placed in NEEDS_COVER.`,
                `create-${newShift.id}`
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
        `unassign-${shift.id}`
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
        `delete-${shift.id}`
    );

    return {
        ...state,
        shifts: state.shifts.filter((s) => s.id !== shiftId),
        logs: [log, ...state.logs],
    };
}