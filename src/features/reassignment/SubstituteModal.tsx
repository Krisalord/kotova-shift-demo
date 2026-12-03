import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  KeyRound,
  RefreshCw,
  X,
  XCircle,
} from 'lucide-react';
import type {
  DispatchStrategyPreset,
  ScoringWeights,
  Shift,
  SubstituteEvaluation,
  TimeShiftOption,
  TwoStepSwapOption,
} from '../../shared/types';
import { formatMinutes } from '../../shared/travelMatrix';
import {
  type Lang,
  formatDisqualificationBlock,
  formatScoreReason,
  t,
  translateKeyLocationBadge,
} from '../../i18n';
import { SCORING_PRESETS } from './substituteEngine';
import {
  type ActiveStrategyMode,
  StrategyWeightsBar,
} from './StrategyWeightsBar';

interface SubstituteModalProps {
  shift: Shift;
  evaluations: SubstituteEvaluation[];
  twoStepSwaps?: TwoStepSwapOption[];
  timeShiftOption?: TimeShiftOption | null;
  strategyMode?: ActiveStrategyMode;
  weights?: ScoringWeights;
  lang?: Lang;
  onSelectPreset?: (preset: DispatchStrategyPreset) => void;
  onChangeWeights?: (weights: ScoringWeights) => void;
  onAssign: (shiftId: string, cleanerId: string) => void;
  onExecuteTwoStepSwap?: (swapOption: TwoStepSwapOption) => void;
  onExecuteTimeShiftCover?: (option: TimeShiftOption) => void;
  onClose: () => void;
}

const BREAKDOWN_FACTORS: readonly {
  key: keyof SubstituteEvaluation['scoreBreakdown'];
  labelKey:
    | 'scoring.proximity'
    | 'scoring.continuity'
    | 'scoring.keyReadiness'
    | 'scoring.workloadBalance';
}[] = [
  { key: 'proximity', labelKey: 'scoring.proximity' },
  { key: 'continuity', labelKey: 'scoring.continuity' },
  { key: 'keyReadiness', labelKey: 'scoring.keyReadiness' },
  { key: 'workloadBalance', labelKey: 'scoring.workloadBalance' },
];

