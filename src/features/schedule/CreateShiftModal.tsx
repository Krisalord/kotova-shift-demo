import { useState } from 'react';
import { X } from 'lucide-react';
import type { Cleaner, District, Shift } from '../../shared/types';
import { DISTRICTS } from '../../shared/travelMatrix';
import { evaluateSubstitutes } from '../reassignment/substituteEngine';

interface CreateShiftModalProps {
    cleaners: Cleaner[];
    shifts: Shift[];
    onCreate: (shift: Shift) => void;
    onClose: () => void;
}

function parseTimeToMinutes(timeStr: string): number {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
}

export function CreateShiftModal({
                                     cleaners,
                                     shifts,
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
    const [keyInfo, setKeyInfo] = useState('Door code 1234');
    const [error, setError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!customerName.trim() || !address.trim()) {
            setError('Customer name and address are required.');
            return;
        }

        const startMinutes = parseTimeToMinutes(startTime);
        const endMinutes = parseTimeToMinutes(endTime);
        if (endMinutes <= startMinutes) {
            setError('End time must be after start time.');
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
            keyInfo: keyInfo.trim() || 'Customer home',
        };

        if (cleanerId) {
            const [evaluation] = evaluateSubstitutes(
                { ...newShift, status: 'NEEDS_COVER', assignedCleanerId: null },
                cleaners.filter((c) => c.id === cleanerId),
                shifts
            );
            if (evaluation && !evaluation.eligible) {
                setError(
                    `Cannot assign ${evaluation.cleanerName}: ${evaluation.disqualificationReasons.join('; ')}`
                );
                return;
            }
        }

        onCreate(newShift);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-200 p-5">
                    <h2 className="text-lg font-semibold text-slate-900">
                        Create New Cleaning Shift
                    </h2>
                    <button
                        onClick={onClose}
                        className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 p-5 text-sm">
                    {error && (
                        <p className="rounded-lg bg-red-50 p-2.5 text-xs font-medium text-red-700">
                            {error}
                        </p>
                    )}

                    <div>
                        <label className="mb-1 block font-medium text-slate-700">
                            Customer Name
                        </label>
                        <input
                            type="text"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            placeholder="e.g., Lindqvist Family"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block font-medium text-slate-700">
                                Street Address
                            </label>
                            <input
                                type="text"
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                                placeholder="e.g., Vaasankatu 12"
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block font-medium text-slate-700">
                                District
                            </label>
                            <select
                                value={district}
                                onChange={(e) => setDistrict(e.target.value as District)}
                                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus:border-indigo-500 focus:outline-none"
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
                            <label className="mb-1 block font-medium text-slate-700">
                                Start Time
                            </label>
                            <input
                                type="time"
                                value={startTime}
                                onChange={(e) => setStartTime(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block font-medium text-slate-700">
                                End Time
                            </label>
                            <input
                                type="time"
                                value={endTime}
                                onChange={(e) => setEndTime(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block font-medium text-slate-700">
                            Assign Cleaner (leave blank for Needs Cover)
                        </label>
                        <select
                            value={assignedCleanerId}
                            onChange={(e) => setAssignedCleanerId(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus:border-indigo-500 focus:outline-none"
                        >
                            <option value="">Unassigned (Needs Cover)</option>
                            {cleaners
                                .filter((c) => c.status === 'AVAILABLE')
                                .map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block font-medium text-slate-700">
                            Access / Key Info
                        </label>
                        <input
                            type="text"
                            value={keyInfo}
                            onChange={(e) => setKeyInfo(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                        />
                    </div>

                    <div className="flex gap-5 pt-1">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-slate-700">
                            <input
                                type="checkbox"
                                checked={hasPets}
                                onChange={(e) => setHasPets(e.target.checked)}
                                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                            />
                            Has pets
                        </label>
                        <label className="inline-flex cursor-pointer items-center gap-2 text-slate-700">
                            <input
                                type="checkbox"
                                checked={requiresCar}
                                onChange={(e) => setRequiresCar(e.target.checked)}
                                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                            />
                            Requires car
                        </label>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="cursor-pointer rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
                        >
                            Create Shift
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}