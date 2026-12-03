import { useEffect, useState } from 'react';
import {
  FileText,
  Globe,
  Moon,
  Plus,
  RotateCcw,
  Sun,
} from 'lucide-react';
import type {
  AppState,
  DispatchStrategyPreset,
  ScoringWeights,
  Shift,
  TimeShiftOption,
  TwoStepSwapOption,
} from './shared/types';
import { scheduleRepository } from './shared/scheduleRepository';
import { type Lang, t } from './i18n';
import {
  SCORING_PRESETS,
  buildAutoAssignPlan,
  evaluateSubstitutes,
  findNextAvailableWindow,
  findTwoStepSwaps,
} from './features/reassignment/substituteEngine';
import {
  applyAutoAssignPlan,
  assignSubstitute,
  createShift,
  deleteShift,
  executeTimeShiftCover,
  executeTwoStepSwap,
  toggleCleanerSick,
  unassignShift,
} from './features/reassignment/reassignmentActions';
import { KpiStrip } from './features/schedule/KpiStrip';
import { ShiftBoard } from './features/schedule/ShiftBoard';
import { CreateShiftModal } from './features/schedule/CreateShiftModal';
import { SubstituteModal } from './features/reassignment/SubstituteModal';
import { AutoAssignPlanModal } from './features/reassignment/AutoAssignPlanModal';
import type { ActiveStrategyMode } from './features/reassignment/StrategyWeightsBar';
import { IntegrationLogDrawer } from './features/integrations/IntegrationLogDrawer';
import { ShiftReportModal } from './features/reporting/ShiftReportModal';

type ThemeMode = 'light' | 'dark';

const LANG_STORAGE_KEY = 'kotova_shift_demo_lang';
const THEME_STORAGE_KEY = 'kotova_shift_demo_theme';

function getInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'fi' ? 'fi' : 'en';
  } catch {
    return 'en';
  }
}

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function detectStrategyMode(weights: ScoringWeights): ActiveStrategyMode {
  const presetEntries = Object.entries(SCORING_PRESETS) as [
    DispatchStrategyPreset,
    ScoringWeights,
  ][];
  for (const [presetId, presetWeights] of presetEntries) {
    if (
      presetWeights.proximity === weights.proximity &&
      presetWeights.continuity === weights.continuity &&
      presetWeights.keyReadiness === weights.keyReadiness &&
      presetWeights.workloadBalance === weights.workloadBalance
    ) {
      return presetId;
    }
  }
  return 'CUSTOM';
}

