import type { AppState } from './types';
import { createInitialSeedState } from './seedData';

const STORAGE_KEY = 'kotova_shift_demo_v2';

export interface ScheduleRepository {
    getState(): Promise<AppState>;
    saveState(state: AppState): Promise<void>;
    reset(): Promise<AppState>;
}

function isValidAppState(data: unknown): data is AppState {
    if (!data || typeof data !== 'object') return false;
    const candidate = data as Partial<AppState>;
    if (
        !Array.isArray(candidate.cleaners) ||
        !Array.isArray(candidate.shifts) ||
        !Array.isArray(candidate.logs)
    ) {
        return false;
    }

    return candidate.shifts.every(
        (s) =>
            typeof s === 'object' &&
            s !== null &&
            'assignedCleanerId' in s &&
            'expectedCleanerId' in s
    );
}

export class LocalStorageScheduleRepository implements ScheduleRepository {
    async getState(): Promise<AppState> {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                return this.reset();
            }

            const parsed: unknown = JSON.parse(raw);
            if (!isValidAppState(parsed)) {
                return this.reset();
            }

            return parsed;
        } catch {
            return createInitialSeedState();
        }
    }

    async saveState(state: AppState): Promise<void> {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {
            // Ignore storage quota or private-browsing restrictions in demo mode
        }
    }

    async reset(): Promise<AppState> {
        const fresh = createInitialSeedState();
        await this.saveState(fresh);
        return fresh;
    }
}

export const scheduleRepository: ScheduleRepository =
    new LocalStorageScheduleRepository();