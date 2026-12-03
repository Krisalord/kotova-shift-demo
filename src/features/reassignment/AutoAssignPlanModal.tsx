import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  RefreshCw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AutoAssignPlan,
  DispatchStrategyPreset,
} from '../../shared/types';
import { formatMinutes } from '../../shared/travelMatrix';
import { SCORING_PRESETS } from './substituteEngine';

interface AutoAssignPlanModalProps {
  plan: AutoAssignPlan;
  strategyPreset: DispatchStrategyPreset;
  onChangeStrategyPreset: (preset: DispatchStrategyPreset) => void;
  onConfirm: () => void;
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

export function AutoAssignPlanModal({
  plan,
  strategyPreset,
  onChangeStrategyPreset,
  onConfirm,
  onClose,
}: AutoAssignPlanModalProps) {
  const activeWeights = SCORING_PRESETS[strategyPreset];
  const { summary } = plan;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 p-5">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <Sparkles className="h-5 w-5 text-indigo-600" />
              Auto-Assign Dry-Run Plan
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Constraint-first simulation across {summary.totalUncovered}{' '}
              uncovered shift(s). Review before applying.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
                Dispatch Strategy
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                Prox {activeWeights.proximity}% • Cont{' '}
                {activeWeights.continuity}% • Key {activeWeights.keyReadiness}%
                • Load {activeWeights.workloadBalance}%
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

          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-emerald-900 tabular-nums">
              <div className="text-slate-600">Direct Covers</div>
              <div className="mt-0.5 text-base font-bold">
                {summary.directMovesCount}
              </div>
            </div>
            <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-2.5 text-indigo-900 tabular-nums">
              <div className="text-slate-600">2-Step Swaps</div>
              <div className="mt-0.5 text-base font-bold">
                {summary.twoStepSwapsCount}
              </div>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-amber-900 tabular-nums">
              <div className="text-slate-600">Key Detours</div>
              <div className="mt-0.5 text-base font-bold">
                +{summary.totalKeyDetourMinutes}m
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-slate-900 tabular-nums">
              <div className="text-slate-600">Queued SMS</div>
              <div className="mt-0.5 text-base font-bold">
                {summary.queuedSmsCount}
              </div>
            </div>
          </div>

          {plan.steps.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Proposed Assignments ({plan.steps.length})
              </h3>
              {plan.steps.map((step, index) => {
                if (step.kind === 'DIRECT') {
                  return (
                    <div
                      key={step.shiftId}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <span className="font-semibold text-slate-900">
                            {index + 1}. {step.customerName}
                          </span>
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-medium text-emerald-800">
                            Direct
                          </span>
                          {step.requiresKeyPickup && (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-800 tabular-nums">
                              <KeyRound className="h-3 w-3" />+
                              {step.keyDetourMinutes}m
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-bold text-slate-700 tabular-nums">
                          {step.score} / 100 • {step.queuedSmsCount} SMS
                        </span>
                      </div>
                      <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-600 tabular-nums">
                        <span>
                          {formatMinutes(step.startMinutes)}–
                          {formatMinutes(step.endMinutes)}, {step.district}
                        </span>
                        <ArrowRight className="h-3 w-3 text-slate-400" />
                        <span className="font-semibold text-slate-900">
                          {step.cleanerName}
                        </span>
                      </p>
                    </div>
                  );
                }

                const { swapOption } = step;
                return (
                  <div
                    key={swapOption.id}
                    className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <RefreshCw className="h-4 w-4 text-indigo-600" />
                        <span className="font-semibold text-slate-900">
                          {index + 1}. {swapOption.leg2.shiftCustomerName}
                        </span>
                        <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-xs font-medium text-indigo-800">
                          2-Step Swap
                        </span>
                        {swapOption.requiresKeyPickup && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-800 tabular-nums">
                            <KeyRound className="h-3 w-3" />+
                            {swapOption.totalKeyDetourMinutes}m
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-bold text-slate-700 tabular-nums">
                        {swapOption.combinedScore} / 100 • {step.queuedSmsCount}{' '}
                        SMS
                      </span>
                    </div>

                    <div className="mt-2 space-y-1 text-xs text-slate-700 tabular-nums">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="font-semibold text-indigo-700">
                          Leg 1:
                        </span>
                        <span>{swapOption.leg1.shiftCustomerName}</span>
                        <span>({swapOption.leg1.fromCleanerName}</span>
                        <ArrowRight className="h-3 w-3 text-slate-400" />
                        <span className="font-medium text-slate-900">
                          {swapOption.leg1.toCleanerName})
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="font-semibold text-indigo-700">
                          Leg 2:
                        </span>
                        <span>{swapOption.leg2.shiftCustomerName}</span>
                        <ArrowRight className="h-3 w-3 text-slate-400" />
                        <span className="font-medium text-slate-900">
                          {swapOption.leg2.toCleanerName}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {plan.unresolvedShifts.length > 0 && (
            <div className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-red-700">
                <AlertTriangle className="h-4 w-4" />
                Unresolved Shifts ({plan.unresolvedShifts.length})
              </h3>
              {plan.unresolvedShifts.map((item) => (
                <div
                  key={item.shiftId}
                  className="rounded-xl border border-red-200 bg-red-50/70 p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {item.customerName} ({item.district})
                    </span>
                    <span className="text-slate-600 tabular-nums">
                      {formatMinutes(item.startMinutes)}–
                      {formatMinutes(item.endMinutes)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {item.blockCodes.map((code) => (
                      <span
                        key={code}
                        className="rounded bg-red-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-red-800"
                      >
                        {code}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 p-4">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
            <Send className="h-3.5 w-3.5" />
            {summary.queuedSmsCount} outbound SMS will be logged on confirmation
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={plan.steps.length === 0}
              onClick={onConfirm}
              className="cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Confirm & Apply Plan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
