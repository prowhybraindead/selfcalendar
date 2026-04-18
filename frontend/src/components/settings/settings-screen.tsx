'use client';

import { motion } from 'framer-motion';

import { AppearanceSettingsCard } from '@/components/settings/appearance-settings-card';
import { AccountAuthCard } from '@/components/settings/account-auth-card';
import { DataBackupSettingsCard } from '@/components/settings/data-backup-settings-card';
import { NotificationSettingsCard } from '@/components/settings/notification-settings-card';

export function SettingsScreen() {
  const variants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.06 } },
  };

  const item = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <motion.section initial='hidden' animate='show' variants={variants} className='space-y-4'>
      <h1 className='text-2xl font-bold neon-text' style={{ fontFamily: 'var(--font-heading)' }}>
        Settings
      </h1>

      <motion.div variants={item}>
        <AppearanceSettingsCard />
      </motion.div>

      <motion.div variants={item}>
        <NotificationSettingsCard />
      </motion.div>

      <motion.div variants={item}>
        <DataBackupSettingsCard />
      </motion.div>

      <motion.div variants={item}>
        <AccountAuthCard />
      </motion.div>
    </motion.section>
  );
}
