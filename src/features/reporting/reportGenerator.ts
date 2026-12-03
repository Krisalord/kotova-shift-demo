import type { AppState } from '../../shared/types';
import { formatMinutes } from '../../shared/travelMatrix';
import { type Lang, t } from '../../i18n';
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

export function generateShiftBriefing(
  state: AppState,
  lang: Lang = 'en',
): ShiftBriefingReport {
  const snap = buildOperationalSnapshot(state);
  const hasUncovered = snap.uncoveredShifts.length > 0;

  const headline = hasUncovered
    ? t(lang, 'report.headlineUncovered', { count: snap.uncoveredShifts.length })
    : t(lang, 'report.headlineAllCovered');

  const sickSummary =
    snap.sickCleaners.length > 0
      ? t(lang, 'report.sickSummaryActive', {
          cleaners: snap.sickCleaners.join(', '),
        })
      : t(lang, 'report.sickSummaryNone');

  const executiveSummary = t(lang, 'report.executiveSummary', {
    covered: snap.coveredShiftsCount,
    total: snap.totalShifts,
    hours: snap.totalScheduledHours,
    available: snap.availableCleaners,
    totalCleaners: snap.totalCleaners,
    sickSummary,
  });

  const coverageActions =
    snap.assignmentNotifications.length > 0
      ? snap.assignmentNotifications.map((a) => `[${a.timestamp}] ${a.summary}`)
      : [t(lang, 'report.noCoverageActions')];

  const operationalRisks = hasUncovered
    ? snap.uncoveredShifts.map((u) => {
        const origin = u.expectedCleaner
          ? t(lang, 'report.originExpected', { cleaner: u.expectedCleaner })
          : t(lang, 'report.originNewUnassigned');
        return t(lang, 'report.uncoveredRiskItem', {
          customer: u.customer,
          district: u.district,
          time: u.time,
          origin,
        });
      })
    : [t(lang, 'report.noRisks')];

  const recommendations = hasUncovered
    ? [t(lang, 'report.recUncovered')]
    : [t(lang, 'report.recAllCovered')];

  return {
    generatedAt: getCurrentTimeStamp(),
    headline,
    executiveSummary,
    coverageActions,
    operationalRisks,
    recommendations,
  };
}