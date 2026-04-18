import en from './messages/en';
import vi from './messages/vi';
import type { Locale } from '@/lib/store/language-store';

const dictionaries = {
  en,
  vi,
};

export function getDictionary(locale: Locale) {
  return dictionaries[locale] ?? dictionaries.en;
}

export const supportedLocales: Locale[] = ['en', 'vi'];
