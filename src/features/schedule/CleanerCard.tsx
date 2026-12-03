import { Clock, UserCheck, UserX } from 'lucide-react';
import type { Cleaner, Shift } from '../../shared/types';
import { type Lang, t } from '../../i18n';
import { ShiftCard } from './ShiftCard';

const DAILY_CAP_HOURS = 7.5;
const DAILY_CAP_MINUTES = DAILY_CAP_HOURS * 60;

interface CleanerCardProps {
  cleaner: Cleaner;
  shifts: Shift[];
  allCleaners?: Cleaner[];
  lang?: Lang;
  onToggleSick: (cleanerId: string) => void;
  onUnassignShift: (shiftId: string) => void;
  onDeleteShift: (shiftId: string) => void;
}

function formatHoursValue(minutes: number): string {
  const hours = Math.round((minutes / 60) * 10) / 10;
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
}

export function CleanerCard({
  cleaner,
  shifts,
  allCleaners = [],
  lang = 'en',
  onToggleSick,
  onUnassignShift,
  onDeleteShift,
}: CleanerCardProps) {
  const isSick = cleaner.status === 'SICK';

  const totalMinutes = shifts.reduce(
    (sum, s) => sum + (s.endMinutes - s.startMinutes),
    0,
  );
  const exceedsDailyCap = totalMinutes > DAILY_CAP_MINUTES;
  const workloadPercent = Math.min(
    100,
    Math.round((totalMinutes / DAILY_CAP_MINUTES) * 100),
  );

  return (
    <div
      className={`flex flex-col rounded-xl border bg-[var(--bg-surface)] p-4 shadow-xs ${
        isSick
          ? 'border-[var(--status-danger-border)]'
          : 'border-[var(--border-subtle)]'
      }`}
    >
      <div className="mb-3 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-[var(--text-primary)]">
                {cleaner.name}
              </h3>
              <span
                className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
                  isSick
                    ? 'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]'
                    : 'border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] text-[var(--status-ok-text)]'
                }`}
              >
                {isSick
                  ? t(lang, 'cleaner.sick')
                  : t(lang, 'cleaner.available')}
              </span>
            </div>

            <div className="mt-1 flex flex-wrap gap-2 text-xs text-[var(--text-secondary)]">
              {cleaner.hasPetAllergy && (
                <span className="text-[var(--status-warn-text)]">
                  {t(lang, 'cleaner.petAllergy')}
                </span>
              )}
              {cleaner.hasCar && <span>{t(lang, 'cleaner.hasCar')}</span>}
              {!cleaner.hasPetAllergy && !cleaner.hasCar && (
                <span>{t(lang, 'cleaner.publicTransit')}</span>
              )}
            </div>
          </div>

          <button
            onClick={() => onToggleSick(cleaner.id)}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              isSick
                ? 'border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] text-[var(--status-ok-text)] hover:opacity-90'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--status-danger-border)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-text)]'
            }`}
          >
            {isSick ? (
              <>
                <UserCheck className="h-3.5 w-3.5" />{' '}
                {t(lang, 'cleaner.markAvailable')}
              </>
            ) : (
              <>
                <UserX className="h-3.5 w-3.5" /> {t(lang, 'cleaner.markSick')}
              </>
            )}
          </button>
        </div>

        {/* Daily Workload Progress Bar */}
        <div className="mt-2.5 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
              <Clock className="h-3 w-3" />
              {t(lang, 'scoring.workloadBalance')}
            </span>
            <span
              title={t(lang, 'kpi.dailyCapTarget')}
              className={`font-semibold tabular-nums ${
                exceedsDailyCap
                  ? 'text-[var(--status-warn-text)]'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {t(lang, 'cleaner.dailyHoursRatio', {
                hours: formatHoursValue(totalMinutes),
                cap: DAILY_CAP_HOURS,
              })}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] ring-1 ring-[var(--border-subtle)]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${workloadPercent}%`,
                backgroundColor: exceedsDailyCap
                  ? 'var(--status-warn)'
                  : totalMinutes === 0
                    ? 'transparent'
                    : 'var(--brand-primary)',
              }}
            />
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-2.5">
        {shifts.length === 0 ? (
          <p className="py-4 text-center text-sm text-[var(--text-muted)]">
            {isSick
              ? t(lang, 'cleaner.allShiftsUncovered')
              : t(lang, 'cleaner.noAssignedShifts')}
          </p>
        ) : (
          shifts.map((shift) => {
            const expectedCleanerStatus = shift.expectedCleanerId
              ? allCleaners.find((c) => c.id === shift.expectedCleanerId)
                  ?.status
              : undefined;
            return (
              <ShiftCard
                key={shift.id}
                shift={shift}
                expectedCleanerStatus={expectedCleanerStatus}
                lang={lang}
                onUnassignShift={onUnassignShift}
                onDeleteShift={onDeleteShift}
              />
            );
          })
        )}
      </div>
    </div>
  );
}