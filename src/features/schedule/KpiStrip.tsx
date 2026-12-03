import { AlertTriangle, CalendarCheck, Users } from 'lucide-react';
import type { Cleaner, Shift } from '../../shared/types';
import { type Lang, t } from '../../i18n';

interface KpiStripProps {
  cleaners: Cleaner[];
  shifts: Shift[];
  lang?: Lang;
}

export function KpiStrip({ cleaners, shifts, lang = 'en' }: KpiStripProps) {
  const needsCoverCount = shifts.filter(
    (s) => s.status === 'NEEDS_COVER',
  ).length;
  const availableCleaners = cleaners.filter(
    (c) => c.status === 'AVAILABLE',
  ).length;

  return (
    <section className="grid gap-3 sm:grid-cols-3">
      <div className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs">
        <div className="rounded-lg bg-[var(--bg-elevated)] p-2.5 text-[var(--text-secondary)]">
          <CalendarCheck className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            {t(lang, 'kpi.totalShifts')}
          </p>
          <p className="text-xl font-bold text-[var(--text-primary)] tabular-nums">
            {shifts.length}
          </p>
        </div>
      </div>

      <div
        className={`flex items-center gap-3 rounded-xl border p-4 shadow-xs ${
          needsCoverCount > 0
            ? 'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
        }`}
      >
        <div
          className={`rounded-lg p-2.5 ${
            needsCoverCount > 0
              ? 'bg-[var(--bg-surface)] text-[var(--status-danger-text)]'
              : 'bg-[var(--status-ok-bg)] text-[var(--status-ok-text)]'
          }`}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            {t(lang, 'kpi.needsCover')}
          </p>
          <p
            className={`text-xl font-bold tabular-nums ${
              needsCoverCount > 0
                ? 'text-[var(--status-danger-text)]'
                : 'text-[var(--status-ok-text)]'
            }`}
          >
            {needsCoverCount}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs">
        <div className="rounded-lg bg-[var(--brand-soft-bg)] p-2.5 text-[var(--brand-soft-text)]">
          <Users className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            {t(lang, 'kpi.activeWorkforce')}
          </p>
          <p className="text-xl font-bold text-[var(--text-primary)] tabular-nums">
            {availableCleaners} / {cleaners.length}
          </p>
        </div>
      </div>
    </section>
  );
}