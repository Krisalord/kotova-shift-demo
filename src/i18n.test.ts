import { describe, it, expect } from 'vitest';
import {
  en,
  fi,
  formatDisqualificationBlock,
  formatScoreReason,
  t,
  translateBlockCode,
  translateKeyLocation,
  translateKeyLocationBadge,
  translateStrategyPreset,
} from './i18n';
import type {
  DispatchStrategyPreset,
  DisqualificationBlock,
  DisqualificationReasonCode,
  KeyLocation,
  ScoreReason,
} from './shared/types';

describe('i18n dictionaries', () => {
  it('has identical key sets for en and fi with no empty strings', () => {
    const enKeys = Object.keys(en).sort();
    const fiKeys = Object.keys(fi).sort();

    expect(fiKeys).toEqual(enKeys);
    expect(enKeys.length).toBeGreaterThan(0);

    for (const key of enKeys) {
      const enValue = en[key as keyof typeof en];
      const fiValue = fi[key as keyof typeof fi];
      expect(enValue.trim().length, `en.${key} must be non-empty`).toBeGreaterThan(0);
      expect(fiValue.trim().length, `fi.${key} must be non-empty`).toBeGreaterThan(0);
    }
  });

  it('interpolates template parameters and translates domain enums in both languages', () => {
    expect(
      t('en', 'sms.cleaner.coverWithOfficeKeyPickup', {
        cleaner: 'Mikko S.',
        expectedCleaner: 'Maria K.',
        address: 'Fredrikinkatu 48',
        district: 'Kamppi',
        timeRange: '13:00–15:00',
        keyDetourMinutes: 15,
        keyInfo: 'Key pickup from Pitäjänmäki office',
      }),
    ).toContain('+15 min detour');

    expect(
      t('fi', 'sms.cleaner.twoStepLeg1', {
        cleaner: 'Mikko S.',
        fromCleaner: 'Anna M.',
        customer: 'Rantanen Studio',
        address: 'Eerikinkatu 19',
        district: 'Kamppi',
        timeRange: '09:30–11:30',
        keyInfo: 'Spare key with Anna M.',
      }),
    ).toContain('vuorovaihto');

    const keyLocations: KeyLocation[] = ['OFFICE', 'CLEANER', 'CUSTOMER_HOME'];
    for (const loc of keyLocations) {
      expect(translateKeyLocation('en', loc).length).toBeGreaterThan(0);
      expect(translateKeyLocation('fi', loc).length).toBeGreaterThan(0);
      expect(translateKeyLocationBadge('en', loc).length).toBeGreaterThan(0);
      expect(translateKeyLocationBadge('fi', loc).length).toBeGreaterThan(0);
    }

    const presets: DispatchStrategyPreset[] = [
      'BALANCED',
      'FASTEST_ARRIVAL',
      'CUSTOMER_CONTINUITY',
    ];
    for (const preset of presets) {
      expect(translateStrategyPreset('en', preset).length).toBeGreaterThan(0);
      expect(translateStrategyPreset('fi', preset).length).toBeGreaterThan(0);
    }

    const blockCodes: DisqualificationReasonCode[] = [
      'CLEANER_UNAVAILABLE',
      'PET_ALLERGY',
      'CAR_REQUIRED',
      'SHIFT_OVERLAP',
      'TRAVEL_CONFLICT_PREV',
      'TRAVEL_CONFLICT_NEXT',
      'KEY_DETOUR_TRAVEL_CONFLICT',
    ];
    for (const code of blockCodes) {
      expect(translateBlockCode('en', code).length).toBeGreaterThan(0);
      expect(translateBlockCode('fi', code).length).toBeGreaterThan(0);
    }
  });

  it('formats disqualification blocks and score reasons in both en and fi', () => {
    const keyDetourBlock: DisqualificationBlock = {
      code: 'KEY_DETOUR_TRAVEL_CONFLICT',
      fromDistrict: 'Töölö',
      toDistrict: 'Kallio',
      travelMinutes: 10,
      keyDetourMinutes: 15,
      requiredMinutes: 25,
      availableGapMinutes: 20,
      message: 'raw',
    };

    expect(formatDisqualificationBlock('en', keyDetourBlock)).toContain(
      '10 min travel + 15 min key pickup',
    );
    expect(formatDisqualificationBlock('fi', keyDetourBlock)).toContain(
      'matka 10 min + avainnouto 15 min',
    );

    const reason: ScoreReason = {
      code: 'KEY_DETOUR_REQUIRED',
      params: { minutes: 15 },
      label: 'Office key-safe detour (+15 min)',
      points: 4,
    };

    expect(formatScoreReason('en', reason)).toBe(
      'Office key-safe detour (+15 min)',
    );
    expect(formatScoreReason('fi', reason)).toBe(
      'Toimiston avainnouto (+15 min)',
    );
  });

  it('uses natural phrasing without raw enum tokens in system logs and plain modal subtitle copy', () => {
    const systemKeys = (Object.keys(en) as Array<keyof typeof en>).filter((k) =>
      k.startsWith('sms.system.'),
    );
    const forbiddenTokens = /\b(SICK|NEEDS_COVER|AVAILABLE|SAIRAAKSI|VAATII SIJAISEN)\b/;

    for (const key of systemKeys) {
      expect(en[key]).not.toMatch(forbiddenTokens);
      expect(fi[key]).not.toMatch(forbiddenTokens);
    }

    expect(t('en', 'autoAssignModal.subtitle')).toBe(
      'Review proposed assignments before updating the schedule and sending SMS alerts.',
    );
    expect(t('fi', 'autoAssignModal.subtitle')).not.toContain('Rajoitepohjainen');
  });
});
