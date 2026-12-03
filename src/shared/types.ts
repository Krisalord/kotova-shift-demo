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

export type KeyLocation = 'OFFICE' | 'CLEANER' | 'CUSTOMER_HOME';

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
  keyLocation: KeyLocation;
  keyInfo: string;
  notes?: string;
}

export type ScoreReasonCode =
  | 'CONTINUITY_VISITS'
  | 'TRAVEL_FROM_PREV'
  | 'FIRST_SHIFT_OF_DAY'
  | 'TRAVEL_TO_NEXT'
  | 'NO_FOLLOWING_CONFLICT'
  | 'KEY_DETOUR_REQUIRED'
  | 'DIRECT_KEY_ACCESS'
  | 'EXCEEDS_DAILY_WORKLOAD'
  | 'WORKLOAD_HEADROOM';

export interface ScoreReason {
  label: string;
  points: number;
  code?: ScoreReasonCode;
  params?: Record<string, string | number>;
}

export interface ScoringWeights {
  proximity: number;
  continuity: number;
  keyReadiness: number;
  workloadBalance: number;
}

export type DispatchStrategyPreset =
  | 'BALANCED'
  | 'FASTEST_ARRIVAL'
  | 'CUSTOMER_CONTINUITY';

export interface ScoreFactorBreakdown {
  factor: number;
  weight: number;
  points: number;
}

export interface ScoreBreakdown {
  proximity: ScoreFactorBreakdown;
  continuity: ScoreFactorBreakdown;
  keyReadiness: ScoreFactorBreakdown;
  workloadBalance: ScoreFactorBreakdown;
}

export type DisqualificationReasonCode =
  | 'CLEANER_UNAVAILABLE'
  | 'PET_ALLERGY'
  | 'CAR_REQUIRED'
  | 'SHIFT_OVERLAP'
  | 'TRAVEL_CONFLICT_PREV'
  | 'TRAVEL_CONFLICT_NEXT'
  | 'KEY_DETOUR_TRAVEL_CONFLICT';

export type DisqualificationBlock =
  | { code: 'CLEANER_UNAVAILABLE'; message: string }
  | { code: 'PET_ALLERGY'; message: string }
  | { code: 'CAR_REQUIRED'; message: string }
  | {
      code: 'SHIFT_OVERLAP';
      overlappingShiftId: string;
      overlapStartMinutes: number;
      overlapEndMinutes: number;
      message: string;
    }
  | {
      code: 'TRAVEL_CONFLICT_PREV';
      fromDistrict: District;
      toDistrict: District;
      travelMinutes: number;
      keyDetourMinutes: number;
      requiredMinutes: number;
      availableGapMinutes: number;
      message: string;
    }
  | {
      code: 'KEY_DETOUR_TRAVEL_CONFLICT';
      fromDistrict: District;
      toDistrict: District;
      travelMinutes: number;
      keyDetourMinutes: number;
      requiredMinutes: number;
      availableGapMinutes: number;
      message: string;
    }
  | {
      code: 'TRAVEL_CONFLICT_NEXT';
      fromDistrict: District;
      toDistrict: District;
      travelMinutes: number;
      requiredMinutes: number;
      availableGapMinutes: number;
      message: string;
    };

export interface SubstituteEvaluation {
  cleanerId: string;
  cleanerName: string;
  eligible: boolean;
  score: number;
  scoreBreakdown: ScoreBreakdown;
  requiresKeyPickup: boolean;
  keyDetourMinutes: number;
  reasons: ScoreReason[];
  disqualificationBlocks: DisqualificationBlock[];
  disqualificationReasons: string[];
}

export interface SwapLeg {
  shiftId: string;
  shiftCustomerName: string;
  shiftDistrict: District;
  startMinutes: number;
  endMinutes: number;
  fromCleanerId: string | null;
  fromCleanerName: string | null;
  toCleanerId: string;
  toCleanerName: string;
  score: number;
  scoreBreakdown: ScoreBreakdown;
  requiresKeyPickup: boolean;
  keyDetourMinutes: number;
}

export interface TwoStepSwapOption {
  id: string;
  targetShiftId: string;
  displacedShiftId: string;
  leg1: SwapLeg;
  leg2: SwapLeg;
  requiresKeyPickup: boolean;
  totalKeyDetourMinutes: number;
  combinedScore: number;
}

export interface TimeShiftOption {
  shiftId: string;
  originalStartMinutes: number;
  originalEndMinutes: number;
  newStartTime: number;
  newEndTime: number;
  delayMinutes: number;
  candidate: SubstituteEvaluation;
}

export interface DirectAssignStep {
  kind: 'DIRECT';
  shiftId: string;
  customerName: string;
  district: District;
  startMinutes: number;
  endMinutes: number;
  fromCleanerId: string | null;
  fromCleanerName: string | null;
  cleanerId: string;
  cleanerName: string;
  score: number;
  scoreBreakdown: ScoreBreakdown;
  requiresKeyPickup: boolean;
  keyDetourMinutes: number;
  queuedSmsCount: number;
}

export interface TwoStepSwapPlanStep {
  kind: 'TWO_STEP_SWAP';
  shiftId: string;
  swapOption: TwoStepSwapOption;
  queuedSmsCount: number;
}

export type AutoAssignPlanStep = DirectAssignStep | TwoStepSwapPlanStep;

export interface UnresolvedShiftReason {
  cleanerId: string;
  cleanerName: string;
  blocks: DisqualificationBlock[];
}

export interface UnresolvedShiftPlanItem {
  shiftId: string;
  customerName: string;
  district: District;
  startMinutes: number;
  endMinutes: number;
  blockCodes: DisqualificationReasonCode[];
  candidateBlocks: UnresolvedShiftReason[];
}

export interface AutoAssignPlanSummary {
  totalUncovered: number;
  directMovesCount: number;
  twoStepSwapsCount: number;
  timeShiftCoversCount: number;
  totalCoveredCount: number;
  unresolvedCount: number;
  totalKeyDetourMinutes: number;
  keyPickupCount: number;
  queuedSmsCount: number;
}

export interface AutoAssignPlan {
  steps: AutoAssignPlanStep[];
  timeShiftCovers: TimeShiftOption[];
  unresolvedShifts: UnresolvedShiftPlanItem[];
  summary: AutoAssignPlanSummary;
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