export function SubstituteModal({
  shift,
  evaluations,
  twoStepSwaps = [],
  timeShiftOption = null,
  strategyMode = 'BALANCED',
  weights = SCORING_PRESETS.BALANCED,
  lang = 'en',
  onSelectPreset,
  onChangeWeights,
  onAssign,
  onExecuteTwoStepSwap,
  onExecuteTimeShiftCover,
  onClose,
}: SubstituteModalProps) {
  const eligible = evaluations.filter((e) => e.eligible);
  const disqualified = evaluations.filter((e) => !e.eligible);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      style={{ backgroundColor: 'var(--backdrop)' }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-[var(--border-subtle)] p-4 sm:p-5">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[var(--text-primary)] sm:text-lg">
              {t(lang, 'substituteModal.title', {
                customer: shift.customerName,
              })}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)] sm:text-sm tabular-nums">
              <span>
                {shift.address}, {shift.district} •{' '}
                {formatMinutes(shift.startMinutes)}–
                {formatMinutes(shift.endMinutes)}
              </span>
              <span className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-xs text-[var(--text-secondary)]">
                <KeyRound className="h-3 w-3 shrink-0" />
                {translateKeyLocationBadge(lang, shift.keyLocation)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'autoAssignModal.cancel')}
            className="shrink-0 cursor-pointer rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {onSelectPreset && onChangeWeights && (
            <StrategyWeightsBar
              compact
              strategyMode={strategyMode}
              weights={weights}
              lang={lang}
              onSelectPreset={onSelectPreset}
              onChangeWeights={onChangeWeights}
            />
          )}

          {/* Eligible Candidates */}
          <div>
            <h3 className="mb-2.5 text-sm font-semibold text-[var(--text-primary)]">
              {t(lang, 'substituteModal.recommendedCount', {
                count: eligible.length,
              })}
            </h3>

            {eligible.length === 0 ? (
              <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-sm text-[var(--text-secondary)]">
                {t(lang, 'substituteModal.noDirectSubstitutes')}
              </p>
            ) : (
              <div className="space-y-2.5">
                {eligible.map((candidate, index) => (
                  <div
                    key={candidate.cleanerId}
                    className={`rounded-xl border p-4 ${
                      index === 0
                        ? 'border-[var(--brand-soft-border)] bg-[var(--brand-soft-bg)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--status-ok)]" />
                        <span className="font-semibold text-[var(--text-primary)]">
                          {candidate.cleanerName}
                        </span>
                        {index === 0 && (
                          <span className="rounded-full bg-[var(--brand-primary)] px-2 py-0.5 text-xs font-medium text-[var(--text-on-brand)]">
                            {t(lang, 'substituteModal.bestMatch')}
                          </span>
                        )}
                        {candidate.requiresKeyPickup && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-2 py-0.5 text-xs font-medium text-[var(--status-warn-text)] tabular-nums">
                            <KeyRound className="h-3 w-3 shrink-0" />
                            {t(lang, 'substituteModal.keyDetourBadge', {
                              minutes: candidate.keyDetourMinutes,
                            })}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                          {t(lang, 'scoring.pointsOutOf100', {
                            score: candidate.score,
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onAssign(shift.id, candidate.cleanerId)
                          }
                          className="cursor-pointer rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-medium text-[var(--text-on-brand)] transition hover:bg-[var(--brand-primary-hover)]"
                        >
                          {t(lang, 'substituteModal.assignAndNotify')}
                        </button>
                      </div>
                    </div>

                    {/* Weighted Breakdown */}
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      {BREAKDOWN_FACTORS.map(({ key, labelKey }) => {
                        const part = candidate.scoreBreakdown[key];
                        const roundedPoints = Math.round(part.points);
                        const roundedWeight = Math.round(part.weight);
                        const ratioPct =
                          part.weight > 0
                            ? Math.min(
                                100,
                                Math.round((part.points / part.weight) * 100),
                              )
                            : 0;
                        return (
                          <div
                            key={key}
                            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                          >
                            <div className="flex items-center justify-between gap-1 text-[var(--text-secondary)]">
                              <span className="truncate">{t(lang, labelKey)}</span>
                              <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                                {roundedPoints}/{roundedWeight}
                              </span>
                            </div>
                            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                              <div
                                className="h-full rounded-full transition-all duration-200"
                                style={{
                                  width: `${ratioPct}%`,
                                  backgroundColor: 'var(--brand-primary)',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Score Reason Tags */}
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {candidate.reasons.map((r, i) => (
                        <span
                          key={i}
                          className={`rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums ${
                            r.points > 0
                              ? 'border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] text-[var(--status-ok-text)]'
                              : r.points < 0
                                ? 'border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {r.points > 0 ? `+${r.points}` : r.points}{' '}
                          {formatScoreReason(lang, r)}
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
              <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
                <RefreshCw className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                {t(lang, 'substituteModal.twoStepSectionTitle', {
                  count: twoStepSwaps.length,
                })}
              </h3>
              <div className="space-y-2.5">
                {twoStepSwaps.map((swap, index) => (
                  <div
                    key={swap.id}
                    className={`rounded-xl border p-4 ${
                      index === 0
                        ? 'border-[var(--brand-soft-border)] bg-[var(--brand-soft-bg)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {t(lang, 'substituteModal.coversCustomer', {
                            cleaner: swap.leg2.toCleanerName,
                            customer: shift.customerName,
                          })}
                        </span>
                        {swap.requiresKeyPickup && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-2 py-0.5 text-xs font-medium text-[var(--status-warn-text)] tabular-nums">
                            <KeyRound className="h-3 w-3 shrink-0" />
                            {t(lang, 'substituteModal.keyDetourBadge', {
                              minutes: swap.totalKeyDetourMinutes,
                            })}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                          {t(lang, 'scoring.pointsOutOf100', {
                            score: swap.combinedScore,
                          })}
                        </span>
                        {onExecuteTwoStepSwap && (
                          <button
                            type="button"
                            onClick={() => onExecuteTwoStepSwap(swap)}
                            className="cursor-pointer rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-medium text-[var(--text-on-brand)] transition hover:bg-[var(--brand-primary-hover)]"
                          >
                            {t(lang, 'substituteModal.executeTwoStepSwap')}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5 space-y-1.5 text-xs text-[var(--text-secondary)]">
                      <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 tabular-nums">
                        <span className="font-semibold text-[var(--brand-soft-text)]">
                          {t(lang, 'substituteModal.step1Label')}
                        </span>
                        <span>
                          {t(lang, 'substituteModal.moveShiftLabel', {
                            customer: swap.leg1.shiftCustomerName,
                            time: `${formatMinutes(swap.leg1.startMinutes)}–${formatMinutes(swap.leg1.endMinutes)}`,
                            district: swap.leg1.shiftDistrict,
                          })}
                        </span>
                        <span>{swap.leg1.fromCleanerName}</span>
                        <ArrowRight className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                        <span className="font-medium text-[var(--text-primary)]">
                          {swap.leg1.toCleanerName}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 tabular-nums">
                        <span className="font-semibold text-[var(--brand-soft-text)]">
                          {t(lang, 'substituteModal.step2Label')}
                        </span>
                        <span>
                          {t(lang, 'substituteModal.assignShiftLabel', {
                            customer: swap.leg2.shiftCustomerName,
                            time: `${formatMinutes(swap.leg2.startMinutes)}–${formatMinutes(swap.leg2.endMinutes)}`,
                            district: swap.leg2.shiftDistrict,
                          })}
                        </span>
                        <ArrowRight className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                        <span className="font-medium text-[var(--text-primary)]">
                          {swap.leg2.toCleanerName}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Next Available Same-Day Window Fallback */}
          {eligible.length === 0 && twoStepSwaps.length === 0 && (
            <div>
              <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
                <CalendarClock className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                {t(lang, 'substituteModal.nextWindowSectionTitle')}
              </h3>
              {timeShiftOption ? (
                <div className="rounded-xl border border-[var(--brand-soft-border)] bg-[var(--brand-soft-bg)] p-4">
                  <p className="text-xs text-[var(--text-secondary)]">
                    {t(lang, 'substituteModal.nextWindowSubtitle')}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                        <span className="text-[var(--text-muted)] line-through">
                          {formatMinutes(timeShiftOption.originalStartMinutes)}–
                          {formatMinutes(timeShiftOption.originalEndMinutes)}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--brand-primary)]" />
                        <span>
                          {formatMinutes(timeShiftOption.newStartTime)}–
                          {formatMinutes(timeShiftOption.newEndTime)}
                        </span>
                        <span className="rounded-full border border-[var(--brand-soft-border)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--brand-soft-text)]">
                          {t(lang, 'substituteModal.delayBadge', {
                            minutes: timeShiftOption.delayMinutes,
                          })}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--status-ok)]" />
                          {timeShiftOption.candidate.cleanerName}
                        </span>
                        <span className="font-semibold text-[var(--text-secondary)] tabular-nums">
                          {t(lang, 'scoring.pointsOutOf100', {
                            score: timeShiftOption.candidate.score,
                          })}
                        </span>
                        {timeShiftOption.candidate.requiresKeyPickup && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-2 py-0.5 font-medium text-[var(--status-warn-text)] tabular-nums">
                            <KeyRound className="h-3 w-3 shrink-0" />
                            {t(lang, 'substituteModal.keyDetourBadge', {
                              minutes:
                                timeShiftOption.candidate.keyDetourMinutes,
                            })}
                          </span>
                        )}
                      </div>
                    </div>

                    {onExecuteTimeShiftCover && (
                      <button
                        type="button"
                        onClick={() => onExecuteTimeShiftCover(timeShiftOption)}
                        className="cursor-pointer rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-medium text-[var(--text-on-brand)] transition hover:bg-[var(--brand-primary-hover)]"
                      >
                        {t(lang, 'substituteModal.rescheduleAndAssign')}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]">
                  {t(lang, 'substituteModal.noSameDayWindow')}
                </p>
              )}
            </div>
          )}

          {/* Disqualified Cleaners */}
          {disqualified.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-[var(--text-secondary)]">
                {t(lang, 'substituteModal.disqualifiedCount', {
                  count: disqualified.length,
                })}
              </h3>
              <div className="space-y-2">
                {disqualified.map((candidate) => (
                  <div
                    key={candidate.cleanerId}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
                  >
                    <div className="flex items-center gap-2">
                      <XCircle className="h-4 w-4 shrink-0 text-[var(--status-danger)]" />
                      <span className="text-sm font-medium text-[var(--text-primary)]">
                        {candidate.cleanerName}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {candidate.disqualificationBlocks.map((block, i) => (
                        <span
                          key={i}
                          className="rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-2 py-0.5 text-xs text-[var(--status-danger-text)]"
                        >
                          {formatDisqualificationBlock(lang, block)}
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