import type { AppState } from '../../shared/types';
import { formatMinutes } from '../../shared/travelMatrix';
import { getCurrentTimeStamp } from '../integrations/notificationBuilder';

export interface ShiftBriefingReport {
    generatedAt: string;
    headline: string;
    executiveSummary: string;
    coverageActions: string[];
    operationalRisks: string[];
    recommendations: string[];
}

export function buildOperationalSnapshot(state: AppState) {
    const getCleanerName = (id: string | null): string | null =>
        id ? (state.cleaners.find((c) => c.id === id)?.name ?? null) : null;

    const sickCleaners = state.cleaners
        .filter((c) => c.status === 'SICK')
        .map((c) => c.name);

    const uncoveredShifts = state.shifts
        .filter((s) => s.status === 'NEEDS_COVER')
        .map((s) => ({
            customer: s.customerName,
            district: s.district,
            time: `${formatMinutes(s.startMinutes)}–${formatMinutes(s.endMinutes)}`,
            expectedCleaner: getCleanerName(s.expectedCleanerId),
        }));

    const assignmentNotifications = state.logs
        .filter((l) => l.channel === 'SMS_CLEANER')
        .map((l) => ({
            timestamp: l.timestamp,
            cleaner: l.recipient,
            summary: l.message,
        }));

    const totalScheduledMinutes = state.shifts
        .filter((s) => s.status !== 'NEEDS_COVER')
        .reduce((sum, s) => sum + (s.endMinutes - s.startMinutes), 0);

    return {
        date: new Date().toISOString().slice(0, 10),
        totalShifts: state.shifts.length,
        coveredShiftsCount: state.shifts.length - uncoveredShifts.length,
        totalScheduledHours: Math.round((totalScheduledMinutes / 60) * 10) / 10,
        availableCleaners: state.cleaners.length - sickCleaners.length,
        totalCleaners: state.cleaners.length,
        sickCleaners,
        uncoveredShifts,
        assignmentNotifications,
    };
}

export function generateShiftBriefing(state: AppState): ShiftBriefingReport {
    const snap = buildOperationalSnapshot(state);
    const hasUncovered = snap.uncoveredShifts.length > 0;

    const headline = hasUncovered
        ? `Action Required: ${snap.uncoveredShifts.length} Shift(s) Awaiting Substitute Coverage`
        : 'All Scheduled Shifts Covered — Normal Operations';

    const sickSummary =
        snap.sickCleaners.length > 0
            ? `Sick leave recorded for ${snap.sickCleaners.join(', ')}.`
            : 'No active sick leaves reported.';

    const executiveSummary = `${snap.coveredShiftsCount} of ${snap.totalShifts} shifts (${snap.totalScheduledHours}h) are currently staffed across ${snap.availableCleaners}/${snap.totalCleaners} available cleaners. ${sickSummary}`;

    const coverageActions =
        snap.assignmentNotifications.length > 0
            ? snap.assignmentNotifications.map((a) => `[${a.timestamp}] ${a.summary}`)
            : ['All active shifts remain on their initial daily schedule.'];

    const operationalRisks = hasUncovered
        ? snap.uncoveredShifts.map((u) => {
            const origin = u.expectedCleaner
                ? `previously expected ${u.expectedCleaner}`
                : 'new unassigned shift';
            return `Uncovered shift: ${u.customer} in ${u.district} (${u.time}) — ${origin}.`;
        })
        : ['No uncovered shifts or staffing bottlenecks detected.'];

    const recommendations = hasUncovered
        ? [
            'Run the Ranked Substitute Matcher on uncovered shifts to assign the highest-scoring eligible cleaner.',
        ]
        : [
            'Monitor in-progress morning shifts and verify afternoon key-handover instructions.',
        ];

    return {
        generatedAt: getCurrentTimeStamp(),
        headline,
        executiveSummary,
        coverageActions,
        operationalRisks,
        recommendations,
    };
}