import { useEffect, useState } from 'react';
import { FileText, Plus, RotateCcw, Sparkles } from 'lucide-react';
import type {
  AppState,
  DispatchStrategyPreset,
  Shift,
  TwoStepSwapOption,
} from './shared/types';
import { scheduleRepository } from './shared/scheduleRepository';
import {
  SCORING_PRESETS,
  buildAutoAssignPlan,
  evaluateSubstitutes,
  findTwoStepSwaps,
} from './features/reassignment/substituteEngine';
import {
  applyAutoAssignPlan,
  assignSubstitute,
  createShift,
  deleteShift,
  executeTwoStepSwap,
  toggleCleanerSick,
  unassignShift,
} from './features/reassignment/reassignmentActions';
import { KpiStrip } from './features/schedule/KpiStrip';
import { ShiftBoard } from './features/schedule/ShiftBoard';
import { CreateShiftModal } from './features/schedule/CreateShiftModal';
import { SubstituteModal } from './features/reassignment/SubstituteModal';
import { AutoAssignPlanModal } from './features/reassignment/AutoAssignPlanModal';
import { IntegrationLogDrawer } from './features/integrations/IntegrationLogDrawer';
import { ShiftReportModal } from './features/reporting/ShiftReportModal';

export default function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [activeShiftId, setActiveShiftId] = useState<string | null>(null);
  const [strategyPreset, setStrategyPreset] =
    useState<DispatchStrategyPreset>('BALANCED');
  const [showAutoAssignModal, setShowAutoAssignModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showGuide, setShowGuide] = useState(true);

  useEffect(() => {
    scheduleRepository.getState().then(setState);
  }, []);

  if (!state) return null;

  const persist = (next: AppState) => {
    setState(next);
    void scheduleRepository.saveState(next);
  };

  const handleToggleSick = (cleanerId: string) => {
    persist(toggleCleanerSick(state, cleanerId));
  };

  const handleAssignSubstitute = (shiftId: string, cleanerId: string) => {
    persist(assignSubstitute(state, shiftId, cleanerId));
    setActiveShiftId(null);
  };

  const handleExecuteTwoStepSwap = (swapOption: TwoStepSwapOption) => {
    persist(executeTwoStepSwap(swapOption, state));
    setActiveShiftId(null);
  };

  const handleUnassignShift = (shiftId: string) => {
    persist(unassignShift(state, shiftId));
  };

  const handleDeleteShift = (shiftId: string) => {
    persist(deleteShift(state, shiftId));
    if (activeShiftId === shiftId) setActiveShiftId(null);
  };

  const handleCreateShift = (newShift: Shift) => {
    persist(createShift(state, newShift));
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
        SCORING_PRESETS[strategyPreset],
      )
    : [];
  const hasDirectEligible = activeEvaluations.some((e) => e.eligible);
  const activeTwoStepSwaps =
    activeShift && !hasDirectEligible
      ? findTwoStepSwaps(
          activeShift.id,
          state,
          SCORING_PRESETS[strategyPreset],
        )
      : [];
  const autoAssignPlan = showAutoAssignModal
    ? buildAutoAssignPlan(state, SCORING_PRESETS[strategyPreset])
    : null;

  const handleConfirmAutoAssign = () => {
    if (!autoAssignPlan) return;
    persist(
      applyAutoAssignPlan(
        autoAssignPlan,
        state,
        SCORING_PRESETS[strategyPreset],
      ),
    );
    setShowAutoAssignModal(false);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Kotova Dispatch — Sick-Leave Coverage Demo
            </h1>
            <p className="text-xs text-slate-500">
              Helsinki & Espoo • Constraint-Based Weighted Substitute Engine
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowReportModal(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100"
            >
              <FileText className="h-4 w-4" />
              Shift Briefing & PDF
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              New Shift
            </button>
            <button
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Demo Data
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {showGuide && (
          <div className="flex items-start justify-between gap-4 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-950">
            <div className="flex gap-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
              <div>
                <p className="font-semibold">Quick Test Guide (20 seconds):</p>
                <p className="mt-0.5 text-indigo-900">
                  1. Click <strong>Mark Sick</strong> on <strong>Maria K.</strong>{' '}
                  → 2. Click <strong>Find Ranked Substitute</strong> on{' '}
                  <strong>Korhonen Residence</strong> (13:00) to inspect the
                  Pitäjänmäki office key-safe detour, and on{' '}
                  <strong>Virtanen Family</strong> (09:30) to see a 2-step swap
                  scenario (move Anna M.&apos;s 09:30 shift to Mikko S., then
                  assign Anna M.).
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowGuide(false)}
              className="cursor-pointer text-xs font-medium text-indigo-700 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <KpiStrip cleaners={state.cleaners} shifts={state.shifts} />

        <ShiftBoard
          cleaners={state.cleaners}
          shifts={state.shifts}
          onToggleSick={handleToggleSick}
          onFindSubstitute={(shift) => setActiveShiftId(shift.id)}
          onUnassignShift={handleUnassignShift}
          onDeleteShift={handleDeleteShift}
          onPreviewAutoAssign={() => setShowAutoAssignModal(true)}
        />

        <IntegrationLogDrawer logs={state.logs} />
      </main>

      {autoAssignPlan && (
        <AutoAssignPlanModal
          plan={autoAssignPlan}
          strategyPreset={strategyPreset}
          onChangeStrategyPreset={setStrategyPreset}
          onConfirm={handleConfirmAutoAssign}
          onClose={() => setShowAutoAssignModal(false)}
        />
      )}

      {activeShift && (
        <SubstituteModal
          shift={activeShift}
          evaluations={activeEvaluations}
          twoStepSwaps={activeTwoStepSwaps}
          strategyPreset={strategyPreset}
          onChangeStrategyPreset={setStrategyPreset}
          onAssign={handleAssignSubstitute}
          onExecuteTwoStepSwap={handleExecuteTwoStepSwap}
          onClose={() => setActiveShiftId(null)}
        />
      )}

      {showCreateModal && (
        <CreateShiftModal
          cleaners={state.cleaners}
          shifts={state.shifts}
          onCreate={handleCreateShift}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {showReportModal && (
        <ShiftReportModal
          state={state}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
}