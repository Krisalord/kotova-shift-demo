import { AlertTriangle, Car, Dog, MapPin, Trash2 } from 'lucide-react';
import type { Shift } from '../../shared/types';
import { formatMinutes } from '../../shared/travelMatrix';

interface UncoveredShiftsBannerProps {
    shifts: Shift[];
    getCleanerName: (id: string) => string;
    onFindSubstitute: (shift: Shift) => void;
    onDeleteShift: (shiftId: string) => void;
}

export function UncoveredShiftsBanner({
                                          shifts,
                                          getCleanerName,
                                          onFindSubstitute,
                                          onDeleteShift,
                                      }: UncoveredShiftsBannerProps) {
    if (shifts.length === 0) return null;

    return (
        <section className="rounded-xl border-2 border-red-200 bg-red-50/70 p-4">
            <div className="mb-3 flex items-center gap-2 text-red-800">
                <AlertTriangle className="h-5 w-5" />
                <h2 className="font-semibold">Needs Cover ({shifts.length})</h2>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
                {shifts.map((shift) => (
                    <div
                        key={shift.id}
                        className="flex flex-col justify-between rounded-lg border border-red-200 bg-white p-4 shadow-sm"
                    >
                        <div>
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="font-semibold text-slate-900">
                                        {shift.customerName}
                                    </p>
                                    <p className="flex items-center gap-1 text-sm text-slate-600">
                                        <MapPin className="h-3.5 w-3.5" />
                                        {shift.address}, {shift.district}
                                    </p>
                                </div>
                                <span className="rounded-md bg-red-100 px-2 py-1 text-xs font-semibold text-red-700">
                  {formatMinutes(shift.startMinutes)}–
                                    {formatMinutes(shift.endMinutes)}
                </span>
                            </div>

                            <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-600">
                <span>
                  {shift.expectedCleanerId
                      ? `Expected: ${getCleanerName(shift.expectedCleanerId)}`
                      : 'New unassigned shift'}
                </span>
                                {shift.hasPets && (
                                    <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">
                    <Dog className="h-3 w-3" /> Pets
                  </span>
                                )}
                                {shift.requiresCar && (
                                    <span className="inline-flex items-center gap-1 rounded bg-blue-100 px-1.5 py-0.5 text-blue-800">
                    <Car className="h-3 w-3" /> Car required
                  </span>
                                )}
                            </div>
                        </div>

                        <div className="mt-4 flex items-center gap-2">
                            <button
                                onClick={() => onFindSubstitute(shift)}
                                className="flex-1 cursor-pointer rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700"
                            >
                                Find Ranked Substitute
                            </button>
                            <button
                                onClick={() => onDeleteShift(shift.id)}
                                title="Cancel & delete shift"
                                className="cursor-pointer rounded-lg border border-slate-200 p-2 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}