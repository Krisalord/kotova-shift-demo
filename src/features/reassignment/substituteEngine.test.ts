import { describe, it, expect } from 'vitest';
import { evaluateSubstitutes } from './substituteEngine';
import type { Cleaner, Shift } from '../../shared/types';

const targetShift: Shift = {
    id: 'shift-target',
    homeId: 'home-kallio-1',
    customerName: 'Virtanen Family',
    address: 'Hämeentie 15',
    district: 'Kallio',
    startMinutes: 600, // 10:00
    endMinutes: 720,   // 12:00
    status: 'NEEDS_COVER',
    assignedCleanerId: null,
    expectedCleanerId: 'c-sick',
    hasPets: true,
    requiresCar: false,
    keyInfo: 'Door code 1234',
};

describe('evaluateSubstitutes', () => {
    it('disqualifies cleaners with pet allergy when home has pets', () => {
        const allergicCleaner: Cleaner = {
            id: 'c-allergic',
            name: 'Mikko',
            status: 'AVAILABLE',
            hasPetAllergy: true,
            hasCar: true,
            pastVisitsByHome: {},
        };

        const [result] = evaluateSubstitutes(
            targetShift,
            [allergicCleaner],
            [targetShift]
        );
        expect(result.eligible).toBe(false);
        expect(result.disqualificationReasons[0]).toContain('Pet allergy');
    });

    it('disqualifies cleaners without a car when shift requires a car', () => {
        const transitCleaner: Cleaner = {
            id: 'c-transit',
            name: 'Laura',
            status: 'AVAILABLE',
            hasPetAllergy: false,
            hasCar: false,
            pastVisitsByHome: {},
        };

        const carShift: Shift = { ...targetShift, hasPets: false, requiresCar: true };
        const [result] = evaluateSubstitutes(carShift, [transitCleaner], [carShift]);

        expect(result.eligible).toBe(false);
        expect(result.disqualificationReasons[0]).toContain('Requires car');
    });

    it('disqualifies cleaners when travel time from previous shift exceeds gap', () => {
        const cleaner: Cleaner = {
            id: 'c-far',
            name: 'Laura',
            status: 'AVAILABLE',
            hasPetAllergy: false,
            hasCar: false,
            pastVisitsByHome: {},
        };

        const prevShift: Shift = {
            ...targetShift,
            id: 'shift-prev',
            district: 'Leppävaara',
            startMinutes: 480,
            endMinutes: 580,
            status: 'SCHEDULED',
            assignedCleanerId: 'c-far',
            hasPets: false,
        };

        const [result] = evaluateSubstitutes(
            targetShift,
            [cleaner],
            [targetShift, prevShift]
        );
        expect(result.eligible).toBe(false);
        expect(result.disqualificationReasons[0]).toContain(
            'Travel conflict from Leppävaara'
        );
    });

    it('disqualifies cleaners when travel time to following shift exceeds gap', () => {
        const cleaner: Cleaner = {
            id: 'c-next-conflict',
            name: 'Laura',
            status: 'AVAILABLE',
            hasPetAllergy: false,
            hasCar: false,
            pastVisitsByHome: {},
        };

        // Target ends at 12:00 (720) in Kallio; Tapiola needs 30 min, next starts at 12:20 (740)
        const nextShift: Shift = {
            ...targetShift,
            id: 'shift-next',
            district: 'Tapiola',
            startMinutes: 740,
            endMinutes: 840,
            status: 'SCHEDULED',
            assignedCleanerId: 'c-next-conflict',
            hasPets: false,
        };

        const [result] = evaluateSubstitutes(
            targetShift,
            [cleaner],
            [targetShift, nextShift]
        );
        expect(result.eligible).toBe(false);
        expect(result.disqualificationReasons[0]).toContain(
            'Travel conflict to Tapiola'
        );
    });

    it('allows a cleaner when transit gap equals exact travel duration (boundary)', () => {
        const cleaner: Cleaner = {
            id: 'c-exact',
            name: 'Laura',
            status: 'AVAILABLE',
            hasPetAllergy: false,
            hasCar: false,
            pastVisitsByHome: {},
        };

        // Töölö -> Kallio takes exactly 10 min; prev ends at 590 (09:50), target starts at 600 (10:00)
        const prevShift: Shift = {
            ...targetShift,
            id: 'shift-exact-prev',
            district: 'Töölö',
            startMinutes: 480,
            endMinutes: 590,
            status: 'SCHEDULED',
            assignedCleanerId: 'c-exact',
            hasPets: false,
        };

        const nonPetTarget: Shift = { ...targetShift, hasPets: false };
        const [result] = evaluateSubstitutes(
            nonPetTarget,
            [cleaner],
            [nonPetTarget, prevShift]
        );
        expect(result.eligible).toBe(true);
    });

    it('ranks a familiar cleaner slightly farther away higher than a closer stranger', () => {
        const familiarCleaner: Cleaner = {
            id: 'c-familiar',
            name: 'Anna',
            status: 'AVAILABLE',
            hasPetAllergy: false,
            hasCar: false,
            pastVisitsByHome: { 'home-kallio-1': 2 },
        };

        const closerStranger: Cleaner = {
            id: 'c-stranger',
            name: 'Pekka',
            status: 'AVAILABLE',
            hasPetAllergy: false,
            hasCar: false,
            pastVisitsByHome: {},
        };

        const annaPrev: Shift = {
            ...targetShift,
            id: 's-anna',
            district: 'Töölö',
            startMinutes: 480,
            endMinutes: 570,
            status: 'SCHEDULED',
            assignedCleanerId: 'c-familiar',
            hasPets: false,
        };

        const pekkaPrev: Shift = {
            ...targetShift,
            id: 's-pekka',
            district: 'Kallio',
            startMinutes: 480,
            endMinutes: 570,
            status: 'SCHEDULED',
            assignedCleanerId: 'c-stranger',
            hasPets: false,
        };

        const results = evaluateSubstitutes(
            targetShift,
            [closerStranger, familiarCleaner],
            [targetShift, annaPrev, pekkaPrev]
        );

        expect(results[0].cleanerId).toBe('c-familiar');
        expect(results[0].score).toBeGreaterThan(results[1].score);
    });

    it('applies a workload penalty when taking the shift exceeds 7.5 hours', () => {
        const busyCleaner: Cleaner = {
            id: 'c-busy',
            name: 'Pekka',
            status: 'AVAILABLE',
            hasPetAllergy: false,
            hasCar: true,
            pastVisitsByHome: {},
        };

        const longShift: Shift = {
            ...targetShift,
            id: 's-long',
            district: 'Kallio',
            startMinutes: 180, // 03:00
            endMinutes: 540,   // 09:00 (6 hours already worked)
            status: 'SCHEDULED',
            assignedCleanerId: 'c-busy',
            hasPets: false,
        };

        const nonPetTarget: Shift = { ...targetShift, hasPets: false };
        const [result] = evaluateSubstitutes(
            nonPetTarget,
            [busyCleaner],
            [nonPetTarget, longShift]
        );

        expect(result.eligible).toBe(true);
        expect(
            result.reasons.some((r) => r.points === -10 && r.label.includes('7.5h'))
        ).toBe(true);
    });
});