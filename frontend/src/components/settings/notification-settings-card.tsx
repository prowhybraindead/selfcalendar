'use client';

import { GlassCard } from '@/components/glass/glass-card';
import { useAppSettingsStore } from '@/lib/store/settings/app-settings-store';
import { triggerHaptic } from '@/lib/ui/haptics';

export function NotificationSettingsCard() {
  const notifications = useAppSettingsStore((state) => state.notifications);
  const setNotificationValue = useAppSettingsStore((state) => state.setNotificationValue);

  return (
    <GlassCard className='space-y-3 p-4'>
      <h2 className='text-sm font-semibold text-white'>Notification & Reminder</h2>

      <label className='flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-white'>
        Push Notification
        <input
          type='checkbox'
          checked={notifications.pushEnabled}
          onChange={(event) => {
            triggerHaptic('soft');
            setNotificationValue('pushEnabled', event.target.checked);
          }}
        />
      </label>

      <label className='flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-white'>
        Email Reminder
        <input
          type='checkbox'
          checked={notifications.emailEnabled}
          onChange={(event) => {
            triggerHaptic('soft');
            setNotificationValue('emailEnabled', event.target.checked);
          }}
        />
      </label>

      <label className='flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-white'>
        Quiet Hours
        <input
          type='checkbox'
          checked={notifications.quietHoursEnabled}
          onChange={(event) => {
            triggerHaptic('soft');
            setNotificationValue('quietHoursEnabled', event.target.checked);
          }}
        />
      </label>

      {notifications.quietHoursEnabled && (
        <div className='grid grid-cols-2 gap-2'>
          <label className='rounded-xl border border-white/10 bg-white/[0.03] p-2 text-xs text-white/80'>
            Start
            <input
              type='time'
              value={notifications.quietStart}
              onChange={(event) => setNotificationValue('quietStart', event.target.value)}
              className='mt-1 w-full rounded border border-white/10 bg-black/50 p-1 text-white'
            />
          </label>
          <label className='rounded-xl border border-white/10 bg-white/[0.03] p-2 text-xs text-white/80'>
            End
            <input
              type='time'
              value={notifications.quietEnd}
              onChange={(event) => setNotificationValue('quietEnd', event.target.value)}
              className='mt-1 w-full rounded border border-white/10 bg-black/50 p-1 text-white'
            />
          </label>
        </div>
      )}
    </GlassCard>
  );
}
