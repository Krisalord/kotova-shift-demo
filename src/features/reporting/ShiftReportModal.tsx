import {
  AlertTriangle,
  CheckCircle2,
  FileDown,
  FileText,
  Lightbulb,
  X,
} from 'lucide-react';
import type { AppState } from '../../shared/types';
import { type Lang, t } from '../../i18n';
import {
  buildOperationalSnapshot,
  generateShiftBriefing,
} from './reportGenerator';

interface ShiftReportModalProps {
  state: AppState;
  lang?: Lang;
  onClose: () => void;
}

export function ShiftReportModal({
  state,
  lang = 'en',
  onClose,
}: ShiftReportModalProps) {
  const snapshot = buildOperationalSnapshot(state);
  const report = generateShiftBriefing(state, lang);

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      style={{ backgroundColor: 'var(--backdrop)' }}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl">
        {/* Top Modal Controls (Hidden when printing PDF) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 shrink-0 text-[var(--brand-primary)]" />
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)] sm:text-lg">
                {t(lang, 'reportModal.title')}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {t(lang, 'reportModal.subtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-medium text-[var(--text-on-brand)] transition hover:bg-[var(--brand-primary-hover)]"
            >
              <FileDown className="h-3.5 w-3.5" />
              {t(lang, 'reportModal.downloadPdf')}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={t(lang, 'autoAssignModal.cancel')}
              className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable PDF Report Document */}
        <div
          id="printable-shift-report"
          className="flex-1 space-y-5 overflow-y-auto p-4 text-[var(--text-primary)] sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[var(--brand-soft-text)] uppercase">
                {t(lang, 'reportModal.orgHeader')}
              </p>
              <h3 className="mt-1 text-lg font-bold text-[var(--text-primary)] sm:text-xl">
                {report.headline}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
                {t(lang, 'reportModal.generatedMeta', {
                  date: snapshot.date,
                  time: report.generatedAt,
                })}
              </p>
            </div>
          </div>

          {/* Compact Metrics Strip inside Report */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-center sm:grid-cols-3">
            <div>
              <p className="text-xs text-[var(--text-secondary)]">
                {t(lang, 'reportModal.coveredShifts')}
              </p>
              <p className="text-lg font-bold text-[var(--text-primary)] tabular-nums">
                {snapshot.coveredShiftsCount} / {snapshot.totalShifts} (
                {snapshot.totalScheduledHours}h)
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-secondary)]">
                {t(lang, 'kpi.needsCover')}
              </p>
              <p className="text-lg font-bold text-[var(--text-primary)] tabular-nums">
                {snapshot.uncoveredShifts.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-secondary)]">
                {t(lang, 'kpi.activeWorkforce')}
              </p>
              <p className="text-lg font-bold text-[var(--text-primary)] tabular-nums">
                {snapshot.availableCleaners} / {snapshot.totalCleaners}
              </p>
            </div>
          </div>

          {/* Executive Summary */}
          <div>
            <h4 className="text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
              {t(lang, 'reportModal.executiveSummary')}
            </h4>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
              {report.executiveSummary}
            </p>
          </div>

          {/* Coverage & Reassignments */}
          <div>
            <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-ok)]" />
              {t(lang, 'reportModal.coverageLog')}
            </h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
              {report.coverageActions.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>

          {/* Operational Risks */}
          <div>
            <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
              <AlertTriangle className="h-3.5 w-3.5 text-[var(--status-warn)]" />
              {t(lang, 'reportModal.operationalRisks')}
            </h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
              {report.operationalRisks.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>

          {/* Supervisor Recommendations */}
          <div className="rounded-xl border border-[var(--brand-soft-border)] bg-[var(--brand-soft-bg)] p-4">
            <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[var(--brand-soft-text)] uppercase">
              <Lightbulb className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
              {t(lang, 'reportModal.recommendations')}
            </h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-primary)]">
              {report.recommendations.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}