import {
    AlertTriangle,
    CheckCircle2,
    FileDown,
    FileText,
    Lightbulb,
    X,
} from 'lucide-react';
import type { AppState } from '../../shared/types';
import {
    buildOperationalSnapshot,
    generateShiftBriefing,
} from './reportGenerator';

interface ShiftReportModalProps {
    state: AppState;
    onClose: () => void;
}

export function ShiftReportModal({ state, onClose }: ShiftReportModalProps) {
    const snapshot = buildOperationalSnapshot(state);
    const report = generateShiftBriefing(state);

    const handlePrintPdf = () => {
        window.print();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-xl">
                {/* Top Modal Controls (Hidden when printing PDF) */}
                <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-5">
                    <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-indigo-600" />
                        <div>
                            <h2 className="text-lg font-semibold text-slate-900">
                                Daily Shift Briefing
                            </h2>
                            <p className="text-xs text-slate-500">
                                Deterministic operational summary ready for PDF export
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handlePrintPdf}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                        >
                            <FileDown className="h-3.5 w-3.5" />
                            Download PDF
                        </button>

                        <button
                            type="button"
                            onClick={onClose}
                            className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                {/* Printable PDF Report Document */}
                <div
                    id="printable-shift-report"
                    className="flex-1 space-y-5 overflow-y-auto p-6 text-slate-900"
                >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                        <div>
                            <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
                                Kotova Operations • Daily Dispatch Briefing
                            </p>
                            <h3 className="mt-1 text-xl font-bold text-slate-900">
                                {report.headline}
                            </h3>
                            <p className="mt-1 text-xs text-slate-500">
                                Date: {snapshot.date} • Generated at {report.generatedAt}
                            </p>
                        </div>
                    </div>

                    {/* Compact Metrics Strip inside Report */}
                    <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                        <div>
                            <p className="text-xs text-slate-500">Covered Shifts</p>
                            <p className="text-lg font-bold text-slate-900">
                                {snapshot.coveredShiftsCount} / {snapshot.totalShifts} (
                                {snapshot.totalScheduledHours}h)
                            </p>
                        </div>
                        <div>
                            <p className="text-xs text-slate-500">Needs Cover</p>
                            <p className="text-lg font-bold text-slate-900">
                                {snapshot.uncoveredShifts.length}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs text-slate-500">Active Workforce</p>
                            <p className="text-lg font-bold text-slate-900">
                                {snapshot.availableCleaners} / {snapshot.totalCleaners}
                            </p>
                        </div>
                    </div>

                    {/* Executive Summary */}
                    <div>
                        <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                            Executive Summary
                        </h4>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                            {report.executiveSummary}
                        </p>
                    </div>

                    {/* Coverage & Reassignments */}
                    <div>
                        <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            Coverage & Reassignment Log
                        </h4>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                            {report.coverageActions.map((item, i) => (
                                <li key={i}>{item}</li>
                            ))}
                        </ul>
                    </div>

                    {/* Operational Risks */}
                    <div>
                        <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                            Operational Risks & Attention Items
                        </h4>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                            {report.operationalRisks.map((item, i) => (
                                <li key={i}>{item}</li>
                            ))}
                        </ul>
                    </div>

                    {/* Supervisor Recommendations */}
                    <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                        <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-indigo-900 uppercase">
                            <Lightbulb className="h-3.5 w-3.5 text-indigo-600" />
                            Recommended Supervisor Actions
                        </h4>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-indigo-950">
                            {report.recommendations.map((item, i) => (
                                <li key={i}>{item}</li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}