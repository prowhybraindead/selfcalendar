'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { GlassModal } from '@/components/shared/glass-modal';
import { GlassSpinner } from '@/components/shared/glass-spinner';
import { useCreateSubscription, useUpdateSubscription } from '@/lib/query/hooks/use-subscriptions';
import type { SubscriptionItem } from '@/types/api';

const reminderOptions = [10080, 4320, 1440, 720, 60] as const;

const subscriptionSchema = z.object({
  name: z.string().min(1),
  currency: z.string().min(3),
  amount: z.coerce.number().gt(0),
  start_date: z.string().min(1),
  cycle_value: z.coerce.number().int().gte(1),
  cycle_type: z.enum(['day', 'month', 'year']),
  payment_method: z.string().optional(),
  description: z.string().optional(),
  reminder_offsets: z.array(z.number()).min(1),
});

type SubscriptionFormValues = z.infer<typeof subscriptionSchema>;

type SubscriptionFormModalProps = {
  open: boolean;
  onClose: () => void;
  editing?: SubscriptionItem | null;
};

export function SubscriptionFormModal({ open, onClose, editing }: SubscriptionFormModalProps) {
  const createMutation = useCreateSubscription();
  const updateMutation = useUpdateSubscription();

  const form = useForm<SubscriptionFormValues>({
    resolver: zodResolver(subscriptionSchema),
    defaultValues: {
      name: '',
      currency: 'USD',
      amount: 0,
      start_date: new Date().toISOString().slice(0, 10),
      cycle_value: 1,
      cycle_type: 'month',
      payment_method: '',
      description: '',
      reminder_offsets: [1440],
    },
  });

  useEffect(() => {
    if (!editing) {
      form.reset({
        name: '',
        currency: 'USD',
        amount: 0,
        start_date: new Date().toISOString().slice(0, 10),
        cycle_value: 1,
        cycle_type: 'month',
        payment_method: '',
        description: '',
        reminder_offsets: [1440],
      });
      return;
    }

    form.reset({
      name: editing.name,
      currency: editing.currency,
      amount: Number(editing.amount),
      start_date: editing.start_date.slice(0, 10),
      cycle_value: editing.cycle_value,
      cycle_type: editing.cycle_type,
      payment_method: editing.payment_method ?? '',
      description: editing.description ?? '',
      reminder_offsets: editing.reminder_offsets?.length ? editing.reminder_offsets : [1440],
    });
  }, [editing, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = {
      ...values,
      start_date: new Date(values.start_date).toISOString(),
      payment_method: values.payment_method || null,
      description: values.description || null,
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

  const reminderValues = form.watch('reminder_offsets');

  return (
    <GlassModal open={open} onClose={onClose} title={editing ? 'Edit Subscription' : 'Add Subscription'}>
      <form className='space-y-3' onSubmit={onSubmit}>
        <input {...form.register('name')} placeholder='Name' className='w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400' />

        <div className='grid grid-cols-2 gap-2'>
          <input {...form.register('currency')} placeholder='Currency' className='rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400' />
          <input type='number' step='0.01' {...form.register('amount')} placeholder='Amount' className='rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400' />
        </div>

        <div className='grid grid-cols-3 gap-2'>
          <input type='date' {...form.register('start_date')} className='col-span-2 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400' />
          <input type='number' {...form.register('cycle_value')} className='rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400' />
        </div>

        <select {...form.register('cycle_type')} className='w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400'>
          <option value='day'>Day</option>
          <option value='month'>Month</option>
          <option value='year'>Year</option>
        </select>

        <input {...form.register('payment_method')} placeholder='Payment Method' className='w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400' />
        <textarea {...form.register('description')} placeholder='Description' className='w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400' rows={2} />

        <div>
          <p className='mb-2 text-xs text-white/70'>Reminder (at least one)</p>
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
                  {minutes >= 1440 ? `${minutes / 1440}d before` : `${minutes / 60}h before`}
                </label>
              );
            })}
          </div>
        </div>

        {form.formState.errors.reminder_offsets && (
          <p className='text-xs text-red-300'>Please select at least one reminder.</p>
        )}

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
            'Create Subscription'
          )}
        </button>
      </form>
    </GlassModal>
  );
}
