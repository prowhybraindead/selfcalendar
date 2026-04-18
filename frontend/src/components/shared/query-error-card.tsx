'use client';

import { RefreshCw } from 'lucide-react';

import { GlassCard } from '@/components/glass/glass-card';
import { localizeApiError, localizeText } from '@/lib/ui/messages';

type QueryErrorCardProps = {
  error: unknown;
  onRetry: () => void;
  titleEn: string;
  titleVi: string;
};

export function QueryErrorCard({ error, onRetry, titleEn, titleVi }: QueryErrorCardProps) {
  return (
    <GlassCard className='p-4'>
      <p className='text-sm font-semibold text-red-300'>{localizeText(titleEn, titleVi)}</p>
      <p className='mt-1 text-xs text-white/70'>{localizeApiError(error)}</p>
      <button
        type='button'
        onClick={onRetry}
        className='mt-3 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.07] px-3 py-1.5 text-xs text-white'
      >
        <RefreshCw className='h-3.5 w-3.5' />
        {localizeText('Retry', 'Thu lai')}
      </button>
    </GlassCard>
  );
}
