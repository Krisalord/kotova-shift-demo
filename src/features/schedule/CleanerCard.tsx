import { Clock, UserCheck, UserX } from 'lucide-react';
import type { Cleaner, Shift } from '../../shared/types';
import { ShiftCard } from './ShiftCard';

const DAILY_CAP_HOURS = 7.5;

interface CleanerCardProps {
    cleaner: Cleaner;
    shifts: Shift[];
    onToggleSick: (cleanerId: string) => void;
    onUnassignShift: (shiftId: string) => void;
    onDeleteShift: (shiftId: string) => void;
}

function formatHours(minutes: number): string {
    const hours = Math.round((minutes / 60) * 10) / 10;
    return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
}

export function CleanerCard({
                                cleaner,
                                shifts,
                                onToggleSick,
                                onUnassignShift,
                                onDeleteShift,
                            }: CleanerCardProps) {
    const isSick = cleaner.status === 'SICK';

    const totalMinutes = shifts.reduce(
        (sum, s) => sum + (s.endMinutes - s.startMinutes),
        0
    );
    const exceedsDailyCap = totalMinutes > DAILY_CAP_HOURS * 60;

    return (
        <div
            className={`flex flex-col rounded-xl border bg-white p-4 shadow-sm ${
                isSick ? 'border-red-300 bg-red-50/30' : 'border-slate-200'
            }`}
        >
            <div className="mb-3 flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-slate-900">{cleaner.name}</h3>
                        <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                isSick
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-emerald-100 text-emerald-700'
                            }`}
                        >
              {isSick ? 'Sick' : 'Available'}
            </span>
                        <span
                            title="Daily scheduled hours against 7.5h sustainable workload target"
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                                exceedsDailyCap
                                    ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300'
                                    : 'bg-slate-100 text-slate-700'
                            }`}
                        >
              <Clock className="h-3 w-3" />
                            {formatHours(totalMinutes)} / {DAILY_CAP_HOURS}h
            </span>
                    </div>

                    <div className="mt-1 flex gap-2 text-xs text-slate-500">
                        {cleaner.hasPetAllergy && (
                            <span className="text-amber-700">Pet allergy</span>
                        )}
                        {cleaner.hasCar && <span>Has car</span>}
                        {!cleaner.hasPetAllergy && !cleaner.hasCar && (
                            <span>Public transit</span>
                        )}
                    </div>
                </div>

                <button
                    onClick={() => onToggleSick(cleaner.id)}
                    className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                        isSick
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-700 hover:bg-red-100 hover:text-red-700'
                    }`}
                >
                    {isSick ? (
                        <>
                            <UserCheck className="h-3.5 w-3.5" /> Mark Available
                        </>
                    ) : (
                        <>
                            <UserX className="h-3.5 w-3.5" /> Mark Sick
                        </>
                    )}
                </button>
            </div>

            <div className="flex-1 space-y-2.5">
                {shifts.length === 0 ? (
                    <p className="py-4 text-center text-sm text-slate-400">
                        {isSick ? 'All shifts moved to Needs Cover' : 'No assigned shifts'}
                    </p>
                ) : (
                    shifts.map((shift) => (
                        <ShiftCard
                            key={shift.id}
                            shift={shift}
                            onUnassignShift={onUnassignShift}
                            onDeleteShift={onDeleteShift}
                        />
                    ))
                )}
            </div>
        </div>
    );
}