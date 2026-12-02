import {
    Clock,
    Dog,
    KeyRound,
    MapPin,
    Trash2,
    UserMinus,
} from 'lucide-react';
import type { Shift } from '../../shared/types';
import { formatMinutes } from '../../shared/travelMatrix';

interface ShiftCardProps {
    shift: Shift;
    onUnassignShift: (shiftId: string) => void;
    onDeleteShift: (shiftId: string) => void;
}

export function ShiftCard({
                              shift,
                              onUnassignShift,
                              onDeleteShift,
                          }: ShiftCardProps) {
    const isCompleted = shift.status === 'COMPLETED';
    const isLocked =
        shift.status === 'COMPLETED' || shift.status === 'IN_PROGRESS';

    return (
        <div
            className={`rounded-lg border border-slate-200 bg-slate-50/60 p-3 text-sm ${
                isCompleted ? 'opacity-65' : ''
            }`}
        >
            <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-900">{shift.customerName}</span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
          <Clock className="h-3 w-3" />
                    {formatMinutes(shift.startMinutes)}–{formatMinutes(shift.endMinutes)}
        </span>
            </div>

            <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
                <MapPin className="h-3 w-3" />
                {shift.address}, {shift.district}
            </p>

            {shift.notes && (
                <p className="mt-1.5 text-xs italic text-slate-500">"{shift.notes}"</p>
            )}

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 text-slate-600 ring-1 ring-slate-200">
            <KeyRound className="h-3 w-3" /> {shift.keyInfo}
          </span>
                    {shift.status === 'COMPLETED' && (
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-medium text-emerald-700">
              Completed
            </span>
                    )}
                    {shift.status === 'IN_PROGRESS' && (
                        <span className="rounded bg-blue-100 px-1.5 py-0.5 font-medium text-blue-700">
              In Progress
            </span>
                    )}
                    {shift.hasPets && (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">
              <Dog className="h-3 w-3" /> Pets
            </span>
                    )}
                </div>

                {!isLocked && (
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => onUnassignShift(shift.id)}
                            title="Move back to Needs Cover"
                            className="cursor-pointer rounded p-1 text-slate-400 transition hover:bg-amber-100 hover:text-amber-700"
                        >
                            <UserMinus className="h-3.5 w-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => onDeleteShift(shift.id)}
                            title="Delete shift"
                            className="cursor-pointer rounded p-1 text-slate-400 transition hover:bg-red-100 hover:text-red-600"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}