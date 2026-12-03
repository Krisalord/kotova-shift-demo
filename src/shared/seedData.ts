import type { AppState } from './types';

export function createInitialSeedState(): AppState {
  return {
    cleaners: [
      {
        id: 'c-maria',
        name: 'Maria K.',
        status: 'AVAILABLE',
        hasPetAllergy: false,
        hasCar: false,
        pastVisitsByHome: { 'home-1': 14, 'home-2': 8 },
      },
      {
        id: 'c-anna',
        name: 'Anna M.',
        status: 'AVAILABLE',
        hasPetAllergy: false,
        hasCar: false,
        pastVisitsByHome: { 'home-1': 2, 'home-5': 10 },
      },
      {
        id: 'c-pekka',
        name: 'Pekka H.',
        status: 'AVAILABLE',
        hasPetAllergy: false,
        hasCar: true,
        pastVisitsByHome: { 'home-6': 6 },
      },
      {
        id: 'c-mikko',
        name: 'Mikko S.',
        status: 'AVAILABLE',
        hasPetAllergy: true,
        hasCar: true,
        pastVisitsByHome: { 'home-2': 1, 'home-7': 12 },
      },
      {
        id: 'c-laura',
        name: 'Laura T.',
        status: 'AVAILABLE',
        hasPetAllergy: false,
        hasCar: false,
        pastVisitsByHome: { 'home-8': 9 },
      },
    ],
    shifts: [
      {
        id: 's-1',
        homeId: 'home-1',
        customerName: 'Virtanen Family',
        address: 'Hämeentie 15',
        district: 'Kallio',
        startMinutes: 570, // 09:30
        endMinutes: 690, // 11:30
        status: 'SCHEDULED',
        assignedCleanerId: 'c-maria',
        expectedCleanerId: 'c-maria',
        hasPets: true,
        requiresCar: false,
        keyLocation: 'CUSTOMER_HOME',
        keyInfo: 'Door code 1234',
        notes: 'Friendly golden retriever at home. Use allergy-free detergent.',
      },
      {
        id: 's-2',
        homeId: 'home-2',
        customerName: 'Korhonen Residence',
        address: 'Fredrikinkatu 48',
        district: 'Kamppi',
        startMinutes: 780, // 13:00
        endMinutes: 900, // 15:00
        status: 'SCHEDULED',
        assignedCleanerId: 'c-maria',
        expectedCleanerId: 'c-maria',
        hasPets: false,
        requiresCar: false,
        keyLocation: 'OFFICE',
        keyInfo: 'Key pickup from Pitäjänmäki office',
        notes: 'Focus on kitchen and bathroom glass.',
      },
      {
        id: 's-3',
        homeId: 'home-5',
        customerName: 'Nieminen Studio',
        address: 'Runeberginkatu 32',
        district: 'Töölö',
        startMinutes: 480, // 08:00
        endMinutes: 555, // 09:15
        status: 'COMPLETED',
        assignedCleanerId: 'c-anna',
        expectedCleanerId: 'c-anna',
        hasPets: false,
        requiresCar: false,
        keyLocation: 'CUSTOMER_HOME',
        keyInfo: 'Customer home',
      },
      {
        id: 's-8',
        homeId: 'home-10',
        customerName: 'Rantanen Studio',
        address: 'Eerikinkatu 19',
        district: 'Kamppi',
        startMinutes: 570, // 09:30
        endMinutes: 690, // 11:30
        status: 'SCHEDULED',
        assignedCleanerId: 'c-anna',
        expectedCleanerId: 'c-anna',
        hasPets: false,
        requiresCar: false,
        keyLocation: 'CLEANER',
        keyInfo: 'Spare key with Anna M.',
      },
      {
        id: 's-4',
        homeId: 'home-9',
        customerName: 'Laine Apartment',
        address: 'Mannerheimintie 66',
        district: 'Töölö',
        startMinutes: 750, // 12:30
        endMinutes: 870, // 14:30
        status: 'SCHEDULED',
        assignedCleanerId: 'c-anna',
        expectedCleanerId: 'c-anna',
        hasPets: false,
        requiresCar: false,
        keyLocation: 'CUSTOMER_HOME',
        keyInfo: 'Door code 4490',
      },
      {
        id: 's-5',
        homeId: 'home-6',
        customerName: 'Mäkinen Loft',
        address: 'Fleminginkatu 10',
        district: 'Kallio',
        startMinutes: 480, // 08:00
        endMinutes: 555, // 09:15
        status: 'COMPLETED',
        assignedCleanerId: 'c-pekka',
        expectedCleanerId: 'c-pekka',
        hasPets: false,
        requiresCar: false,
        keyLocation: 'CUSTOMER_HOME',
        keyInfo: 'Smart lock (Yale)',
      },
      {
        id: 's-9',
        homeId: 'home-11',
        customerName: 'Salonen House',
        address: 'Länsituulentie 7',
        district: 'Tapiola',
        startMinutes: 600, // 10:00
        endMinutes: 750, // 12:30
        status: 'SCHEDULED',
        assignedCleanerId: 'c-pekka',
        expectedCleanerId: 'c-pekka',
        hasPets: true,
        requiresCar: true,
        keyLocation: 'CUSTOMER_HOME',
        keyInfo: 'Key box #12',
      },
      {
        id: 's-6',
        homeId: 'home-7',
        customerName: 'Heikkinen Villa',
        address: 'Menninkäisentie 4',
        district: 'Tapiola',
        startMinutes: 480, // 08:00
        endMinutes: 540, // 09:00
        status: 'COMPLETED',
        assignedCleanerId: 'c-mikko',
        expectedCleanerId: 'c-mikko',
        hasPets: false,
        requiresCar: true,
        keyLocation: 'CUSTOMER_HOME',
        keyInfo: 'Key box #88',
      },
      {
        id: 's-7',
        homeId: 'home-8',
        customerName: 'Koskinen Home',
        address: 'Alberganesplanadi 8',
        district: 'Leppävaara',
        startMinutes: 480, // 08:00
        endMinutes: 555, // 09:15
        status: 'IN_PROGRESS',
        assignedCleanerId: 'c-laura',
        expectedCleanerId: 'c-laura',
        hasPets: false,
        requiresCar: false,
        keyLocation: 'CUSTOMER_HOME',
        keyInfo: 'Customer home',
      },
    ],
    logs: [],
  };
}