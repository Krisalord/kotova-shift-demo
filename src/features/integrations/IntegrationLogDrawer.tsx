import { Send } from 'lucide-react';
import type { IntegrationLogEntry } from '../../shared/types';

interface IntegrationLogDrawerProps {
    logs: IntegrationLogEntry[];
}

export function IntegrationLogDrawer({ logs }: IntegrationLogDrawerProps) {
    return (
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Send className="h-4 w-4 text-indigo-600" />
                    <h2 className="font-semibold text-slate-900">
                        Automation & Outbound Integration Log
                    </h2>
                </div>
                <span className="text-xs text-slate-500">
          Simulated SMS / Webhook Gateway
        </span>
            </div>

            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {logs.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">
                        No dispatch events yet. Mark a cleaner sick or assign a substitute
                        to see live system and SMS logs.
                    </p>
                ) : (
                    logs.map((entry) => (
                        <div
                            key={entry.id}
                            className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                  <span className="font-mono text-slate-500">
                    {entry.timestamp}
                  </span>
                                    <span
                                        className={`rounded px-1.5 py-0.5 font-semibold ${
                                            entry.channel === 'SMS_CLEANER'
                                                ? 'bg-indigo-100 text-indigo-700'
                                                : entry.channel === 'SMS_CUSTOMER'
                                                    ? 'bg-emerald-100 text-emerald-700'
                                                    : 'bg-slate-200 text-slate-700'
                                        }`}
                                    >
                    {entry.channel}
                  </span>
                                    <span className="font-medium text-slate-800">
                    To: {entry.recipient}
                  </span>
                                </div>
                                <span className="font-mono text-[11px] text-slate-400">
                  key: {entry.idempotencyKey} • {entry.status}
                </span>
                            </div>
                            <p className="mt-1.5 text-slate-700">{entry.message}</p>
                        </div>
                    ))
                )}
            </div>
        </section>
    );
}