import { describe, expect, it } from 'vitest';
import en from '../locales/en/common.json';
import hi from '../locales/hi/common.json';
import mr from '../locales/mr/common.json';
import ta from '../locales/ta/common.json';
import { DEFAULT_LOCALE, isLocale, SUPPORTED_LOCALES, t, type MessageKey } from './index';

describe('@fairseat/i18n', () => {
  it('provides complete, non-empty translations for all supported locales', () => {
    const expectedKeys = Object.keys(en) as MessageKey[];
    const catalogs = { en, hi, mr, ta };
    for (const locale of SUPPORTED_LOCALES) {
      expect(Object.keys(catalogs[locale]).sort()).toEqual([...expectedKeys].sort());
      for (const key of expectedKeys) {
        expect(t(locale, key).trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('validates supported locales and defaults to English', () => {
    expect(DEFAULT_LOCALE).toBe('en');
    expect(isLocale('hi')).toBe(true);
    expect(isLocale('fr')).toBe(false);
  });
});
