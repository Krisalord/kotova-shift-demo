import type { District } from './types';

export const TRAVEL_TIME_MINUTES: Record<District, Record<District, number>> = {
    Kallio:     { Kallio: 5,  Töölö: 10, Kamppi: 12, Pasila: 10, Tapiola: 30, Leppävaara: 35 },
    Töölö:      { Kallio: 10, Töölö: 5,  Kamppi: 8,  Pasila: 10, Tapiola: 22, Leppävaara: 25 },
    Kamppi:     { Kallio: 12, Töölö: 8,  Kamppi: 5,  Pasila: 15, Tapiola: 20, Leppävaara: 25 },
    Pasila:     { Kallio: 10, Töölö: 10, Kamppi: 15, Pasila: 5,  Tapiola: 28, Leppävaara: 20 },
    Tapiola:    { Kallio: 30, Töölö: 22, Kamppi: 20, Pasila: 28, Tapiola: 5,  Leppävaara: 15 },
    Leppävaara: { Kallio: 35, Töölö: 25, Kamppi: 25, Pasila: 20, Tapiola: 15, Leppävaara: 5  },
};

export const DISTRICTS = Object.keys(TRAVEL_TIME_MINUTES) as District[];

export function getTravelTimeMinutes(from: District, to: District): number {
    return TRAVEL_TIME_MINUTES[from][to];
}

export function formatMinutes(totalMinutes: number): string {
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}