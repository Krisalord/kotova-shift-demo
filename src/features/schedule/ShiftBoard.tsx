import type { Cleaner, Shift } from '../../shared/types';
import { type Lang, t } from '../../i18n';
import { UncoveredShiftsBanner } from './UncoveredShiftsBanner';
import { CleanerCard } from './CleanerCard';

interface ShiftBoardProps {
  cleaners: Cleaner[];
  shifts: Shift[];
  lang?: Lang;
  onToggleSick: (cleanerId: string) => void;
  onFindSubstitute: (shift: Shift) => void;
  onUnassignShift: (shiftId: string) => void;
  onDeleteShift: (shiftId: string) => void;
  onPreviewAutoAssign?: () => void;
}

export function ShiftBoard({
  cleaners,
  shifts,
  lang = 'en',
  onToggleSick,
  onFindSubstitute,
  onUnassignShift,
  onDeleteShift,
  onPreviewAutoAssign,
}: ShiftBoardProps) {
  const uncoveredShifts = shifts
    .filter((s) => s.status === 'NEEDS_COVER')
    .sort((a, b) => a.startMinutes - b.startMinutes);

  const getCleanerName = (id: string) =>
    cleaners.find((c) => c.id === id)?.name ?? t(lang, 'cleaner.unknown');

  return (
    <div className="space-y-6">
      <UncoveredShiftsBanner
        shifts={uncoveredShifts}
        cleaners={cleaners}
        lang={lang}
        getCleanerName={getCleanerName}
        onFindSubstitute={onFindSubstitute}
        onDeleteShift={onDeleteShift}
        onPreviewAutoAssign={onPreviewAutoAssign}
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cleaners.map((cleaner) => {
          const cleanerShifts = shifts
            .filter(
              (s) =>
                s.assignedCleanerId === cleaner.id && s.status !== 'NEEDS_COVER',
            )
            .sort((a, b) => a.startMinutes - b.startMinutes);

          return (
            <CleanerCard
              key={cleaner.id}
              cleaner={cleaner}
              shifts={cleanerShifts}
              allCleaners={cleaners}
              lang={lang}
              onToggleSick={onToggleSick}
              onUnassignShift={onUnassignShift}
              onDeleteShift={onDeleteShift}
            />
          );
        })}
      </section>
    </div>
  );
}