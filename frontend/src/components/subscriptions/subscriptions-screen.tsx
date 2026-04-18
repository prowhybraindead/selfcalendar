'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { GlassCard } from '@/components/glass/glass-card';
import { AnimeEmptyState } from '@/components/shared/anime-empty-state';
import { GlassSpinner } from '@/components/shared/glass-spinner';
import { QueryErrorCard } from '@/components/shared/query-error-card';
import { VirtualizedList } from '@/components/shared/virtualized-list';
import { SubscriptionFormModal } from '@/components/subscriptions/subscription-form-modal';
import { useDeleteSubscription, useSubscriptions } from '@/lib/query/hooks/use-subscriptions';
import { triggerHaptic } from '@/lib/ui/haptics';
import type { SubscriptionItem } from '@/types/api';

const filters = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'expiring_soon', label: 'Expiring Soon' },
  { key: 'expired', label: 'Expired' },
] as const;

function statusClass(status?: string) {
  if (status === 'expired') return 'text-red-300 border-red-400/30 bg-red-500/10';
  if (status === 'expiring_soon') return 'text-pink-300 border-pink-400/30 bg-pink-500/10 animate-pulse';
  return 'text-cyan-300 border-cyan-400/30 bg-cyan-500/10';
}

export function SubscriptionsScreen() {
  const [filter, setFilter] = useState<(typeof filters)[number]['key']>('all');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SubscriptionItem | null>(null);

  const query = useSubscriptions(filter);
  const deleteMutation = useDeleteSubscription();

  const items = useMemo(() => query.data?.items ?? [], [query.data?.items]);
  const useVirtualized = items.length > 14;

  const listVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 8 },
    show: { opacity: 1, y: 0 },
  };

  const renderCard = (item: SubscriptionItem) => (
    <GlassCard key={item.id} className={`p-4 transition-transform ${item.status === 'expiring_soon' ? 'neon-pulse' : ''}`}>
      <div className='flex items-start justify-between gap-3'>
        <div>
          <p className='text-base font-semibold text-white'>{item.name}</p>
          <p className='text-xs text-white/65'>
            {item.currency} {Number(item.amount).toFixed(2)} • every {item.cycle_value} {item.cycle_type}
          </p>
        </div>
        <span className={`rounded-full border px-2 py-1 text-[10px] font-semibold uppercase ${statusClass(item.status)}`}>
          {(item.status ?? 'active').replace('_', ' ')}
        </span>
      </div>

      <div className='mt-3 text-xs text-white/70'>
        Renews: {item.next_renew_date ? new Date(item.next_renew_date).toLocaleDateString() : 'N/A'}
      </div>

      <div className='mt-3 flex gap-2'>
        <motion.button
          whileTap={{ scale: 0.97 }}
          type='button'
          onClick={() => {
            triggerHaptic('soft');
            setEditing(item);
            setOpen(true);
          }}
          className='rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white'
        >
          Edit
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.97 }}
          type='button'
          onClick={() => {
            const confirmed = window.confirm(`Delete subscription "${item.name}"? This action cannot be undone.`);
            if (!confirmed) {
              return;
            }
            triggerHaptic('medium');
            deleteMutation.mutate(item.id);
          }}
          disabled={deleteMutation.isPending}
          className='rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-200'
        >
          <span className='inline-flex items-center gap-1'>
            {deleteMutation.isPending ? (
              <GlassSpinner label='Deleting...' />
            ) : (
              <>
                <Trash2 className='h-3.5 w-3.5' /> Delete
              </>
            )}
          </span>
        </motion.button>
      </div>
    </GlassCard>
  );

  return (
    <section className='space-y-4'>
      <GlassCard className='p-4'>
        <div className='flex items-center justify-between'>
          <h1 className='text-xl font-bold neon-text' style={{ fontFamily: 'var(--font-heading)' }}>
            Subscriptions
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

        <div className='mt-3 flex gap-2 overflow-x-auto pb-1'>
          {filters.map((item) => (
            <motion.button
              whileTap={{ scale: 0.96 }}
              key={item.key}
              type='button'
              onClick={() => {
                triggerHaptic('soft');
                setFilter(item.key);
              }}
              className={`rounded-full border px-3 py-1.5 text-xs ${
                filter === item.key ? 'border-cyan-300/60 bg-cyan-300/10 text-cyan-200' : 'border-white/10 bg-white/[0.03] text-white/75'
              }`}
            >
              {item.label}
            </motion.button>
          ))}
        </div>
      </GlassCard>

      {query.isLoading && (
        <GlassCard className='p-4 text-sm text-white/70'>
          <GlassSpinner label='Loading subscriptions...' />
        </GlassCard>
      )}
      {query.isError && (
        <QueryErrorCard
          error={query.error}
          onRetry={() => query.refetch()}
          titleEn='Failed to load subscriptions'
          titleVi='Tai danh sach subscription that bai'
        />
      )}

      <AnimatePresence>
        {!query.isLoading && items.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <AnimeEmptyState
              variant='subscriptions'
              title='No subscriptions yet'
              subtitle='Add your first plan and track renewals with neon alerts.'
            />
          </motion.div>
        )}
      </AnimatePresence>

      {useVirtualized ? (
        <VirtualizedList items={items} itemHeight={168} containerHeight={520} renderItem={(item) => renderCard(item)} />
      ) : (
        <motion.div initial='hidden' animate='show' variants={listVariants} className='space-y-3'>
          {items.map((item) => (
            <motion.div key={item.id} variants={cardVariants}>
              {renderCard(item)}
            </motion.div>
          ))}
        </motion.div>
      )}

      <SubscriptionFormModal open={open} onClose={() => setOpen(false)} editing={editing} />
    </section>
  );
}
