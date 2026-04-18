'use client';

import { motion } from 'framer-motion';
import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { GlassCard } from '@/components/glass/glass-card';
import { AnimeEmptyState } from '@/components/shared/anime-empty-state';
import { GlassSpinner } from '@/components/shared/glass-spinner';
import { QueryErrorCard } from '@/components/shared/query-error-card';
import { VirtualizedList } from '@/components/shared/virtualized-list';
import { TimelineFormModal } from '@/components/timeline/timeline-form-modal';
import { useDeleteEvent, useEvents, useTimelinePast } from '@/lib/query/hooks/use-events';
import { triggerHaptic } from '@/lib/ui/haptics';
import type { TimelineEvent } from '@/types/api';

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function TimelineScreen() {
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TimelineEvent | null>(null);

  const upcomingQuery = useEvents({ fromDate: new Date().toISOString() });
  const pastQuery = useTimelinePast();
  const deleteMutation = useDeleteEvent();

  const upcoming = useMemo(
    () => (upcomingQuery.data?.items ?? []).filter((item) => !item.is_subscription_event),
    [upcomingQuery.data?.items],
  );
  const pastEvents = useMemo(
    () => (pastQuery.data?.events ?? []).filter((item) => !item.is_subscription_event),
    [pastQuery.data?.events],
  );

  const loading = tab === 'upcoming' ? upcomingQuery.isLoading : pastQuery.isLoading;
  const events = tab === 'upcoming' ? upcoming : pastEvents;
  const useVirtualized = events.length > 16;

  const listVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.05 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 6 },
    show: { opacity: 1, y: 0 },
  };

  const renderEventCard = (event: TimelineEvent) => {
    const isSoon = tab === 'upcoming' && (new Date(event.event_date).getTime() - Date.now()) / 3600000 < 24;
    return (
      <GlassCard key={event.id} className={`p-4 ${isSoon ? 'neon-pulse' : ''}`}>
        <div className='flex items-start justify-between gap-3'>
          <div>
            <p className='text-base font-semibold text-white'>{event.title}</p>
            <p className='text-xs text-white/70'>
              {event.category || 'Other'} • {formatDate(event.event_date)}
            </p>
          </div>
          <div className='flex gap-2'>
            <motion.button
              whileTap={{ scale: 0.97 }}
              type='button'
              onClick={() => {
                triggerHaptic('soft');
                setEditing(event);
                setOpen(true);
              }}
              className='rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-xs text-white'
            >
              Edit
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              type='button'
              onClick={() => {
                const confirmed = window.confirm(`Delete event "${event.title}"? This action cannot be undone.`);
                if (!confirmed) {
                  return;
                }
                triggerHaptic('medium');
                deleteMutation.mutate(event.id);
              }}
              disabled={deleteMutation.isPending}
              className='rounded-lg border border-red-400/30 bg-red-500/10 px-2 py-1 text-xs text-red-200'
            >
              {deleteMutation.isPending ? <GlassSpinner label='Deleting...' /> : <Trash2 className='h-3.5 w-3.5' />}
            </motion.button>
          </div>
        </div>
        {event.description && <p className='mt-2 text-sm text-white/80'>{event.description}</p>}
      </GlassCard>
    );
  };

  return (
    <section className='space-y-4'>
      <GlassCard className='p-4'>
        <div className='flex items-center justify-between'>
          <h1 className='text-xl font-bold neon-text' style={{ fontFamily: 'var(--font-heading)' }}>
            Timeline
          </h1>
          <motion.button
            whileTap={{ scale: 0.95 }}
            type='button'
            onClick={() => {
              triggerHaptic('soft');
              setEditing(null);
              setOpen(true);
            }}
            className='rounded-xl border border-white/10 bg-white/10 p-2 text-white shadow-neon'
          >
            <Plus className='h-4 w-4' />
          </motion.button>
        </div>

        <div className='mt-3 grid grid-cols-2 gap-2'>
          <motion.button
            whileTap={{ scale: 0.96 }}
            type='button'
            onClick={() => {
              triggerHaptic('soft');
              setTab('upcoming');
            }}
            className={`rounded-xl border px-3 py-2 text-sm ${
              tab === 'upcoming' ? 'border-cyan-300/60 bg-cyan-300/10 text-cyan-200' : 'border-white/10 bg-white/[0.03] text-white/75'
            }`}
          >
            Upcoming
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.96 }}
            type='button'
            onClick={() => {
              triggerHaptic('soft');
              setTab('past');
            }}
            className={`rounded-xl border px-3 py-2 text-sm ${
              tab === 'past' ? 'border-fuchsia-300/60 bg-fuchsia-300/10 text-fuchsia-200' : 'border-white/10 bg-white/[0.03] text-white/75'
            }`}
          >
            Past
          </motion.button>
        </div>
      </GlassCard>

      {loading && (
        <GlassCard className='p-4 text-sm text-white/70'>
          <GlassSpinner label='Loading timeline...' />
        </GlassCard>
      )}

      {tab === 'upcoming' && upcomingQuery.isError && (
        <QueryErrorCard
          error={upcomingQuery.error}
          onRetry={() => upcomingQuery.refetch()}
          titleEn='Failed to load upcoming events'
          titleVi='Tai su kien sap toi that bai'
        />
      )}

      {tab === 'past' && pastQuery.isError && (
        <QueryErrorCard
          error={pastQuery.error}
          onRetry={() => pastQuery.refetch()}
          titleEn='Failed to load past timeline'
          titleVi='Tai timeline qua khu that bai'
        />
      )}

      {!loading && events.length === 0 && (
        <AnimeEmptyState
          variant='timeline'
          title={tab === 'upcoming' ? 'No upcoming events' : 'No past events yet'}
          subtitle='Create events to build your personal timeline.'
        />
      )}

      {useVirtualized ? (
        <VirtualizedList items={events} itemHeight={156} containerHeight={520} renderItem={(item) => renderEventCard(item)} />
      ) : (
        <motion.div initial='hidden' animate='show' variants={listVariants} className='space-y-3'>
          {events.map((event) => (
            <motion.div key={event.id} variants={itemVariants}>
              {renderEventCard(event)}
            </motion.div>
          ))}
        </motion.div>
      )}

      {tab === 'past' && (pastQuery.data?.activity ?? []).length > 0 && (
        <GlassCard className='p-4'>
          <h2 className='text-sm font-semibold text-white'>Activity Log</h2>
          <div className='mt-2 space-y-2'>
            {(pastQuery.data?.activity ?? []).slice(0, 8).map((item) => (
              <div key={item.id} className='rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2'>
                <p className='text-sm text-white'>{item.description}</p>
                <p className='text-[11px] text-white/60'>{formatDate(item.created_at)}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      <TimelineFormModal open={open} onClose={() => setOpen(false)} editing={editing} />
    </section>
  );
}
