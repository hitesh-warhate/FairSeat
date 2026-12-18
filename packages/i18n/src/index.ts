import en from '../locales/en/common.json';
import hi from '../locales/hi/common.json';
import mr from '../locales/mr/common.json';
import ta from '../locales/ta/common.json';

export const SUPPORTED_LOCALES = ['en', 'hi', 'mr', 'ta'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export type MessageKey = keyof typeof en;

const MESSAGES: Record<Locale, Record<MessageKey, string>> = { en, hi, mr, ta };

export function isLocale(value: string): value is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

/** Look up a localized UI message, falling back to English if missing. */
export function t(locale: Locale, key: MessageKey): string {
  return MESSAGES[locale]?.[key] ?? en[key];
}
