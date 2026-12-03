import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  KeyRound,
  MessageSquare,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import type {
  AppState,
  AutoAssignPlan,
  DispatchStrategyPreset,
  ScoringWeights,
} from '../../shared/types';
import { formatMinutes } from '../../shared/travelMatrix';
import { type Lang, t, translateBlockCode } from '../../i18n';
import { previewAutoAssignSms } from '../integrations/notificationBuilder';
import {
  type ActiveStrategyMode,
  StrategyWeightsBar,
} from './StrategyWeightsBar';

interface AutoAssignPlanModalProps {
  plan: AutoAssignPlan;
  state: AppState;
  strategyMode: ActiveStrategyMode;
  weights: ScoringWeights;
  lang?: Lang;
  onSelectPreset: (preset: DispatchStrategyPreset) => void;
  onChangeWeights: (weights: ScoringWeights) => void;
  onConfirm: () => void;
  onClose: () => void;
}

export function AutoAssignPlanModal({
  plan,
  state,
  strategyMode,
  weights,
  lang = 'en',
  onSelectPreset,
  onChangeWeights,
  onConfirm,
  onClose,
}: AutoAssignPlanModalProps) {
  const { summary } = plan;
  const queuedSms = previewAutoAssignSms(plan, state, lang);
  const totalProposedCount = plan.steps.length + plan.timeShiftCovers.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      style={{ backgroundColor: 'var(--backdrop)' }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl">
        <div className="flex items-start justify-between gap-2 border-b border-[var(--border-subtle)] p-4 sm:p-5">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[var(--text-primary)] sm:text-lg">
              {t(lang, 'autoAssignModal.title')}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)] sm:text-sm">
              {t(lang, 'autoAssignModal.subtitle')}
            </p>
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

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <StrategyWeightsBar
            compact
            strategyMode={strategyMode}
            weights={weights}
            lang={lang}
            onSelectPreset={onSelectPreset}
            onChangeWeights={onChangeWeights}
          />

          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
            <div className="rounded-lg border border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] p-2.5 text-[var(--status-ok-text)] tabular-nums">
              <div className="text-[var(--text-secondary)]">
                {t(lang, 'autoAssignModal.directCovers')}
              </div>
              <div className="mt-0.5 text-base font-bold">
                {summary.directMovesCount}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--brand-soft-border)] bg-[var(--brand-soft-bg)] p-2.5 text-[var(--brand-soft-text)] tabular-nums">
              <div className="text-[var(--text-secondary)]">
                {t(lang, 'autoAssignModal.twoStepSwaps')}
              </div>
              <div className="mt-0.5 text-base font-bold">
                {summary.twoStepSwapsCount}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--brand-soft-border)] bg-[var(--brand-soft-bg)] p-2.5 text-[var(--brand-soft-text)] tabular-nums">
              <div className="text-[var(--text-secondary)]">
                {t(lang, 'autoAssignModal.timeShifts')}
              </div>
              <div className="mt-0.5 text-base font-bold">
                {summary.timeShiftCoversCount}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] p-2.5 text-[var(--status-warn-text)] tabular-nums">
              <div className="text-[var(--text-secondary)]">
                {t(lang, 'autoAssignModal.keyDetours')}
              </div>
              <div className="mt-0.5 text-base font-bold">
                +{summary.totalKeyDetourMinutes}m
              </div>
            </div>
            <div className="col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-[var(--text-primary)] tabular-nums sm:col-span-1">
              <div className="text-[var(--text-secondary)]">
                {t(lang, 'autoAssignModal.queuedSms')}
              </div>
              <div className="mt-0.5 text-base font-bold">
                {queuedSms.length}
              </div>
            </div>
          </div>

          {summary.totalUncovered === 0 && (
            <p className="rounded-xl border border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] p-4 text-sm font-medium text-[var(--status-ok-text)]">
              {t(lang, 'autoAssignModal.noUncoveredShifts')}
            </p>
          )}

          {totalProposedCount > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {t(lang, 'autoAssignModal.proposedAssignments', {
                  count: totalProposedCount,
                })}
              </h3>
              {plan.steps.map((step, index) => {
                if (step.kind === 'DIRECT') {
                  return (
                    <div
                      key={step.shiftId}
                      className="rounded-xl border border-[var(--border-subtle)] border-l-[3px] border-l-[var(--status-ok)] bg-[var(--bg-elevated)] p-3.5 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--status-ok)]" />
                          <span className="font-semibold text-[var(--text-primary)]">
                            {index + 1}. {step.customerName}
                          </span>
                          <span className="rounded border border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] px-1.5 py-0.5 text-xs font-medium text-[var(--status-ok-text)]">
                            {t(lang, 'autoAssignModal.directBadge')}
                          </span>
                          {step.requiresKeyPickup && (
                            <span className="inline-flex items-center gap-1 rounded border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-1.5 py-0.5 text-xs font-medium text-[var(--status-warn-text)] tabular-nums">
                              <KeyRound className="h-3 w-3 shrink-0" />+
                              {step.keyDetourMinutes}m
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-bold text-[var(--text-secondary)] tabular-nums">
                          {t(lang, 'scoring.pointsOutOf100', {
                            score: step.score,
                          })}{' '}
                          •{' '}
                          {t(lang, 'scoring.smsUnit', {
                            count: step.queuedSmsCount,
                          })}
                        </span>
                      </div>
                      <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)] tabular-nums">
                        <span>
                          {formatMinutes(step.startMinutes)}–
                          {formatMinutes(step.endMinutes)}, {step.district}
                        </span>
                        <ArrowRight className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                        <span className="font-semibold text-[var(--text-primary)]">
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
                    className="rounded-xl border border-[var(--brand-soft-border)] border-l-[3px] border-l-[var(--brand-primary)] bg-[var(--brand-soft-bg)] p-3.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <RefreshCw className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                        <span className="font-semibold text-[var(--text-primary)]">
                          {index + 1}. {swapOption.leg2.shiftCustomerName}
                        </span>
                        <span className="rounded border border-[var(--brand-soft-border)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-xs font-medium text-[var(--brand-soft-text)]">
                          {t(lang, 'autoAssignModal.twoStepBadge')}
                        </span>
                        {swapOption.requiresKeyPickup && (
                          <span className="inline-flex items-center gap-1 rounded border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] px-1.5 py-0.5 text-xs font-medium text-[var(--status-warn-text)] tabular-nums">
                            <KeyRound className="h-3 w-3 shrink-0" />+
                            {swapOption.totalKeyDetourMinutes}m
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-bold text-[var(--text-secondary)] tabular-nums">
                        {t(lang, 'scoring.pointsOutOf100', {
                          score: swapOption.combinedScore,
                        })}{' '}
                        •{' '}
                        {t(lang, 'scoring.smsUnit', {
                          count: step.queuedSmsCount,
                        })}
                      </span>
                    </div>

                    <div className="mt-2 space-y-1 text-xs text-[var(--text-secondary)] tabular-nums">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="font-semibold text-[var(--brand-soft-text)]">
                          {t(lang, 'autoAssignModal.leg1Label')}
                        </span>
                        <span>{swapOption.leg1.shiftCustomerName}</span>
                        <span>({swapOption.leg1.fromCleanerName}</span>
                        <ArrowRight className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                        <span className="font-medium text-[var(--text-primary)]">
                          {swapOption.leg1.toCleanerName})
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="font-semibold text-[var(--brand-soft-text)]">
                          {t(lang, 'autoAssignModal.leg2Label')}
                        </span>
                        <span>{swapOption.leg2.shiftCustomerName}</span>
                        <ArrowRight className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                        <span className="font-medium text-[var(--text-primary)]">
                          {swapOption.leg2.toCleanerName}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {plan.timeShiftCovers.map((option, offset) => {
                const shift = state.shifts.find((s) => s.id === option.shiftId);
                return (
                  <div
                    key={`timeshift-${option.shiftId}`}
                    className="rounded-xl border border-[var(--status-warn-border)] border-l-[3px] border-l-[var(--status-warn)] bg-[var(--status-warn-bg)] p-3.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <CalendarClock className="h-4 w-4 shrink-0 text-[var(--status-warn-text)]" />
                        <span className="font-semibold text-[var(--text-primary)]">
                          {plan.steps.length + offset + 1}.{' '}
                          {shift?.customerName ?? option.shiftId}
                        </span>
                        <span className="rounded border border-[var(--status-warn-border)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-xs font-medium text-[var(--status-warn-text)]">
                          {t(lang, 'autoAssignModal.timeShiftBadge')}
                        </span>
                        <span className="rounded border border-[var(--brand-soft-border)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-xs font-semibold text-[var(--brand-soft-text)] tabular-nums">
                          {t(lang, 'substituteModal.delayBadge', {
                            minutes: option.delayMinutes,
                          })}
                        </span>
                        {option.candidate.requiresKeyPickup && (
                          <span className="inline-flex items-center gap-1 rounded border border-[var(--status-warn-border)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-xs font-medium text-[var(--status-warn-text)] tabular-nums">
                            <KeyRound className="h-3 w-3 shrink-0" />+
                            {option.candidate.keyDetourMinutes}m
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-bold text-[var(--text-secondary)] tabular-nums">
                        {t(lang, 'scoring.pointsOutOf100', {
                          score: option.candidate.score,
                        })}{' '}
                        • {t(lang, 'scoring.smsUnit', { count: 2 })}
                      </span>
                    </div>
                    <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)] tabular-nums">
                      <span className="text-[var(--text-muted)] line-through">
                        {formatMinutes(option.originalStartMinutes)}–
                        {formatMinutes(option.originalEndMinutes)}
                      </span>
                      <ArrowRight className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                      <span className="font-semibold text-[var(--text-primary)]">
                        {formatMinutes(option.newStartTime)}–
                        {formatMinutes(option.newEndTime)}
                      </span>
                      {shift && <span>({shift.district})</span>}
                      <ArrowRight className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                      <span className="font-semibold text-[var(--text-primary)]">
                        {option.candidate.cleanerName}
                      </span>
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {plan.unresolvedShifts.length > 0 && (
            <div className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[var(--status-danger-text)]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {t(lang, 'autoAssignModal.unresolvedTitle', {
                  count: plan.unresolvedShifts.length,
                })}
              </h3>
              {plan.unresolvedShifts.map((item) => (
                <div
                  key={item.shiftId}
                  className="rounded-xl border border-[var(--status-danger-border)] border-l-[3px] border-l-[var(--status-danger)] bg-[var(--status-danger-bg)] p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {item.customerName} ({item.district})
                    </span>
                    <span className="text-[var(--text-secondary)] tabular-nums">
                      {formatMinutes(item.startMinutes)}–
                      {formatMinutes(item.endMinutes)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {item.blockCodes.map((code) => (
                      <span
                        key={code}
                        className="rounded border border-[var(--status-danger-border)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--status-danger-text)]"
                      >
                        {translateBlockCode(lang, code)}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {queuedSms.length > 0 && (
            <div className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
                <MessageSquare className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                {t(lang, 'autoAssignModal.smsPreviewTitle', {
                  count: queuedSms.length,
                })}
              </h3>
              <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                {queuedSms.map((entry, idx) => (
                  <div
                    key={`${entry.idempotencyKey}-${idx}`}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded border px-1.5 py-0.5 font-semibold ${
                          entry.channel === 'SMS_CLEANER'
                            ? 'border-[var(--brand-soft-border)] bg-[var(--brand-soft-bg)] text-[var(--brand-soft-text)]'
                            : 'border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] text-[var(--status-ok-text)]'
                        }`}
                      >
                        {t(
                          lang,
                          entry.channel === 'SMS_CLEANER'
                            ? 'logs.channel.SMS_CLEANER'
                            : 'logs.channel.SMS_CUSTOMER',
                        )}
                      </span>
                      <span className="font-medium text-[var(--text-primary)]">
                        {t(lang, 'logs.toRecipient', {
                          recipient: entry.recipient,
                        })}
                      </span>
                    </div>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      {entry.message}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] p-4">
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] tabular-nums">
            <Send className="h-3.5 w-3.5 shrink-0" />
            {t(lang, 'autoAssignModal.smsFooterNote', {
              count: queuedSms.length,
            })}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--brand-primary)]"
            >
              {t(lang, 'autoAssignModal.cancel')}
            </button>
            <button
              type="button"
              disabled={totalProposedCount === 0}
              onClick={onConfirm}
              className="cursor-pointer rounded-lg bg-[var(--brand-primary)] px-4 py-2 text-sm font-medium text-[var(--text-on-brand)] transition hover:bg-[var(--brand-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t(lang, 'autoAssignModal.confirmApply')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
