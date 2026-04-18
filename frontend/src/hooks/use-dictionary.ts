'use client';

import { getDictionary } from '@/i18n';
import { useLanguageStore } from '@/lib/store/language-store';

export function useDictionary() {
  const locale = useLanguageStore((state) => state.locale);
  return getDictionary(locale);
}
