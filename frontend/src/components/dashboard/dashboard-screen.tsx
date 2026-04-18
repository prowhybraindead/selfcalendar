'use client';

import { motion } from 'framer-motion';
import { CalendarPlus, Cog, ListPlus, Sparkles, WalletCards } from 'lucide-react';
import Link from 'next/link';

import { CurrencyRatesCard } from '@/components/dashboard/currency-rates-card';
import { GlassCard } from '@/components/glass/glass-card';
import { GlassSkeleton } from '@/components/shared/glass-skeleton';
import { GlassSpinner } from '@/components/shared/glass-spinner';
import { QueryErrorCard } from '@/components/shared/query-error-card';
import { useDashboardSummary, useServerStatus } from '@/lib/query/hooks/use-dashboard';
import type { Locale } from '@/lib/store/language-store';
import { triggerHaptic } from '@/lib/ui/haptics';

function formatDateLabel(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function EmptyAnime({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className='rounded-2xl border border-dashed border-white/20 bg-white/[0.03] p-4 text-center'>
      <div className='mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-lg'>
        ☆
      </div>
      <p className='text-sm font-semibold text-white'>{title}</p>
      <p className='mt-1 text-xs text-white/60'>{subtitle}</p>
    </div>
  );
}

export function DashboardScreen({ locale }: { locale: Locale }) {
  const summaryQuery = useDashboardSummary();
  const statusQuery = useServerStatus();

  const data = summaryQuery.data;

  const motionContainer = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.06 } },
  };

  const motionItem = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <motion.section variants={motionContainer} initial='hidden' animate='show' className='space-y-4'>
      <motion.div variants={motionItem} className='sticky top-4 z-20'>
        <GlassCard className='flex items-center justify-between px-4 py-3'>
          <div>
            <h1 className='text-xl font-bold neon-text' style={{ fontFamily: 'var(--font-heading)' }}>
              Self Calendar
            </h1>
            <p className='text-xs text-white/70'>Welcome back • {formatDateLabel(new Date().toISOString())}</p>
          </div>
          <Link
            href={`/${locale}/more/settings/`}
            className='rounded-xl border border-white/15 bg-white/[0.08] p-2 text-white/90 shadow-neon'
            aria-label='Open settings'
          >
            <Cog className='h-4 w-4' />
          </Link>
        </GlassCard>
      </motion.div>

      <motion.div variants={motionItem} className='grid grid-cols-2 gap-3'>
        <motion.div whileTap={{ scale: 0.98 }}>
          <GlassCard className='p-3'>
            <p className='text-xs text-white/60'>Active Subscriptions</p>
            {summaryQuery.isLoading ? (
              <GlassSkeleton className='mt-2 h-8 w-16' />
            ) : (
              <p className='mt-2 text-2xl font-semibold text-cyan-300'>
                {data?.quickStats.subscriptionsActive ?? 0}
              </p>
            )}
          </GlassCard>
        </motion.div>
        <motion.div whileTap={{ scale: 0.98 }}>
          <GlassCard className='p-3'>
            <p className='text-xs text-white/60'>Upcoming Events</p>
            {summaryQuery.isLoading ? (
              <GlassSkeleton className='mt-2 h-8 w-16' />
            ) : (
              <p className='mt-2 text-2xl font-semibold text-fuchsia-300'>
                {data?.quickStats.upcomingEvents ?? 0}
              </p>
            )}
          </GlassCard>
        </motion.div>
      </motion.div>

      {summaryQuery.isError && (
        <motion.div variants={motionItem}>
          <QueryErrorCard
            error={summaryQuery.error}
            onRetry={() => summaryQuery.refetch()}
            titleEn='Failed to load dashboard summary'
            titleVi='Tai du lieu dashboard that bai'
          />
        </motion.div>
      )}

      <motion.div variants={motionItem}>
        <GlassCard className='p-4'>
          <h2 className='text-sm font-semibold text-white'>Financial Overview</h2>
          <div className='mt-3 rounded-xl bg-neon-gradient p-[1px]'>
            <div className='rounded-xl bg-black/70 p-3'>
              <p className='text-xs text-white/60'>Monthly Total ({data?.financialOverview.defaultCurrency ?? 'VND'})</p>
              <p className='mt-1 text-2xl font-bold text-white'>
                {(data?.financialOverview.monthlyTotal ?? 0).toFixed(2)}
              </p>
            </div>
          </div>

          <div className='mt-3'>
            <p className='text-xs text-white/60'>Next Expiring</p>
            {data?.financialOverview.nextExpiring ? (
              <div className='mt-2 rounded-xl border border-pink-400/35 bg-pink-500/10 p-3 shadow-[0_0_24px_rgba(236,72,153,0.22)]'>
                <p className='text-sm font-semibold text-white'>{data.financialOverview.nextExpiring.name}</p>
                <p className='text-xs text-pink-200'>
                  {data.financialOverview.nextExpiring.currency} {Number(data.financialOverview.nextExpiring.amount).toFixed(2)}
                  {' • '}
                  {formatDateLabel(data.financialOverview.nextExpiring.next_renew_date ?? new Date().toISOString())}
                </p>
              </div>
            ) : (
              <EmptyAnime title='No upcoming renewals' subtitle='Add a subscription to see payment alerts here.' />
            )}
          </div>
        </GlassCard>
      </motion.div>

      <motion.div variants={motionItem}>
        <CurrencyRatesCard />
      </motion.div>

      <motion.div variants={motionItem}>
        <GlassCard className='p-4'>
          <h2 className='text-sm font-semibold text-white'>Server Status</h2>
          <div className='mt-2 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3'>
            <div>
              <p className='text-sm text-cyan-300'>
                {statusQuery.isLoading ? <GlassSpinner label='Checking...' /> : statusQuery.data?.status ?? 'checking...'}
              </p>
              <p className='text-xs text-white/60'>{statusQuery.data?.region ?? 'Pterodactyl • Viet Nam'}</p>
            </div>
            <p className='text-sm text-white/85'>{statusQuery.data?.latencyMs ?? '--'} ms</p>
          </div>
        </GlassCard>
      </motion.div>

      <motion.div variants={motionItem}>
        <GlassCard className='p-4'>
          <h2 className='text-sm font-semibold text-white'>Quick Actions</h2>
          <div className='mt-3 grid grid-cols-2 gap-2'>
            <Link
              href={`/${locale}/subscriptions/`}
              onClick={() => triggerHaptic('soft')}
              className='glass-panel flex items-center gap-2 rounded-xl px-3 py-3 text-sm'
            >
              <WalletCards className='h-4 w-4 text-cyan-300' /> Add Subscription
            </Link>
            <Link
              href={`/${locale}/timeline/`}
              onClick={() => triggerHaptic('soft')}
              className='glass-panel flex items-center gap-2 rounded-xl px-3 py-3 text-sm'
            >
              <CalendarPlus className='h-4 w-4 text-fuchsia-300' /> Add Event
            </Link>
            <Link
              href={`/${locale}/calendar/`}
              onClick={() => triggerHaptic('soft')}
              className='glass-panel flex items-center gap-2 rounded-xl px-3 py-3 text-sm'
            >
              <ListPlus className='h-4 w-4 text-cyan-300' /> Open Calendar
            </Link>
            <a
              href='#currency-rates'
              onClick={() => triggerHaptic('soft')}
              className='glass-panel flex items-center gap-2 rounded-xl px-3 py-3 text-sm text-left'
            >
              <Sparkles className='h-4 w-4 text-fuchsia-300' /> Manage Rates
            </a>
          </div>
        </GlassCard>
      </motion.div>

      <motion.div variants={motionItem}>
        <GlassCard className='p-4'>
          <h2 className='text-sm font-semibold text-white'>Recent Activity</h2>
          <div className='mt-3 space-y-2'>
            {(data?.recentActivity ?? []).length === 0 ? (
              <EmptyAnime title='Your feed is calm' subtitle='Actions from subscriptions and events will appear here.' />
            ) : (
              (data?.recentActivity ?? []).slice(0, 6).map((activity) => (
                <div key={activity.id} className='rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2'>
                  <p className='text-sm text-white'>{activity.description}</p>
                  <p className='mt-1 text-[11px] text-white/55'>{formatDateLabel(activity.created_at)}</p>
                </div>
              ))
            )}
          </div>
        </GlassCard>
      </motion.div>
    </motion.section>
  );
}
