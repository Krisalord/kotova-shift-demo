import { useState } from 'react';
import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import type { DispatchStrategyPreset, ScoringWeights } from '../../shared/types';
import { type Lang, t, translateStrategyPreset } from '../../i18n';
import { SCORING_PRESETS, rebalanceWeights } from './substituteEngine';

export type ActiveStrategyMode = DispatchStrategyPreset | 'CUSTOM';

interface StrategyWeightsBarProps {
  strategyMode: ActiveStrategyMode;
  weights: ScoringWeights;
  lang: Lang;
  compact?: boolean;
  onSelectPreset: (preset: DispatchStrategyPreset) => void;
  onChangeWeights: (weights: ScoringWeights) => void;
}

const PRESET_IDS: readonly DispatchStrategyPreset[] = [
  'BALANCED',
  'FASTEST_ARRIVAL',
  'CUSTOMER_CONTINUITY',
];

const WEIGHT_FIELDS: readonly {
  key: keyof ScoringWeights;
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

export function StrategyWeightsBar({
  strategyMode,
  weights,
  lang,
  compact = false,
  onSelectPreset,
  onChangeWeights,
}: StrategyWeightsBarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const totalPercent =
    weights.proximity +
    weights.continuity +
    weights.keyReadiness +
    weights.workloadBalance;

  const handleSliderChange = (key: keyof ScoringWeights, raw: string) => {
    const parsed = Number(raw);
    onChangeWeights(rebalanceWeights(weights, key, parsed));
  };

  return (
    <div
      className={`rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] ${
        compact ? 'p-3' : 'p-4 shadow-xs'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
            {t(lang, 'strategy.heading')}
          </span>
          {strategyMode === 'CUSTOM' && (
            <span className="rounded-full border border-[var(--brand-soft-border)] bg-[var(--brand-soft-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--brand-soft-text)]">
              {t(lang, 'strategy.CUSTOM')}
            </span>
          )}
        </div>

        <span className="text-xs text-[var(--text-secondary)] tabular-nums">
          {t(lang, 'strategy.weightsSummary', {
            proximity: weights.proximity,
            continuity: weights.continuity,
            keyReadiness: weights.keyReadiness,
            workloadBalance: weights.workloadBalance,
          })}
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {PRESET_IDS.map((presetId) => {
            const active = strategyMode === presetId;
            return (
              <button
                key={presetId}
                type="button"
                aria-pressed={active}
                title={t(
                  lang,
                  `strategy.${presetId}.desc` as
                    | 'strategy.BALANCED.desc'
                    | 'strategy.FASTEST_ARRIVAL.desc'
                    | 'strategy.CUSTOMER_CONTINUITY.desc',
                )}
                onClick={() => {
                  onSelectPreset(presetId);
                  onChangeWeights(SCORING_PRESETS[presetId]);
                }}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[var(--brand-primary)] text-[var(--text-on-brand)] shadow-xs'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--brand-primary)]'
                }`}
              >
                {translateStrategyPreset(lang, presetId)}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen((prev) => !prev)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--brand-primary)]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
          {t(lang, 'strategy.customWeights')}
          {drawerOpen ? (
            <ChevronUp className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
          )}
        </button>
      </div>

      {drawerOpen && (
        <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
          <div className="mb-2 flex justify-end text-xs">
            <span className="rounded bg-[var(--brand-soft-bg)] px-2 py-0.5 font-semibold text-[var(--brand-soft-text)] tabular-nums">
              {t(lang, 'strategy.totalPercent', { total: totalPercent })}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {WEIGHT_FIELDS.map(({ key, labelKey }) => {
              const pct = weights[key];
              return (
                <label key={key} className="block space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-primary)]">
                      {t(lang, labelKey)}
                    </span>
                    <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                      {pct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={pct}
                    aria-label={t(lang, labelKey)}
                    onChange={(e) => handleSliderChange(key, e.target.value)}
                    style={{
                      background: `linear-gradient(to right, var(--brand-primary) 0%, var(--brand-primary) ${pct}%, var(--slider-track-bg) ${pct}%, var(--slider-track-bg) 100%)`,
                    }}
                    className="kotova-slider w-full cursor-pointer"
                  />
                </label>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
