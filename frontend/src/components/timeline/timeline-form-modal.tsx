'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { GlassModal } from '@/components/shared/glass-modal';
import { GlassSpinner } from '@/components/shared/glass-spinner';
import { useCreateEvent, useUpdateEvent } from '@/lib/query/hooks/use-events';
import type { TimelineEvent } from '@/types/api';

const reminderOptions = [1440, 720, 60, 30, 15, 5] as const;

const eventSchema = z.object({
  title: z.string().min(1),
  date: z.string().min(1),
  time: z.string().optional(),
  category: z.string().optional(),
  description: z.string().optional(),
  reminder_offsets: z.array(z.number()),
});

type EventFormValues = z.infer<typeof eventSchema>;

type TimelineFormModalProps = {
  open: boolean;
  onClose: () => void;
  editing?: TimelineEvent | null;
};

export function TimelineFormModal({ open, onClose, editing }: TimelineFormModalProps) {
  const createMutation = useCreateEvent();
  const updateMutation = useUpdateEvent();

  const form = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      title: '',
      date: new Date().toISOString().slice(0, 10),
      time: '09:00',
      category: 'Personal',
      description: '',
      reminder_offsets: [],
    },
  });

  useEffect(() => {
    if (!editing) {
      form.reset({
        title: '',
        date: new Date().toISOString().slice(0, 10),
        time: '09:00',
        category: 'Personal',
        description: '',
        reminder_offsets: [],
      });
      return;
    }

    form.reset({
      title: editing.title,
      date: editing.event_date.slice(0, 10),
      time: editing.event_time ?? '09:00',
      category: editing.category ?? 'Personal',
      description: editing.description ?? '',
      reminder_offsets: editing.reminder_offsets ?? [],
    });
  }, [editing, form]);

  const reminderValues = form.watch('reminder_offsets');

  const onSubmit = form.handleSubmit(async (values) => {
    const eventDate = new Date(`${values.date}T${values.time || '00:00'}:00`).toISOString();
    const payload = {
      title: values.title,
      event_date: eventDate,
      event_time: values.time || null,
      category: values.category || null,
      description: values.description || null,
      reminder_offsets: values.reminder_offsets,
    };

    if (editing) {
      try {
        await updateMutation.mutateAsync({ id: editing.id, payload });
      } catch {
        return;
      }
    } else {
      try {
        await createMutation.mutateAsync(payload);
      } catch {
        return;
      }
    }

    onClose();
  });

  return (
    <GlassModal open={open} onClose={onClose} title={editing ? 'Edit Event' : 'Add Event'}>
      <form className='space-y-3' onSubmit={onSubmit}>
        <input {...form.register('title')} placeholder='Title' className='w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400' />

        <div className='grid grid-cols-2 gap-2'>
          <input type='date' {...form.register('date')} className='rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400' />
          <input type='time' {...form.register('time')} className='rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400' />
        </div>

        <select {...form.register('category')} className='w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400'>
          <option>Personal</option>
          <option>Work</option>
          <option>Study</option>
          <option>Friend</option>
          <option>Family</option>
          <option>Health</option>
          <option>Entertainment</option>
          <option>Other</option>
        </select>

        <textarea {...form.register('description')} rows={2} placeholder='Description' className='w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400' />

        <div>
          <p className='mb-2 text-xs text-white/70'>Reminders (optional)</p>
          <div className='grid grid-cols-2 gap-2'>
            {reminderOptions.map((minutes) => {
              const checked = reminderValues.includes(minutes);
              return (
                <label key={minutes} className='flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1.5 text-xs text-white/85'>
                  <input
                    type='checkbox'
                    checked={checked}
                    onChange={(event) => {
                      const next = event.target.checked
                        ? [...reminderValues, minutes]
                        : reminderValues.filter((item) => item !== minutes);
                      form.setValue('reminder_offsets', next, { shouldValidate: true });
                    }}
                  />
                  {minutes >= 60 ? `${minutes / 60}h before` : `${minutes}m before`}
                </label>
              );
            })}
          </div>
        </div>

        <button
          type='submit'
          disabled={createMutation.isPending || updateMutation.isPending}
          className='w-full rounded-xl bg-neon-gradient px-4 py-2 text-sm font-semibold text-black disabled:opacity-70'
        >
          {createMutation.isPending || updateMutation.isPending ? (
            <GlassSpinner label={editing ? 'Saving...' : 'Creating...'} />
          ) : editing ? (
            'Save Changes'
          ) : (
            'Create Event'
          )}
        </button>
      </form>
    </GlassModal>
  );
}
