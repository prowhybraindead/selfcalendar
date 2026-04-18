import { backendGet, backendPatch } from '@/lib/api/client';
import type { AnimationLevel, GlassIntensity, ThemeVariant } from '@/lib/store/settings/app-settings-store';

export type RemoteSettingsResponse = {
  default_currency: string;
  enabled_currencies: string[];
  notification_preferences: {
    pushEnabled?: boolean;
    emailEnabled?: boolean;
    quietHoursEnabled?: boolean;
    quietStart?: string;
    quietEnd?: string;
    defaultSubscriptionReminders?: number[];
    defaultEventReminders?: number[];
  };
  appearance: {
    themeVariant?: ThemeVariant;
    glassIntensity?: GlassIntensity;
    animationLevel?: AnimationLevel;
    neonVariant?: 'cyanPurple' | 'sakuraPink' | 'cyberBlue';
  };
};

export type RemoteSettingsPatchInput = {
  appearance?: {
    themeVariant?: ThemeVariant;
    glassIntensity?: GlassIntensity;
    animationLevel?: AnimationLevel;
  };
  notification_preferences?: {
    pushEnabled?: boolean;
    emailEnabled?: boolean;
    quietHoursEnabled?: boolean;
    quietStart?: string;
    quietEnd?: string;
    defaultSubscriptionReminders?: number[];
    defaultEventReminders?: number[];
  };
};

export function getMySettings() {
  return backendGet<RemoteSettingsResponse>('/settings/me');
}

export function patchMySettings(payload: RemoteSettingsPatchInput) {
  return backendPatch<RemoteSettingsResponse>('/settings/me', payload);
}
