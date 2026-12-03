import {
  Car,
  Clock,
  Dog,
  KeyRound,
  MapPin,
  Trash2,
  UserMinus,
} from 'lucide-react';
import type { CleanerStatus, Shift } from '../../shared/types';
import {
  OFFICE_KEY_DETOUR_MINUTES,
  calculateKeyPickupDetour,
  formatMinutes,
} from '../../shared/travelMatrix';
import { type Lang, t, translateKeyLocationBadge } from '../../i18n';

interface ShiftCardProps {
  shift: Shift;
  expectedCleanerStatus?: CleanerStatus;
  lang?: Lang;
  onUnassignShift: (shiftId: string) => void;
  onDeleteShift: (shiftId: string) => void;
}

export function ShiftCard({
  shift,
  expectedCleanerStatus,
  lang = 'en',
  onUnassignShift,
  onDeleteShift,
}: ShiftCardProps) {
  const isCompleted = shift.status === 'COMPLETED';
  const isInProgress = shift.status === 'IN_PROGRESS';
  const isLocked = isCompleted || isInProgress;

  const { keyDetourMinutes } = calculateKeyPickupDetour(
    shift.keyLocation,
    expectedCleanerStatus,
    OFFICE_KEY_DETOUR_MINUTES,
  );

  const leftEdgeClass =
    shift.status === 'NEEDS_COVER'
      ? 'border-l-[var(--status-danger)]'
      : keyDetourMinutes > 0
        ? 'border-l-[var(--status-warn)]'
        : isInProgress
          ? 'border-l-[var(--brand-primary)]'
          : 'border-l-[var(--status-ok)]';

  return (
    <div
      className={`rounded-lg border border-[var(--border-subtle)] border-l-[3px] ${leftEdgeClass} bg-[var(--bg-elevated)] p-3 text-sm ${
        isCompleted ? 'opacity-70' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate font-medium text-[var(--text-primary)]">
          {shift.customerName}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--text-secondary)] tabular-nums">
          <Clock className="h-3 w-3" />
          {formatMinutes(shift.startMinutes)}–{formatMinutes(shift.endMinutes)}
        </span>
      </div>

      <p className="mt-1 flex items-center gap-1 text-xs text-[var(--text-secondary)]">
        <MapPin className="h-3 w-3 shrink-0" />
        <span className="min-w-0 break-words">
          {shift.address}, {shift.district}
        </span>
      </p>

      {shift.notes && (
        <p className="mt-1.5 text-xs italic text-[var(--text-muted)]">
          "{shift.notes}"
        </p>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[var(--text-secondary)]">
            <KeyRound className="h-3 w-3 shrink-0" />
            <span>{translateKeyLocationBadge(lang, shift.keyLocation)}</span>
          </span>
          {keyDetourMinutes > 0 && (
            <span className="inline-flex items-center rounded border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-1.5 py-0.5 font-medium text-[var(--status-warn-text)] tabular-nums">
              {t(lang, 'shift.keyDetourPill', { minutes: keyDetourMinutes })}
            </span>
          )}
          {shift.status === 'COMPLETED' && (
            <span className="rounded border border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] px-1.5 py-0.5 font-medium text-[var(--status-ok-text)]">
              {t(lang, 'shift.completed')}
            </span>
          )}
          {shift.status === 'IN_PROGRESS' && (
            <span className="rounded border border-[var(--brand-soft-border)] bg-[var(--brand-soft-bg)] px-1.5 py-0.5 font-medium text-[var(--brand-soft-text)]">
              {t(lang, 'shift.inProgress')}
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

        {!isLocked && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onUnassignShift(shift.id)}
              title={t(lang, 'shift.unassignTitle')}
              aria-label={t(lang, 'shift.unassignTitle')}
              className="cursor-pointer rounded p-1 text-[var(--text-muted)] transition hover:bg-[var(--status-warn-bg)] hover:text-[var(--status-warn-text)]"
            >
              <UserMinus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteShift(shift.id)}
              title={t(lang, 'shift.deleteTitle')}
              aria-label={t(lang, 'shift.deleteTitle')}
              className="cursor-pointer rounded p-1 text-[var(--text-muted)] transition hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-text)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}