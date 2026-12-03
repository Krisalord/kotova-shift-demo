import { ArrowRight, CheckCircle2, RefreshCw, Sparkles, X, XCircle } from 'lucide-react';
import type {
  DispatchStrategyPreset,
  Shift,
  SubstituteEvaluation,
  TwoStepSwapOption,
} from '../../shared/types';
import { formatMinutes } from '../../shared/travelMatrix';
import { SCORING_PRESETS } from './substituteEngine';

interface SubstituteModalProps {
  shift: Shift;
  evaluations: SubstituteEvaluation[];
  twoStepSwaps?: TwoStepSwapOption[];
  strategyPreset?: DispatchStrategyPreset;
  onChangeStrategyPreset?: (preset: DispatchStrategyPreset) => void;
  onAssign: (shiftId: string, cleanerId: string) => void;
  onExecuteTwoStepSwap?: (swapOption: TwoStepSwapOption) => void;
  onClose: () => void;
}

const PRESET_OPTIONS: {
  id: DispatchStrategyPreset;
  label: string;
}[] = [
  { id: 'BALANCED', label: 'Balanced' },
  { id: 'FASTEST_ARRIVAL', label: 'Fastest Arrival' },
  { id: 'CUSTOMER_CONTINUITY', label: 'Customer Continuity' },
];

export function SubstituteModal({
  shift,
  evaluations,
  twoStepSwaps = [],
  strategyPreset = 'BALANCED',
  onChangeStrategyPreset,
  onAssign,
  onExecuteTwoStepSwap,
  onClose,
}: SubstituteModalProps) {
  const eligible = evaluations.filter((e) => e.eligible);
  const disqualified = evaluations.filter((e) => !e.eligible);
  const activeWeights = SCORING_PRESETS[strategyPreset];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 p-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Select Substitute — {shift.customerName}
            </h2>
            <p className="text-sm text-slate-600 tabular-nums">
              {shift.address}, {shift.district} •{' '}
              {formatMinutes(shift.startMinutes)}–
              {formatMinutes(shift.endMinutes)}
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
          {onChangeStrategyPreset && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
                  Dispatch Strategy
                </span>
                <span className="text-xs text-slate-500 tabular-nums">
                  Prox {activeWeights.proximity}% • Cont{' '}
                  {activeWeights.continuity}% • Key {activeWeights.keyReadiness}
                  % • Load {activeWeights.workloadBalance}%
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PRESET_OPTIONS.map((preset) => {
                  const active = strategyPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChangeStrategyPreset(preset.id)}
                      className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Eligible Candidates */}
          <div>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Recommended Substitutes ({eligible.length})
            </h3>

            {eligible.length === 0 ? (
              <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                No direct eligible substitutes available for this time window
                and constraints.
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
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <span className="font-semibold text-slate-900">
                          {candidate.cleanerName}
                        </span>
                        {index === 0 && (
                          <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-medium text-white">
                            Best Match
                          </span>
                        )}
                        {candidate.requiresKeyPickup && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 tabular-nums">
                            Key safe +{candidate.keyDetourMinutes}m
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-slate-800 tabular-nums">
                          {candidate.score} / 100
                        </span>
                        <button
                          onClick={() => onAssign(shift.id, candidate.cleanerId)}
                          className="cursor-pointer rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700"
                        >
                          Assign & Notify
                        </button>
                      </div>
                    </div>

                    {/* Weighted Breakdown */}
                    <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-xs sm:grid-cols-4">
                      <div className="rounded-md bg-slate-100/80 px-2 py-1 text-slate-700 tabular-nums">
                        Prox: {candidate.scoreBreakdown.proximity.points}/
                        {candidate.scoreBreakdown.proximity.weight}
                      </div>
                      <div className="rounded-md bg-slate-100/80 px-2 py-1 text-slate-700 tabular-nums">
                        Cont: {candidate.scoreBreakdown.continuity.points}/
                        {candidate.scoreBreakdown.continuity.weight}
                      </div>
                      <div className="rounded-md bg-slate-100/80 px-2 py-1 text-slate-700 tabular-nums">
                        Key: {candidate.scoreBreakdown.keyReadiness.points}/
                        {candidate.scoreBreakdown.keyReadiness.weight}
                      </div>
                      <div className="rounded-md bg-slate-100/80 px-2 py-1 text-slate-700 tabular-nums">
                        Load: {candidate.scoreBreakdown.workloadBalance.points}/
                        {candidate.scoreBreakdown.workloadBalance.weight}
                      </div>
                    </div>

                    {/* Score Reason Tags */}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {candidate.reasons.map((r, i) => (
                        <span
                          key={i}
                          className={`rounded-md px-2 py-0.5 text-xs font-medium tabular-nums ${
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

          {/* 1-Hop Domino Swap Options */}
          {eligible.length === 0 && twoStepSwaps.length > 0 && (
            <div>
              <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                <RefreshCw className="h-4 w-4 text-indigo-600" />
                2-Step Domino Swap Options ({twoStepSwaps.length})
              </h3>
              <div className="space-y-2.5">
                {twoStepSwaps.map((swap, index) => (
                  <div
                    key={swap.id}
                    className={`rounded-xl border p-4 ${
                      index === 0
                        ? 'border-indigo-300 bg-indigo-50/40'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {swap.leg2.toCleanerName} covers {shift.customerName}
                        </span>
                        {swap.requiresKeyPickup && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 tabular-nums">
                            Key safe +{swap.totalKeyDetourMinutes}m
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-slate-800 tabular-nums">
                          {swap.combinedScore} / 100
                        </span>
                        {onExecuteTwoStepSwap && (
                          <button
                            type="button"
                            onClick={() => onExecuteTwoStepSwap(swap)}
                            className="cursor-pointer rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700"
                          >
                            Execute 2-Step Swap
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                      <div className="flex flex-wrap items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 ring-1 ring-slate-200 tabular-nums">
                        <span className="font-semibold text-indigo-700">
                          Step 1:
                        </span>
                        <span>
                          Move {swap.leg1.shiftCustomerName} (
                          {formatMinutes(swap.leg1.startMinutes)}–
                          {formatMinutes(swap.leg1.endMinutes)},{' '}
                          {swap.leg1.shiftDistrict})
                        </span>
                        <span>{swap.leg1.fromCleanerName}</span>
                        <ArrowRight className="h-3 w-3 text-slate-400" />
                        <span className="font-medium text-slate-900">
                          {swap.leg1.toCleanerName}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 ring-1 ring-slate-200 tabular-nums">
                        <span className="font-semibold text-indigo-700">
                          Step 2:
                        </span>
                        <span>
                          Assign {swap.leg2.shiftCustomerName} (
                          {formatMinutes(swap.leg2.startMinutes)}–
                          {formatMinutes(swap.leg2.endMinutes)},{' '}
                          {swap.leg2.shiftDistrict})
                        </span>
                        <ArrowRight className="h-3 w-3 text-slate-400" />
                        <span className="font-medium text-slate-900">
                          {swap.leg2.toCleanerName}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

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