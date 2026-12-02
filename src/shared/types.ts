export type District =
    | 'Kallio'
    | 'Töölö'
    | 'Kamppi'
    | 'Pasila'
    | 'Tapiola'
    | 'Leppävaara';

export type CleanerStatus = 'AVAILABLE' | 'SICK';

export type ShiftStatus =
    | 'SCHEDULED'
    | 'IN_PROGRESS'
    | 'COMPLETED'
    | 'NEEDS_COVER';

export interface Cleaner {
    id: string;
    name: string;
    status: CleanerStatus;
    hasPetAllergy: boolean;
    hasCar: boolean;
    /** Map of homeId -> number of previous visits (used for familiarity bonus) */
    pastVisitsByHome: Record<string, number>;
}

export interface Shift {
    id: string;
    homeId: string;
    customerName: string;
    address: string;
    district: District;
    /** Minutes from midnight (e.g., 09:00 = 540) */
    startMinutes: number;
    /** Minutes from midnight (e.g., 11:30 = 690) */
    endMinutes: number;
    status: ShiftStatus;
    assignedCleanerId: string | null;
    expectedCleanerId: string | null;
    hasPets: boolean;
    requiresCar: boolean;
    keyInfo: string;
    notes?: string;
}

export interface ScoreReason {
    label: string;
    points: number;
}

export interface SubstituteEvaluation {
    cleanerId: string;
    cleanerName: string;
    eligible: boolean;
    score: number;
    reasons: ScoreReason[];
    disqualificationReasons: string[];
}

export interface IntegrationLogEntry {
    id: string;
    timestamp: string;
    channel: 'SMS_CLEANER' | 'SMS_CUSTOMER' | 'SYSTEM';
    recipient: string;
    message: string;
    idempotencyKey: string;
    status: 'DELIVERED' | 'FAILED';
}

export interface AppState {
    cleaners: Cleaner[];
    shifts: Shift[];
    logs: IntegrationLogEntry[];
}