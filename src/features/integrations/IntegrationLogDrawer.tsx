import { Send } from 'lucide-react';
import type { IntegrationLogEntry } from '../../shared/types';
import { type Lang, t } from '../../i18n';

interface IntegrationLogDrawerProps {
  logs: IntegrationLogEntry[];
  lang?: Lang;
}

export function IntegrationLogDrawer({
  logs,
  lang = 'en',
}: IntegrationLogDrawerProps) {
  const getChannelLabel = (channel: IntegrationLogEntry['channel']) => {
    switch (channel) {
      case 'SMS_CLEANER':
        return t(lang, 'logs.channel.SMS_CLEANER');
      case 'SMS_CUSTOMER':
        return t(lang, 'logs.channel.SMS_CUSTOMER');
      case 'SYSTEM':
        return t(lang, 'logs.channel.SYSTEM');
    }
  };

  return (
    <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Send className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
          <h2 className="font-semibold text-[var(--text-primary)]">
            {t(lang, 'logs.title')}
          </h2>
        </div>
        <span className="text-xs text-[var(--text-secondary)]">
          {t(lang, 'logs.gatewayLabel')}
        </span>
      </div>

      <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
        {logs.length === 0 ? (
          <p className="py-4 text-center text-xs text-[var(--text-muted)]">
            {t(lang, 'logs.emptyState')}
          </p>
        ) : (
          logs.map((entry) => (
            <div
              key={entry.id}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                    {entry.timestamp}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 font-semibold ${
                      entry.channel === 'SMS_CLEANER'
                        ? 'border-[var(--brand-soft-border)] bg-[var(--brand-soft-bg)] text-[var(--brand-soft-text)]'
                        : entry.channel === 'SMS_CUSTOMER'
                          ? 'border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] text-[var(--status-ok-text)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {getChannelLabel(entry.channel)}
                  </span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {t(lang, 'logs.toRecipient', { recipient: entry.recipient })}
                  </span>
                </div>
                <span
                  className={`ml-auto shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold tracking-wide ${
                    entry.status === 'DELIVERED'
                      ? 'border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] text-[var(--status-ok-text)]'
                      : 'border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-text)]'
                  }`}
                >
                  {entry.status}
                </span>
              </div>
              <p className="mt-1.5 text-[var(--text-secondary)]">
                {entry.message}
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}