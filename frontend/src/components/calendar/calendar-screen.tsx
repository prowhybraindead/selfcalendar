'use client';

import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { CalendarPlus, Clock3, Diamond, Trash2 } from 'lucide-react';

import { GlassCard } from '@/components/glass/glass-card';
import { AnimeEmptyState } from '@/components/shared/anime-empty-state';
import { GlassModal } from '@/components/shared/glass-modal';
import { GlassSpinner } from '@/components/shared/glass-spinner';
import { QueryErrorCard } from '@/components/shared/query-error-card';
import { TimelineFormModal } from '@/components/timeline/timeline-form-modal';
import { useDeleteEvent, useEvents } from '@/lib/query/hooks/use-events';
import { triggerHaptic } from '@/lib/ui/haptics';
import type { TimelineEvent } from '@/types/api';
import 'react-calendar/dist/Calendar.css';

const Calendar = dynamic(() => import('react-calendar'), { ssr: false });

type CalendarView = 'month' | 'week' | 'day' | 'agenda';

const calendarViews: Array<{ key: CalendarView; label: string }> = [
  { key: 'month', label: 'Month' },
  { key: 'week', label: 'Week' },
  { key: 'day', label: 'Day' },
  { key: 'agenda', label: 'Agenda' },
];

function keyForDate(value: Date | string) {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function monthBounds(anchor: Date) {
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0, 23, 59, 59);
  return { start, end };
}

