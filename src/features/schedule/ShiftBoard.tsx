import type { Cleaner, Shift } from '../../shared/types';
import { UncoveredShiftsBanner } from './UncoveredShiftsBanner';
import { CleanerCard } from './CleanerCard';

interface ShiftBoardProps {
    cleaners: Cleaner[];
    shifts: Shift[];
    onToggleSick: (cleanerId: string) => void;
    onFindSubstitute: (shift: Shift) => void;
    onUnassignShift: (shiftId: string) => void;
    onDeleteShift: (shiftId: string) => void;
}

export function ShiftBoard({
                               cleaners,
                               shifts,
                               onToggleSick,
                               onFindSubstitute,
                               onUnassignShift,
                               onDeleteShift,
                           }: ShiftBoardProps) {
    const uncoveredShifts = shifts
        .filter((s) => s.status === 'NEEDS_COVER')
        .sort((a, b) => a.startMinutes - b.startMinutes);

    const getCleanerName = (id: string) =>
        cleaners.find((c) => c.id === id)?.name ?? 'Unknown';

    return (
        <div className="space-y-6">
            <UncoveredShiftsBanner
                shifts={uncoveredShifts}
                getCleanerName={getCleanerName}
                onFindSubstitute={onFindSubstitute}
                onDeleteShift={onDeleteShift}
            />

            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {cleaners.map((cleaner) => {
                    const cleanerShifts = shifts
                        .filter(
                            (s) =>
                                s.assignedCleanerId === cleaner.id && s.status !== 'NEEDS_COVER'
                        )
                        .sort((a, b) => a.startMinutes - b.startMinutes);

                    return (
                        <CleanerCard
                            key={cleaner.id}
                            cleaner={cleaner}
                            shifts={cleanerShifts}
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