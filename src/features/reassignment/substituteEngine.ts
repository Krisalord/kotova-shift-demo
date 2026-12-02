import type {
    Cleaner,
    ScoreReason,
    Shift,
    SubstituteEvaluation,
} from '../../shared/types';
import { formatMinutes, getTravelTimeMinutes } from '../../shared/travelMatrix';

const BASE_SCORE = 50;
const MAX_DAILY_WORK_MINUTES = 450; // 7.5 hours

export function evaluateSubstitutes(
    targetShift: Shift,
    cleaners: Cleaner[],
    allShifts: Shift[]
): SubstituteEvaluation[] {
    const evaluations = cleaners.map((cleaner) =>
        evaluateSingleCleaner(targetShift, cleaner, allShifts)
    );

    return evaluations.sort((a, b) => {
        if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
        if (a.eligible && b.eligible && b.score !== a.score) {
            return b.score - a.score;
        }
        return a.cleanerName.localeCompare(b.cleanerName);
    });
}

function evaluateSingleCleaner(
    target: Shift,
    cleaner: Cleaner,
    allShifts: Shift[]
): SubstituteEvaluation {
    const cleanerShifts = getCleanerActiveShifts(cleaner.id, target.id, allShifts);
    const { prevShift, nextShift } = findAdjacentShifts(cleanerShifts, target);

    const disqualifications = evaluateHardConstraints(
        target,
        cleaner,
        cleanerShifts,
        prevShift,
        nextShift
    );

    if (disqualifications.length > 0) {
        return {
            cleanerId: cleaner.id,
            cleanerName: cleaner.name,
            eligible: false,
            score: 0,
            reasons: [],
            disqualificationReasons: disqualifications,
        };
    }

    const { score, reasons } = calculateSoftScore(
        target,
        cleaner,
        cleanerShifts,
        prevShift,
        nextShift
    );

    return {
        cleanerId: cleaner.id,
        cleanerName: cleaner.name,
        eligible: true,
        score,
        reasons,
        disqualificationReasons: [],
    };
}

function getCleanerActiveShifts(
    cleanerId: string,
    targetShiftId: string,
    allShifts: Shift[]
): Shift[] {
    return allShifts
        .filter(
            (s) =>
                s.assignedCleanerId === cleanerId &&
                s.id !== targetShiftId &&
                s.status !== 'NEEDS_COVER'
        )
        .sort((a, b) => a.startMinutes - b.startMinutes);
}

function findAdjacentShifts(
    cleanerShifts: Shift[],
    target: Shift
): { prevShift: Shift | undefined; nextShift: Shift | undefined } {
    const prevShift = [...cleanerShifts]
        .reverse()
        .find((s) => s.endMinutes <= target.startMinutes);

    const nextShift = cleanerShifts.find(
        (s) => s.startMinutes >= target.endMinutes
    );

    return { prevShift, nextShift };
}

function evaluateHardConstraints(
    target: Shift,
    cleaner: Cleaner,
    cleanerShifts: Shift[],
    prevShift: Shift | undefined,
    nextShift: Shift | undefined
): string[] {
    const disqualifications: string[] = [];

    if (cleaner.status !== 'AVAILABLE') {
        disqualifications.push('Marked as sick / unavailable');
    }

    if (target.hasPets && cleaner.hasPetAllergy) {
        disqualifications.push('Pet allergy (pets at home)');
    }

    if (target.requiresCar && !cleaner.hasCar) {
        disqualifications.push('Requires car (cleaner has no car)');
    }

    const overlappingShift = cleanerShifts.find(
        (s) => s.startMinutes < target.endMinutes && s.endMinutes > target.startMinutes
    );
    if (overlappingShift) {
        disqualifications.push(
            `Overlaps with shift at ${formatMinutes(overlappingShift.startMinutes)}–${formatMinutes(overlappingShift.endMinutes)}`
        );
    }

    if (prevShift) {
        const travelNeeded = getTravelTimeMinutes(prevShift.district, target.district);
        const gap = target.startMinutes - prevShift.endMinutes;
        if (gap < travelNeeded) {
            disqualifications.push(
                `Travel conflict from ${prevShift.district}: needs ${travelNeeded} min, only ${gap} min gap`
            );
        }
    }

    if (nextShift) {
        const travelNeeded = getTravelTimeMinutes(target.district, nextShift.district);
        const gap = nextShift.startMinutes - target.endMinutes;
        if (gap < travelNeeded) {
            disqualifications.push(
                `Travel conflict to ${nextShift.district}: needs ${travelNeeded} min, only ${gap} min gap`
            );
        }
    }

    return disqualifications;
}

function calculateSoftScore(
    target: Shift,
    cleaner: Cleaner,
    cleanerShifts: Shift[],
    prevShift: Shift | undefined,
    nextShift: Shift | undefined
): { score: number; reasons: ScoreReason[] } {
    const reasons: ScoreReason[] = [];

    const previousVisits = cleaner.pastVisitsByHome[target.homeId] ?? 0;
    if (previousVisits > 0) {
        reasons.push({
            label: `Cleaned here ${previousVisits}x before`,
            points: Math.min(previousVisits * 15, 30),
        });
    }

    reasons.push(
        prevShift
            ? scoreTravel(
                getTravelTimeMinutes(prevShift.district, target.district),
                `from ${prevShift.district}`,
                true
            )
            : { label: 'First shift of the day', points: 25 }
    );

    reasons.push(
        nextShift
            ? scoreTravel(
                getTravelTimeMinutes(target.district, nextShift.district),
                `to ${nextShift.district}`,
                false
            )
            : { label: 'No following shift conflict', points: 15 }
    );

    const existingMinutes = cleanerShifts.reduce(
        (sum, s) => sum + (s.endMinutes - s.startMinutes),
        0
    );
    if (existingMinutes + (target.endMinutes - target.startMinutes) > MAX_DAILY_WORK_MINUTES) {
        reasons.push({ label: 'Exceeds 7.5h daily workload', points: -10 });
    }

    const score = reasons.reduce((sum, r) => sum + r.points, BASE_SCORE);
    return { score, reasons };
}

function scoreTravel(
    minutes: number,
    directionLabel: string,
    isPrimary: boolean
): ScoreReason {
    if (minutes <= 5) {
        return {
            label: `Same district (${minutes} min ${directionLabel})`,
            points: isPrimary ? 25 : 15,
        };
    }
    if (minutes <= 15) {
        return {
            label: `Nearby (${minutes} min ${directionLabel})`,
            points: isPrimary ? 15 : 10,
        };
    }
    if (minutes <= 30) {
        return {
            label: `Moderate travel (${minutes} min ${directionLabel})`,
            points: isPrimary ? 5 : 0,
        };
    }
    return {
        label: `Long travel (${minutes} min ${directionLabel})`,
        points: -10,
    };
}