function dayBounds(anchor: Date) {
  const start = new Date(anchor);
  start.setHours(0, 0, 0, 0);
  const end = new Date(anchor);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function weekBounds(anchor: Date) {
  const day = anchor.getDay();
  const diffToMonday = (day + 6) % 7;
  const start = new Date(anchor);
  start.setDate(anchor.getDate() - diffToMonday);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function agendaBounds(anchor: Date) {
  const start = new Date(anchor);
  start.setHours(0, 0, 0, 0);
  const end = new Date(anchor);
  end.setDate(end.getDate() + 60);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function boundsByView(view: CalendarView, anchor: Date) {
  if (view === 'week') return weekBounds(anchor);
  if (view === 'day') return dayBounds(anchor);
  if (view === 'agenda') return agendaBounds(anchor);
  return monthBounds(anchor);
}

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function CalendarScreen() {
  const [view, setView] = useState<CalendarView>('month');
  const [activeMonth, setActiveMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [editing, setEditing] = useState<TimelineEvent | null>(null);
  const [openForm, setOpenForm] = useState(false);
  const [openDetail, setOpenDetail] = useState(false);
  const [detailEvent, setDetailEvent] = useState<TimelineEvent | null>(null);

  const queryAnchor = view === 'month' ? activeMonth : selectedDate;
  const { start, end } = boundsByView(view, queryAnchor);
  const eventsQuery = useEvents({ fromDate: start.toISOString(), toDate: end.toISOString() });
  const deleteMutation = useDeleteEvent();

  const byDay = useMemo(() => {
    const map = new Map<string, TimelineEvent[]>();
    (eventsQuery.data?.items ?? []).forEach((item) => {
      const key = keyForDate(item.event_date);
      const current = map.get(key) ?? [];
      current.push(item);
      map.set(key, current);
    });
    return map;
  }, [eventsQuery.data?.items]);

  const selectedEvents = useMemo(() => byDay.get(keyForDate(selectedDate)) ?? [], [byDay, selectedDate]);
  const weekEvents = useMemo(
    () => (eventsQuery.data?.items ?? []).filter((event) => new Date(event.event_date) >= start && new Date(event.event_date) <= end),
    [end, eventsQuery.data?.items, start],
  );
  const agendaEvents = useMemo(
    () => [...(eventsQuery.data?.items ?? [])].sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime()),
    [eventsQuery.data?.items],
  );

  const listEvents = view === 'month' ? selectedEvents : view === 'agenda' ? agendaEvents : weekEvents;

  const eventCard = (event: TimelineEvent) => {
    const isSubscription = event.is_subscription_event;
    return (
      <motion.button
        whileTap={{ scale: 0.98 }}
        key={event.id}
        type='button'
        onClick={() => {
          triggerHaptic('soft');
          setDetailEvent(event);
          setOpenDetail(true);
        }}
        className={`w-full rounded-xl border px-3 py-2 text-left ${
          isSubscription ? 'border-fuchsia-400/35 bg-fuchsia-500/12 neon-pulse' : 'border-white/10 bg-white/[0.03]'
        }`}
      >
        <p className='text-sm font-semibold text-white'>
          {isSubscription ? <Diamond className='mr-1 inline-block h-3.5 w-3.5 text-fuchsia-300' /> : null}
          {event.title}
        </p>
        <p className='text-xs text-white/65'>
          {event.category || 'Other'} • {formatDate(event.event_date)}
        </p>
      </motion.button>
    );
  };

  return (
    <section className='space-y-4'>
      <GlassCard className='p-4'>
        <div className='mb-3 flex items-center justify-between'>
          <h1 className='text-xl font-bold neon-text' style={{ fontFamily: 'var(--font-heading)' }}>
            Calendar
          </h1>
          <motion.button
            whileTap={{ scale: 0.95 }}
            type='button'
            onClick={() => {
              triggerHaptic('soft');
              setEditing(null);
              setOpenForm(true);
            }}
            className='rounded-xl border border-white/10 bg-white/10 p-2 text-white shadow-neon'
          >
            <CalendarPlus className='h-4 w-4' />
          </motion.button>
        </div>

        <div className='mb-3 flex items-center gap-2 overflow-x-auto pb-1'>
          {calendarViews.map((item) => (
            <motion.button
              whileTap={{ scale: 0.96 }}
              key={item.key}
              type='button'
              onClick={() => {
                triggerHaptic('soft');
                setView(item.key);
              }}
              className={`rounded-full border px-3 py-1.5 text-xs ${
                item.key === view ? 'border-cyan-300/60 bg-cyan-300/10 text-cyan-200' : 'border-white/10 bg-white/[0.03] text-white/75'
              }`}
            >
              {item.label}
            </motion.button>
          ))}

          <motion.button
            whileTap={{ scale: 0.96 }}
            type='button'
            onClick={() => {
              triggerHaptic('soft');
              const now = new Date();
              setSelectedDate(now);
              setActiveMonth(now);
            }}
            className='ml-auto rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/75'
          >
            Today
          </motion.button>
        </div>

        <AnimatePresence mode='wait'>
          {view === 'month' ? (
            <motion.div
              key='month-view'
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              <Calendar
                value={selectedDate}
                onChange={(value) => {
                  triggerHaptic('soft');
                  setSelectedDate(value as Date);
                }}
                onActiveStartDateChange={({ activeStartDate }) => {
                  if (activeStartDate) setActiveMonth(activeStartDate);
                }}
                className='dark-calendar w-full border-none bg-transparent text-white'
                tileClassName={({ date }) => {
                  const events = byDay.get(keyForDate(date)) ?? [];
                  if (!events.length) return '';
                  if (events.some((event) => event.is_subscription_event)) return 'has-subscription-event';
                  return 'has-event';
                }}
              />
            </motion.div>
          ) : (
            <motion.div
              key={`${view}-view`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className='rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-white/75'
            >
              {view === 'week' ? 'Week view focused on selected week.' : view === 'day' ? 'Day view focused on selected day.' : 'Agenda view for upcoming 60 days.'}
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>

      <GlassCard className='p-4'>
        <h2 className='text-sm font-semibold text-white'>
          {view === 'month'
            ? `Events on ${selectedDate.toLocaleDateString()}`
            : view === 'week'
              ? `Week of ${start.toLocaleDateString()}`
              : view === 'day'
                ? `Day of ${selectedDate.toLocaleDateString()}`
                : 'Agenda'}
        </h2>

        {eventsQuery.isLoading && (
          <p className='mt-3 text-sm text-white/70'>
            <GlassSpinner label='Loading events...' />
          </p>
        )}
        {eventsQuery.isError && (
          <div className='mt-3'>
            <QueryErrorCard
              error={eventsQuery.error}
              onRetry={() => eventsQuery.refetch()}
              titleEn='Failed to load calendar events'
              titleVi='Tai su kien lich that bai'
            />
          </div>
        )}
        {!eventsQuery.isLoading && listEvents.length === 0 && (
          <div className='mt-3'>
            <AnimeEmptyState
              variant='calendar'
              title='No events on this date'
              subtitle='Tap + to add one and build your timeline.'
            />
          </div>
        )}

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className='mt-3 space-y-2'>
          {listEvents.map((event) => eventCard(event))}
        </motion.div>
      </GlassCard>

      <TimelineFormModal open={openForm} onClose={() => setOpenForm(false)} editing={editing} />

      <GlassModal
        open={openDetail && !!detailEvent}
        onClose={() => setOpenDetail(false)}
        title={detailEvent?.title ?? 'Event'}
      >
        {detailEvent && (
          <div className='space-y-3'>
            <div className='rounded-xl border border-white/10 bg-white/[0.03] p-3'>
              <p className='text-sm text-white'>
                <span className='inline-flex items-center gap-1'>
                  <Clock3 className='h-3.5 w-3.5 text-cyan-300' />
                  {formatDate(detailEvent.event_date)}
                </span>
              </p>
              {detailEvent.description && <p className='mt-2 text-sm text-white/75'>{detailEvent.description}</p>}
            </div>

            {!detailEvent.is_subscription_event && (
              <div className='grid grid-cols-2 gap-2'>
                <button
                  type='button'
                  onClick={() => {
                    setOpenDetail(false);
                    setEditing(detailEvent);
                    setOpenForm(true);
                  }}
                  className='rounded-xl border border-white/10 bg-white/[0.08] px-3 py-2 text-sm text-white'
                >
                  Edit
                </button>
                <button
                  type='button'
                  onClick={async () => {
                    const confirmed = window.confirm(`Delete event "${detailEvent.title}"? This action cannot be undone.`);
                    if (!confirmed) {
                      return;
                    }
                    await deleteMutation.mutateAsync(detailEvent.id);
                    setOpenDetail(false);
                  }}
                  disabled={deleteMutation.isPending}
                  className='rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200'
                >
                  <span className='inline-flex items-center gap-1'>
                    {deleteMutation.isPending ? <GlassSpinner label='Deleting...' /> : <><Trash2 className='h-3.5 w-3.5' /> Delete</>}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </GlassModal>
    </section>
  );
}