export default function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [lang, setLang] = useState<Lang>(getInitialLang);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [activeShiftId, setActiveShiftId] = useState<string | null>(null);
  const [strategyMode, setStrategyMode] =
    useState<ActiveStrategyMode>('BALANCED');
  const [scoringWeights, setScoringWeights] = useState<ScoringWeights>(
    SCORING_PRESETS.BALANCED,
  );
  const [showAutoAssignModal, setShowAutoAssignModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  useEffect(() => {
    scheduleRepository.getState().then(setState);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const handleChangeLang = (nextLang: Lang) => {
    setLang(nextLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage restrictions in private browsing
    }
  };

  const handleToggleTheme = () => {
    const nextTheme: ThemeMode = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage restrictions in private browsing
    }
  };

  const handleSelectPreset = (preset: DispatchStrategyPreset) => {
    setStrategyMode(preset);
    setScoringWeights(SCORING_PRESETS[preset]);
  };

  const handleChangeWeights = (nextWeights: ScoringWeights) => {
    setScoringWeights(nextWeights);
    setStrategyMode(detectStrategyMode(nextWeights));
  };

  if (!state) return null;

  const persist = (next: AppState) => {
    setState(next);
    void scheduleRepository.saveState(next);
  };

  const handleToggleSick = (cleanerId: string) => {
    persist(toggleCleanerSick(state, cleanerId, lang));
  };

  const handleAssignSubstitute = (shiftId: string, cleanerId: string) => {
    persist(assignSubstitute(state, shiftId, cleanerId, lang));
    setActiveShiftId(null);
  };

  const handleExecuteTwoStepSwap = (swapOption: TwoStepSwapOption) => {
    persist(executeTwoStepSwap(swapOption, state, lang));
    setActiveShiftId(null);
  };

  const handleExecuteTimeShiftCover = (option: TimeShiftOption) => {
    persist(executeTimeShiftCover(option, state, lang));
    setActiveShiftId(null);
  };

  const handleUnassignShift = (shiftId: string) => {
    persist(unassignShift(state, shiftId, lang));
  };

  const handleDeleteShift = (shiftId: string) => {
    persist(deleteShift(state, shiftId, lang));
    if (activeShiftId === shiftId) setActiveShiftId(null);
  };

  const handleCreateShift = (newShift: Shift) => {
    persist(createShift(state, newShift, lang));
    setShowCreateModal(false);
  };

  const handleReset = async () => {
    const fresh = await scheduleRepository.reset();
    setState(fresh);
    setActiveShiftId(null);
    setShowAutoAssignModal(false);
  };

  const activeShift = state.shifts.find((s) => s.id === activeShiftId) ?? null;
  const activeEvaluations = activeShift
    ? evaluateSubstitutes(
        activeShift,
        state.cleaners,
        state.shifts,
        scoringWeights,
      )
    : [];
  const hasDirectEligible = activeEvaluations.some((e) => e.eligible);
  const activeTwoStepSwaps =
    activeShift && !hasDirectEligible
      ? findTwoStepSwaps(activeShift.id, state, scoringWeights)
      : [];
  const activeTimeShiftOption =
    activeShift && !hasDirectEligible && activeTwoStepSwaps.length === 0
      ? findNextAvailableWindow(activeShift.id, state, scoringWeights)
      : null;
  const autoAssignPlan = showAutoAssignModal
    ? buildAutoAssignPlan(state, scoringWeights)
    : null;

  const handleConfirmAutoAssign = () => {
    if (!autoAssignPlan) return;
    persist(applyAutoAssignPlan(autoAssignPlan, state, scoringWeights, lang));
    setShowAutoAssignModal(false);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-header)] bg-[var(--bg-header)] text-[var(--text-on-header)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/kotova_logo.jpg"
              alt="Kotova"
              className="h-9 w-9 shrink-0 rounded-lg border border-[var(--border-header)] object-cover"
            />
            <div className="min-w-0">
              <h1 className="whitespace-nowrap text-base font-bold text-[var(--text-on-header)] sm:text-lg">
                {t(lang, 'app.title')}
              </h1>
              <p className="truncate text-xs text-[var(--text-on-header-muted)]">
                {t(lang, 'app.subtitle')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 lg:shrink-0 lg:flex-nowrap">
            {/* FI | EN Language Toggle */}
            <div
              role="group"
              aria-label={t(lang, 'app.languageLabel')}
              className="inline-flex shrink-0 items-center rounded-lg border border-[var(--border-header)] bg-[var(--header-control-bg)] p-0.5"
            >
              <Globe className="mx-1.5 h-3.5 w-3.5 text-[var(--text-on-header-muted)]" />
              <button
                type="button"
                aria-pressed={lang === 'fi'}
                onClick={() => handleChangeLang('fi')}
                className={`cursor-pointer rounded-md px-2 py-1 text-xs font-semibold transition ${
                  lang === 'fi'
                    ? 'bg-[var(--brand-primary)] text-[var(--text-on-brand)] shadow-xs'
                    : 'text-[var(--text-on-header-muted)] hover:text-[var(--text-on-header)]'
                }`}
              >
                {t(lang, 'app.langFi')}
              </button>
              <button
                type="button"
                aria-pressed={lang === 'en'}
                onClick={() => handleChangeLang('en')}
                className={`cursor-pointer rounded-md px-2 py-1 text-xs font-semibold transition ${
                  lang === 'en'
                    ? 'bg-[var(--brand-primary)] text-[var(--text-on-brand)] shadow-xs'
                    : 'text-[var(--text-on-header-muted)] hover:text-[var(--text-on-header)]'
                }`}
              >
                {t(lang, 'app.langEn')}
              </button>
            </div>

            {/* Light / Dark Theme Toggle */}
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={
                theme === 'light'
                  ? t(lang, 'app.switchToDark')
                  : t(lang, 'app.switchToLight')
              }
              title={
                theme === 'light'
                  ? t(lang, 'app.switchToDark')
                  : t(lang, 'app.switchToLight')
              }
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-header)] bg-[var(--header-control-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-on-header)] transition hover:bg-[var(--header-control-hover)] sm:text-sm"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  <span>{t(lang, 'app.themeDark')}</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  <span>{t(lang, 'app.themeLight')}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-header)] bg-[var(--header-control-bg)] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-[var(--text-on-header)] transition hover:bg-[var(--header-control-hover)] sm:text-sm"
            >
              <FileText className="h-3.5 w-3.5 shrink-0" />
              {t(lang, 'nav.shiftBriefing')}
            </button>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-[var(--text-on-brand)] shadow-xs transition hover:bg-[var(--brand-primary-hover)] sm:text-sm"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              {t(lang, 'nav.newShift')}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-header)] bg-[var(--header-control-bg)] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-[var(--text-on-header)] transition hover:bg-[var(--header-control-hover)] sm:text-sm"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              {t(lang, 'nav.resetDemo')}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
        <KpiStrip cleaners={state.cleaners} shifts={state.shifts} lang={lang} />

        <ShiftBoard
          cleaners={state.cleaners}
          shifts={state.shifts}
          lang={lang}
          onToggleSick={handleToggleSick}
          onFindSubstitute={(shift) => setActiveShiftId(shift.id)}
          onUnassignShift={handleUnassignShift}
          onDeleteShift={handleDeleteShift}
          onPreviewAutoAssign={() => setShowAutoAssignModal(true)}
        />

        <IntegrationLogDrawer logs={state.logs} lang={lang} />
      </main>

      {autoAssignPlan && (
        <AutoAssignPlanModal
          plan={autoAssignPlan}
          state={state}
          strategyMode={strategyMode}
          weights={scoringWeights}
          lang={lang}
          onSelectPreset={handleSelectPreset}
          onChangeWeights={handleChangeWeights}
          onConfirm={handleConfirmAutoAssign}
          onClose={() => setShowAutoAssignModal(false)}
        />
      )}

      {activeShift && (
        <SubstituteModal
          shift={activeShift}
          evaluations={activeEvaluations}
          twoStepSwaps={activeTwoStepSwaps}
          timeShiftOption={activeTimeShiftOption}
          strategyMode={strategyMode}
          weights={scoringWeights}
          lang={lang}
          onSelectPreset={handleSelectPreset}
          onChangeWeights={handleChangeWeights}
          onAssign={handleAssignSubstitute}
          onExecuteTwoStepSwap={handleExecuteTwoStepSwap}
          onExecuteTimeShiftCover={handleExecuteTimeShiftCover}
          onClose={() => setActiveShiftId(null)}
        />
      )}

      {showCreateModal && (
        <CreateShiftModal
          cleaners={state.cleaners}
          shifts={state.shifts}
          lang={lang}
          onCreate={handleCreateShift}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {showReportModal && (
        <ShiftReportModal
          state={state}
          lang={lang}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
}