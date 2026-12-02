import { CheckCircle2, Sparkles, X, XCircle } from 'lucide-react';
import type { Shift, SubstituteEvaluation } from '../../shared/types';
import { formatMinutes } from '../../shared/travelMatrix';

interface SubstituteModalProps {
    shift: Shift;
    evaluations: SubstituteEvaluation[];
    onAssign: (shiftId: string, cleanerId: string) => void;
    onClose: () => void;
}

export function SubstituteModal({
                                    shift,
                                    evaluations,
                                    onAssign,
                                    onClose,
                                }: SubstituteModalProps) {
    const eligible = evaluations.filter((e) => e.eligible);
    const disqualified = evaluations.filter((e) => !e.eligible);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl">
                {/* Header */}
                <div className="flex items-start justify-between border-b border-slate-200 p-5">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900">
                            Select Substitute — {shift.customerName}
                        </h2>
                        <p className="text-sm text-slate-600">
                            {shift.address}, {shift.district} •{' '}
                            {formatMinutes(shift.startMinutes)}–{formatMinutes(shift.endMinutes)}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 space-y-5 overflow-y-auto p-5">
                    {/* Eligible Candidates */}
                    <div>
                        <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                            <Sparkles className="h-4 w-4 text-indigo-600" />
                            Recommended Substitutes ({eligible.length})
                        </h3>

                        {eligible.length === 0 ? (
                            <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                                No eligible substitutes available for this time window and constraints.
                            </p>
                        ) : (
                            <div className="space-y-2.5">
                                {eligible.map((candidate, index) => (
                                    <div
                                        key={candidate.cleanerId}
                                        className={`rounded-xl border p-4 ${
                                            index === 0
                                                ? 'border-indigo-300 bg-indigo-50/40'
                                                : 'border-slate-200 bg-white'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-2">
                                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                                <span className="font-semibold text-slate-900">
                          {candidate.cleanerName}
                        </span>
                                                {index === 0 && (
                                                    <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-medium text-white">
                            Best Match
                          </span>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-slate-800">
                          {candidate.score} pts
                        </span>
                                                <button
                                                    onClick={() => onAssign(shift.id, candidate.cleanerId)}
                                                    className="cursor-pointer rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700"
                                                >
                                                    Assign & Notify
                                                </button>
                                            </div>
                                        </div>

                                        {/* Score Breakdown Tags */}
                                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                                            {candidate.reasons.map((r, i) => (
                                                <span
                                                    key={i}
                                                    className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                                                        r.points > 0
                                                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                                                            : r.points < 0
                                                                ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                                                                : 'bg-slate-100 text-slate-600'
                                                    }`}
                                                >
                          {r.points > 0 ? `+${r.points}` : r.points} {r.label}
                        </span>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Disqualified Cleaners */}
                    {disqualified.length > 0 && (
                        <div>
                            <h3 className="mb-2 text-sm font-semibold text-slate-500">
                                Unavailable / Disqualified ({disqualified.length})
                            </h3>
                            <div className="space-y-2">
                                {disqualified.map((candidate) => (
                                    <div
                                        key={candidate.cleanerId}
                                        className="rounded-lg border border-slate-200 bg-slate-50 p-3 opacity-80"
                                    >
                                        <div className="flex items-center gap-2">
                                            <XCircle className="h-4 w-4 text-red-500" />
                                            <span className="text-sm font-medium text-slate-700">
                        {candidate.cleanerName}
                      </span>
                                        </div>
                                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                                            {candidate.disqualificationReasons.map((reason, i) => (
                                                <span
                                                    key={i}
                                                    className="rounded bg-red-50 px-2 py-0.5 text-xs text-red-700 ring-1 ring-red-200"
                                                >
                          {reason}
                        </span>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}