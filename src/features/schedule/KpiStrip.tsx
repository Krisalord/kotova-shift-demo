import { AlertTriangle, CalendarCheck, Users } from 'lucide-react';
import type { Cleaner, Shift } from '../../shared/types';

interface KpiStripProps {
    cleaners: Cleaner[];
    shifts: Shift[];
}

export function KpiStrip({ cleaners, shifts }: KpiStripProps) {
    const needsCoverCount = shifts.filter((s) => s.status === 'NEEDS_COVER').length;
    const availableCleaners = cleaners.filter((c) => c.status === 'AVAILABLE').length;

    return (
        <section className="grid gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="rounded-lg bg-slate-100 p-2.5 text-slate-700">
                    <CalendarCheck className="h-5 w-5" />
                </div>
                <div>
                    <p className="text-xs font-medium text-slate-500">Total Shifts</p>
                    <p className="text-xl font-bold text-slate-900">{shifts.length}</p>
                </div>
            </div>

            <div
                className={`flex items-center gap-3 rounded-xl border p-4 shadow-sm ${
                    needsCoverCount > 0
                        ? 'border-red-200 bg-red-50/70'
                        : 'border-slate-200 bg-white'
                }`}
            >
                <div
                    className={`rounded-lg p-2.5 ${
                        needsCoverCount > 0
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-100 text-emerald-700'
                    }`}
                >
                    <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                    <p className="text-xs font-medium text-slate-500">Needs Cover</p>
                    <p
                        className={`text-xl font-bold ${
                            needsCoverCount > 0 ? 'text-red-700' : 'text-emerald-700'
                        }`}
                    >
                        {needsCoverCount}
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="rounded-lg bg-indigo-100 p-2.5 text-indigo-700">
                    <Users className="h-5 w-5" />
                </div>
                <div>
                    <p className="text-xs font-medium text-slate-500">Active Workforce</p>
                    <p className="text-xl font-bold text-slate-900">
                        {availableCleaners} / {cleaners.length}
                    </p>
                </div>
            </div>
        </section>
    );
}