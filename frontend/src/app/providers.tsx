'use client';

import { ReactNode, useEffect, useRef } from 'react';
import { Toaster } from 'sonner';
import { AppErrorBoundary } from '@/components/shared/app-error-boundary';
import { getMySettings, patchMySettings } from '@/lib/api/settings';
import { AppQueryProvider } from '@/lib/query/provider';
import { useAuthStore } from '@/lib/store/auth-store';
import { useLanguageStore } from '@/lib/store/language-store';
import { useAppSettingsStore } from '@/lib/store/settings/app-settings-store';

export function AppProviders({ children }: { children: ReactNode }) {
  const locale = useLanguageStore((state) => state.locale);
  const appearance = useAppSettingsStore((state) => state.appearance);
  const notifications = useAppSettingsStore((state) => state.notifications);
  const hydrateFromRemote = useAppSettingsStore((state) => state.hydrateFromRemote);
  const accessToken = useAuthStore((state) => state.accessToken);
  const personalAccessToken = useAuthStore((state) => state.personalAccessToken);

  const hasLoadedRemoteRef = useRef(false);
  const suppressSyncRef = useRef(false);

  useEffect(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    const root = document.documentElement;

    const themeMap = {
      cyanPurple: {
        start: '#00f5ff',
        end: '#c026d3',
        backgroundA: 'rgba(0, 245, 255, 0.12)',
        backgroundB: 'rgba(192, 38, 211, 0.16)',
      },
      sakuraPink: {
        start: '#ff4d9d',
        end: '#ff86d1',
        backgroundA: 'rgba(255, 77, 157, 0.13)',
        backgroundB: 'rgba(255, 134, 209, 0.16)',
      },
      cyberBlue: {
        start: '#00e5ff',
        end: '#3b82f6',
        backgroundA: 'rgba(0, 229, 255, 0.11)',
        backgroundB: 'rgba(59, 130, 246, 0.16)',
      },
      pastelAnime: {
        start: '#82f3ff',
        end: '#ffa6db',
        backgroundA: 'rgba(130, 243, 255, 0.14)',
        backgroundB: 'rgba(255, 166, 219, 0.15)',
      },
      neonNight: {
        start: '#59ff87',
        end: '#00a4ff',
        backgroundA: 'rgba(89, 255, 135, 0.11)',
        backgroundB: 'rgba(0, 164, 255, 0.17)',
      },
    } as const;

    const glassMap = {
      low: '0.04',
      medium: '0.06',
      high: '0.1',
    } as const;

    const animMap = {
      low: '1.25',
      medium: '1',
      high: '0.75',
    } as const;

    const theme = themeMap[appearance.themeVariant] ?? themeMap.cyanPurple;
    root.style.setProperty('--neon-start', theme.start);
    root.style.setProperty('--neon-end', theme.end);
    root.style.setProperty('--bg-orb-a', theme.backgroundA);
    root.style.setProperty('--bg-orb-b', theme.backgroundB);
    root.style.setProperty('--glass-alpha', glassMap[appearance.glassIntensity]);
    root.style.setProperty('--anim-scale', animMap[appearance.animationLevel]);
  }, [appearance]);

  useEffect(() => {
    if (!accessToken || !personalAccessToken) {
      hasLoadedRemoteRef.current = false;
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const remote = await getMySettings();
        if (cancelled) {
          return;
        }
        suppressSyncRef.current = true;
        hydrateFromRemote({
          appearance: remote.appearance,
          notification_preferences: remote.notification_preferences,
        });
      } catch {
        // Ignore hydration errors and keep local persisted settings.
      } finally {
        hasLoadedRemoteRef.current = true;
        setTimeout(() => {
          suppressSyncRef.current = false;
        }, 0);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [accessToken, personalAccessToken, hydrateFromRemote]);

  useEffect(() => {
    if (!accessToken || !personalAccessToken || !hasLoadedRemoteRef.current || suppressSyncRef.current) {
      return;
    }

    const timeout = window.setTimeout(() => {
      patchMySettings({
        appearance,
        notification_preferences: notifications,
      }).catch(() => {
        // Avoid noisy toasts for background sync attempts.
      });
    }, 500);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [accessToken, personalAccessToken, appearance, notifications]);

  return (
    <AppErrorBoundary>
      <AppQueryProvider>
        {children}
        <Toaster
          position='top-center'
          theme='dark'
          richColors
          toastOptions={{
            className: 'border border-white/10 bg-black/85 text-white backdrop-blur-xl',
          }}
        />
      </AppQueryProvider>
    </AppErrorBoundary>
  );
}
