import { extractApiError } from '@/lib/api/errors';
import { useLanguageStore, type Locale } from '@/lib/store/language-store';

const localizedErrorMap: Record<string, { en: string; vi: string }> = {
  NETWORK_ERROR: {
    en: 'Network error. Please check your connection.',
    vi: 'Loi mang. Vui long kiem tra ket noi.',
  },
  UNAUTHORIZED: {
    en: 'Session expired. Please sign in again.',
    vi: 'Phien dang nhap het han. Vui long dang nhap lai.',
  },
  FORBIDDEN: {
    en: 'Personal access token is invalid.',
    vi: 'Personal access token khong hop le.',
  },
  VALIDATION_ERROR: {
    en: 'Some information is invalid. Please check and try again.',
    vi: 'Du lieu khong hop le. Vui long kiem tra lai.',
  },
  UNKNOWN_ERROR: {
    en: 'Something went wrong. Please try again.',
    vi: 'Da co loi xay ra. Vui long thu lai.',
  },
};

export function getCurrentLocale(): Locale {
  return useLanguageStore.getState().locale;
}

export function localizeText(enText: string, viText: string, locale: Locale = getCurrentLocale()): string {
  return locale === 'vi' ? viText : enText;
}

export function localizeApiError(error: unknown): string {
  const locale = getCurrentLocale();
  const parsed = extractApiError(error);
  const mapped = localizedErrorMap[parsed.code] ?? localizedErrorMap.UNKNOWN_ERROR;
  return locale === 'vi' ? mapped.vi : mapped.en;
}
