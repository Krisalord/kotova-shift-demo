import {
  AlertTriangle,
  Car,
  Dog,
  KeyRound,
  MapPin,
  Trash2,
} from 'lucide-react';
import type { Cleaner, Shift } from '../../shared/types';
import {
  OFFICE_KEY_DETOUR_MINUTES,
  calculateKeyPickupDetour,
  formatMinutes,
} from '../../shared/travelMatrix';
import { type Lang, t, translateKeyLocationBadge } from '../../i18n';

interface UncoveredShiftsBannerProps {
  shifts: Shift[];
  cleaners?: Cleaner[];
  lang?: Lang;
  getCleanerName: (id: string) => string;
  onFindSubstitute: (shift: Shift) => void;
  onDeleteShift: (shiftId: string) => void;
  onPreviewAutoAssign?: () => void;
}

export function UncoveredShiftsBanner({
  shifts,
  cleaners = [],
  lang = 'en',
  getCleanerName,
  onFindSubstitute,
  onDeleteShift,
  onPreviewAutoAssign,
}: UncoveredShiftsBannerProps) {
  if (shifts.length === 0) return null;

  return (
    <section className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[var(--status-danger-text)]">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <h2 className="font-semibold">
            {t(lang, 'uncovered.title', { count: shifts.length })}
          </h2>
        </div>
        {onPreviewAutoAssign && (
          <button
            type="button"
            onClick={onPreviewAutoAssign}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-medium text-[var(--text-on-brand)] transition hover:bg-[var(--brand-primary-hover)]"
          >
            {t(lang, 'uncovered.autoAssignPreview')}
          </button>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {shifts.map((shift) => {
          const expectedCleaner = shift.expectedCleanerId
            ? cleaners.find((c) => c.id === shift.expectedCleanerId)
            : undefined;
          const { keyDetourMinutes } = calculateKeyPickupDetour(
            shift.keyLocation,
            expectedCleaner?.status,
            OFFICE_KEY_DETOUR_MINUTES,
          );

          return (
            <div
              key={shift.id}
              className="flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] border-l-[3px] border-l-[var(--status-danger)] bg-[var(--bg-surface)] p-4 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {shift.customerName}
                    </p>
                    <p className="flex items-center gap-1 text-sm text-[var(--text-secondary)]">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="min-w-0 break-words">
                        {shift.address}, {shift.district}
                      </span>
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-2 py-1 text-xs font-semibold text-[var(--status-danger-text)] tabular-nums">
                    {formatMinutes(shift.startMinutes)}–
                    {formatMinutes(shift.endMinutes)}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-2 text-xs text-[var(--text-secondary)]">
                  <span>
                    {shift.expectedCleanerId
                      ? t(lang, 'uncovered.expectedCleaner', {
                          name: getCleanerName(shift.expectedCleanerId),
                        })
                      : t(lang, 'uncovered.newUnassigned')}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[var(--text-secondary)]">
                    <KeyRound className="h-3 w-3" />
                    {translateKeyLocationBadge(lang, shift.keyLocation)}
                  </span>
                  {keyDetourMinutes > 0 && (
                    <span className="inline-flex items-center rounded border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-1.5 py-0.5 font-medium text-[var(--status-warn-text)] tabular-nums">
                      {t(lang, 'shift.keyDetourPill', {
                        minutes: keyDetourMinutes,
                      })}
                    </span>
                  )}
                  {shift.hasPets && (
                    <span className="inline-flex items-center gap-1 rounded border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-1.5 py-0.5 text-[var(--status-warn-text)]">
                      <Dog className="h-3 w-3" /> {t(lang, 'shift.pets')}
                    </span>
                  )}
                  {shift.requiresCar && (
                    <span className="inline-flex items-center gap-1 rounded border border-[var(--brand-soft-border)] bg-[var(--brand-soft-bg)] px-1.5 py-0.5 text-[var(--brand-soft-text)]">
                      <Car className="h-3 w-3" /> {t(lang, 'shift.carRequired')}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  onClick={() => onFindSubstitute(shift)}
                  className="flex-1 cursor-pointer rounded-lg bg-[var(--status-danger)] px-3 py-2 text-sm font-medium text-[var(--text-on-brand)] transition hover:opacity-90"
                >
                  {t(lang, 'uncovered.findSubstitute')}
                </button>
                <button
                  onClick={() => onDeleteShift(shift.id)}
                  title={t(lang, 'uncovered.cancelShift')}
                  aria-label={t(lang, 'uncovered.cancelShift')}
                  className="cursor-pointer rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-muted)] transition hover:border-[var(--status-danger-border)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-text)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}