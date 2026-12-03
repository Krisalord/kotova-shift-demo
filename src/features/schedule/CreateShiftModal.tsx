import { useState } from 'react';
import { X } from 'lucide-react';
import type { Cleaner, District, KeyLocation, Shift } from '../../shared/types';
import { DISTRICTS } from '../../shared/travelMatrix';
import {
  type Lang,
  formatDisqualificationBlock,
  t,
  translateKeyLocation,
} from '../../i18n';
import { evaluateSubstitutes } from '../reassignment/substituteEngine';

interface CreateShiftModalProps {
  cleaners: Cleaner[];
  shifts: Shift[];
  lang?: Lang;
  onCreate: (shift: Shift) => void;
  onClose: () => void;
}

const KEY_LOCATIONS: readonly KeyLocation[] = [
  'CUSTOMER_HOME',
  'OFFICE',
  'CLEANER',
];

function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function CreateShiftModal({
  cleaners,
  shifts,
  lang = 'en',
  onCreate,
  onClose,
}: CreateShiftModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState<District>('Kallio');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('12:00');
  const [assignedCleanerId, setAssignedCleanerId] = useState('');
  const [hasPets, setHasPets] = useState(false);
  const [requiresCar, setRequiresCar] = useState(false);
  const [keyLocation, setKeyLocation] = useState<KeyLocation>('CUSTOMER_HOME');
  const [keyInfo, setKeyInfo] = useState(
    t(lang, 'createShiftModal.defaultKeyInfo'),
  );
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !address.trim()) {
      setError(t(lang, 'createShiftModal.errRequired'));
      return;
    }

    const startMinutes = parseTimeToMinutes(startTime);
    const endMinutes = parseTimeToMinutes(endTime);
    if (endMinutes <= startMinutes) {
      setError(t(lang, 'createShiftModal.errEndAfterStart'));
      return;
    }

    const cleanerId = assignedCleanerId || null;

    const newShift: Shift = {
      id: `s-${crypto.randomUUID().slice(0, 8)}`,
      homeId: `home-${crypto.randomUUID().slice(0, 6)}`,
      customerName: customerName.trim(),
      address: address.trim(),
      district,
      startMinutes,
      endMinutes,
      status: cleanerId ? 'SCHEDULED' : 'NEEDS_COVER',
      assignedCleanerId: cleanerId,
      expectedCleanerId: cleanerId,
      hasPets,
      requiresCar,
      keyLocation,
      keyInfo: keyInfo.trim() || t(lang, 'createShiftModal.fallbackKeyInfo'),
    };

    if (cleanerId) {
      const [evaluation] = evaluateSubstitutes(
        { ...newShift, status: 'NEEDS_COVER', assignedCleanerId: null },
        cleaners.filter((c) => c.id === cleanerId),
        shifts,
      );
      if (evaluation && !evaluation.eligible) {
        const reasons = evaluation.disqualificationBlocks
          .map((block) => formatDisqualificationBlock(lang, block))
          .join('; ');
        setError(
          t(lang, 'createShiftModal.errCannotAssign', {
            cleaner: evaluation.cleanerName,
            reasons,
          }),
        );
        return;
      }
    }

    onCreate(newShift);
  };

  const fieldClassName =
    'w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      style={{ backgroundColor: 'var(--backdrop)' }}
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] p-4 sm:p-5">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            {t(lang, 'createShiftModal.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'createShiftModal.cancel')}
            className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-4 text-sm sm:p-5">
          {error && (
            <p className="rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-2.5 text-xs font-medium text-[var(--status-danger-text)]">
              {error}
            </p>
          )}

          <div>
            <label className="mb-1 block font-medium text-[var(--text-primary)]">
              {t(lang, 'createShiftModal.customerName')}
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={t(lang, 'createShiftModal.customerPlaceholder')}
              className={fieldClassName}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-[var(--text-primary)]">
                {t(lang, 'createShiftModal.address')}
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t(lang, 'createShiftModal.addressPlaceholder')}
                className={fieldClassName}
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[var(--text-primary)]">
                {t(lang, 'createShiftModal.district')}
              </label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value as District)}
                className={fieldClassName}
              >
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-medium text-[var(--text-primary)]">
                {t(lang, 'createShiftModal.startTime')}
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={`${fieldClassName} tabular-nums`}
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[var(--text-primary)]">
                {t(lang, 'createShiftModal.endTime')}
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className={`${fieldClassName} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-medium text-[var(--text-primary)]">
              {t(lang, 'createShiftModal.assignCleaner')}
            </label>
            <select
              value={assignedCleanerId}
              onChange={(e) => setAssignedCleanerId(e.target.value)}
              className={fieldClassName}
            >
              <option value="">
                {t(lang, 'createShiftModal.unassignedOption')}
              </option>
              {cleaners
                .filter((c) => c.status === 'AVAILABLE')
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-[var(--text-primary)]">
                {t(lang, 'createShiftModal.keyCustody')}
              </label>
              <select
                value={keyLocation}
                onChange={(e) => setKeyLocation(e.target.value as KeyLocation)}
                className={fieldClassName}
              >
                {KEY_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {translateKeyLocation(lang, loc)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium text-[var(--text-primary)]">
                {t(lang, 'createShiftModal.keyInfo')}
              </label>
              <input
                type="text"
                value={keyInfo}
                onChange={(e) => setKeyInfo(e.target.value)}
                className={fieldClassName}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={hasPets}
                onChange={(e) => setHasPets(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border-subtle)] accent-[var(--brand-primary)]"
              />
              {t(lang, 'createShiftModal.hasPets')}
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={requiresCar}
                onChange={(e) => setRequiresCar(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border-subtle)] accent-[var(--brand-primary)]"
              />
              {t(lang, 'createShiftModal.requiresCar')}
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 font-medium text-[var(--text-primary)] transition hover:border-[var(--brand-primary)]"
            >
              {t(lang, 'createShiftModal.cancel')}
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-[var(--brand-primary)] px-4 py-2 font-medium text-[var(--text-on-brand)] transition hover:bg-[var(--brand-primary-hover)]"
            >
              {t(lang, 'createShiftModal.submit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}