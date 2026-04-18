'use client';

import { ChangeEvent, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { exportBackup, importBackup } from '@/lib/api/backup';
import { GlassCard } from '@/components/glass/glass-card';
import { queryKeys } from '@/lib/query/keys';
import type { BackupFilePayload } from '@/lib/store/settings/app-settings-store';
import { showErrorToast, showSuccessToast } from '@/lib/ui/toast';
import { useAppSettingsStore } from '@/lib/store/settings/app-settings-store';
import { triggerHaptic } from '@/lib/ui/haptics';

export function DataBackupSettingsCard() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hydrateFromRemote = useAppSettingsStore((state) => state.hydrateFromRemote);
  const appearance = useAppSettingsStore((state) => state.appearance);
  const notifications = useAppSettingsStore((state) => state.notifications);
  const resetSettings = useAppSettingsStore((state) => state.resetSettings);

  const handleExport = async () => {
    triggerHaptic('soft');
    let content = '';

    try {
      const payload = await exportBackup();
      content = JSON.stringify(payload, null, 2);
    } catch (error) {
      // Fallback export still preserves local settings in offline mode.
      content = JSON.stringify(
        {
          version: '1.0.0',
          exported_at: new Date().toISOString(),
          settings: {
            appearance,
            notifications,
          },
          subscriptions: [],
          events: [],
        },
        null,
        2,
      );
      showErrorToast(error, 'Cloud export failed, saved local settings only', 'Xuat du lieu cloud that bai, da luu cai dat local');
    }

    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'self-calendar-backup.json';
    link.click();
    URL.revokeObjectURL(url);
    showSuccessToast('Backup exported', 'Da xuat du lieu');
  };

  const handleImportClick = () => {
    triggerHaptic('soft');
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const replaceExisting = window.confirm(
      'Replace current subscriptions and events with imported backup? Press Cancel to merge with existing data.',
    );

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<BackupFilePayload>;
      const payload: BackupFilePayload = {
        version: typeof parsed.version === 'string' ? parsed.version : '1.0.0',
        exported_at: typeof parsed.exported_at === 'string' ? parsed.exported_at : new Date().toISOString(),
        settings: {
          appearance: (parsed.settings?.appearance ?? appearance) as BackupFilePayload['settings']['appearance'],
          notifications: (parsed.settings?.notifications ?? notifications) as BackupFilePayload['settings']['notifications'],
          default_currency: parsed.settings?.default_currency,
          enabled_currencies: parsed.settings?.enabled_currencies,
        },
        subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
        events: Array.isArray(parsed.events) ? parsed.events : [],
      };

      await importBackup(payload, replaceExisting);

      if (payload.settings.appearance || payload.settings.notifications) {
        hydrateFromRemote({
          appearance: payload.settings.appearance,
          notification_preferences: payload.settings.notifications,
        });
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.events.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.timeline.past }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary }),
      ]);

      showSuccessToast('Backup imported', 'Da nhap du lieu');
    } catch (error) {
      showErrorToast(error, 'Import failed', 'Nhap that bai');
    } finally {
      event.target.value = '';
    }
  };

  return (
    <GlassCard className='space-y-3 p-4'>
      <h2 className='text-sm font-semibold text-white'>Data & Backup</h2>
      <div className='grid grid-cols-3 gap-2'>
        <button type='button' onClick={handleExport} className='rounded-xl border border-white/10 bg-white/[0.04] px-2 py-2 text-xs text-white'>
          Export JSON
        </button>
        <button type='button' onClick={handleImportClick} className='rounded-xl border border-white/10 bg-white/[0.04] px-2 py-2 text-xs text-white'>
          Import JSON
        </button>
        <button
          type='button'
          onClick={() => {
            const confirmed = window.confirm('Reset all local app settings to defaults?');
            if (!confirmed) {
              return;
            }
            triggerHaptic('medium');
            resetSettings();
            showSuccessToast('Settings reset', 'Da dat lai cai dat');
          }}
          className='rounded-xl border border-red-400/30 bg-red-500/10 px-2 py-2 text-xs text-red-200'
        >
          Reset
        </button>
      </div>
      <input ref={fileInputRef} type='file' accept='application/json' className='hidden' onChange={handleFileChange} />
    </GlassCard>
  );
}
