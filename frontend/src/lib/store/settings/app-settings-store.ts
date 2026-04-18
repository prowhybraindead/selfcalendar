'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SubscriptionItem, TimelineEvent } from '@/types/api';

export type ThemeVariant = 'cyanPurple' | 'sakuraPink' | 'cyberBlue' | 'pastelAnime' | 'neonNight';
export type GlassIntensity = 'low' | 'medium' | 'high';
export type AnimationLevel = 'low' | 'medium' | 'high';

export type BackupFilePayload = {
  version: string;
  exported_at: string;
  settings: {
    appearance: AppSettingsState['appearance'];
    notifications: AppSettingsState['notifications'];
    default_currency?: string;
    enabled_currencies?: string[];
  };
  subscriptions: SubscriptionItem[];
  events: TimelineEvent[];
};

export type AppSettingsState = {
  appearance: {
    themeVariant: ThemeVariant;
    glassIntensity: GlassIntensity;
    animationLevel: AnimationLevel;
  };
  notifications: {
    pushEnabled: boolean;
    emailEnabled: boolean;
    quietHoursEnabled: boolean;
    quietStart: string;
    quietEnd: string;
    defaultSubscriptionReminders: number[];
    defaultEventReminders: number[];
  };
  setThemeVariant: (variant: ThemeVariant) => void;
  setGlassIntensity: (intensity: GlassIntensity) => void;
  setAnimationLevel: (level: AnimationLevel) => void;
  setNotificationValue: <K extends keyof AppSettingsState['notifications']>(key: K, value: AppSettingsState['notifications'][K]) => void;
  hydrateFromRemote: (payload: {
    appearance?: Partial<AppSettingsState['appearance']>;
    notification_preferences?: Partial<AppSettingsState['notifications']>;
  }) => void;
  exportSettingsJson: () => string;
  importSettingsJson: (json: string) => { ok: boolean; message: string };
  exportBackupJson: (subscriptions: SubscriptionItem[], events: TimelineEvent[]) => string;
  resetSettings: () => void;
};

const defaultState = {
  appearance: {
    themeVariant: 'cyanPurple' as ThemeVariant,
    glassIntensity: 'medium' as GlassIntensity,
    animationLevel: 'medium' as AnimationLevel,
  },
  notifications: {
    pushEnabled: true,
    emailEnabled: true,
    quietHoursEnabled: false,
    quietStart: '22:00',
    quietEnd: '07:00',
    defaultSubscriptionReminders: [10080, 4320, 1440],
    defaultEventReminders: [1440, 60],
  },
};

function normalizeAppearance(
  value: Partial<{ themeVariant: ThemeVariant; neonVariant: 'cyanPurple' | 'sakuraPink' | 'cyberBlue'; glassIntensity: GlassIntensity; animationLevel: AnimationLevel }>,
): AppSettingsState['appearance'] {
  const fallbackTheme = value.themeVariant ?? value.neonVariant ?? defaultState.appearance.themeVariant;
  return {
    themeVariant: fallbackTheme,
    glassIntensity: value.glassIntensity ?? defaultState.appearance.glassIntensity,
    animationLevel: value.animationLevel ?? defaultState.appearance.animationLevel,
  };
}

export const useAppSettingsStore = create<AppSettingsState>()(
  persist(
    (set, get) => ({
      ...defaultState,
      setThemeVariant: (variant) => set((state) => ({ appearance: { ...state.appearance, themeVariant: variant } })),
      setGlassIntensity: (intensity) => set((state) => ({ appearance: { ...state.appearance, glassIntensity: intensity } })),
      setAnimationLevel: (level) => set((state) => ({ appearance: { ...state.appearance, animationLevel: level } })),
      setNotificationValue: (key, value) =>
        set((state) => ({ notifications: { ...state.notifications, [key]: value } })),
      hydrateFromRemote: (payload) =>
        set((state) => ({
          appearance: normalizeAppearance({ ...state.appearance, ...(payload.appearance ?? {}) }),
          notifications: {
            ...state.notifications,
            ...(payload.notification_preferences ?? {}),
          },
        })),
      exportSettingsJson: () => {
        const state = get();
        return JSON.stringify({ appearance: state.appearance, notifications: state.notifications }, null, 2);
      },
      importSettingsJson: (json) => {
        try {
          const parsed = JSON.parse(json) as Partial<Pick<AppSettingsState, 'appearance' | 'notifications'>> & {
            appearance?: Partial<AppSettingsState['appearance']> & { neonVariant?: 'cyanPurple' | 'sakuraPink' | 'cyberBlue' };
          };
          if (!parsed.appearance || !parsed.notifications) {
            return { ok: false, message: 'Invalid settings payload' };
          }

          set({
            appearance: normalizeAppearance(parsed.appearance),
            notifications: {
              ...defaultState.notifications,
              ...parsed.notifications,
            },
          });

          return { ok: true, message: 'Settings imported successfully' };
        } catch {
          return { ok: false, message: 'Invalid JSON file' };
        }
      },
      exportBackupJson: (subscriptions, events) => {
        const state = get();
        const backupPayload: BackupFilePayload = {
          version: '1.0.0',
          exported_at: new Date().toISOString(),
          settings: {
            appearance: state.appearance,
            notifications: state.notifications,
          },
          subscriptions,
          events,
        };

        return JSON.stringify(backupPayload, null, 2);
      },
      resetSettings: () => set(defaultState),
    }),
    {
      name: 'selfcalendar-app-settings',
      version: 2,
      migrate: (persistedState) => {
        const candidate = persistedState as Partial<AppSettingsState> & {
          appearance?: Partial<AppSettingsState['appearance']> & { neonVariant?: 'cyanPurple' | 'sakuraPink' | 'cyberBlue' };
        };

        return {
          ...defaultState,
          ...candidate,
          appearance: normalizeAppearance(candidate.appearance ?? {}),
          notifications: {
            ...defaultState.notifications,
            ...(candidate.notifications ?? {}),
          },
        };
      },
    },
  ),
);
