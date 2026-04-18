'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, RefreshCw } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';

import { GlassCard } from '@/components/glass/glass-card';
import { useCurrencyRates } from '@/lib/query/hooks/use-dashboard';
import { localizeText } from '@/lib/ui/messages';

const Sparkline = dynamic(
  () => import('@/components/dashboard/sparkline').then((m) => m.Sparkline),
  {
    ssr: false,
  },
);

function useInViewOnce<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.2 },
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, []);

  return { ref, inView };
}

export function CurrencyRatesCard() {
  const [open, setOpen] = useState(false);
  const { ref, inView } = useInViewOnce<HTMLDivElement>();
  const ratesQuery = useCurrencyRates(open);

  const items = useMemo(() => ratesQuery.data?.items ?? [], [ratesQuery.data?.items]);

  return (
    <GlassCard className='p-4'>
      <button
        type='button'
        onClick={() => setOpen((value) => !value)}
        className='flex w-full items-center justify-between gap-3'
      >
        <div className='text-left'>
          <h2 className='text-sm font-semibold text-white'>Currency Rates</h2>
          <p className='text-xs text-white/60'>Realtime snapshot (cached by backend)</p>
        </div>
        <div className='flex items-center gap-2'>
          {ratesQuery.isFetching && <RefreshCw className='h-3.5 w-3.5 animate-spin text-cyan-300' />}
          <ChevronDown className={`h-4 w-4 text-white/80 transition-transform ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 26 }}
            className='overflow-hidden'
          >
            <div ref={ref} className='mt-3 space-y-2'>
              {ratesQuery.isLoading && <p className='text-xs text-white/60'>{localizeText('Loading rates...', 'Dang tai ty gia...')}</p>}
              {ratesQuery.isError && (
                <div className='rounded-xl border border-red-400/25 bg-red-500/10 p-2'>
                  <p className='text-xs text-red-300'>{localizeText('Failed to load currency rates.', 'Tai ty gia that bai.')}</p>
                  <button
                    type='button'
                    onClick={() => ratesQuery.refetch()}
                    className='mt-1 rounded border border-white/20 bg-white/10 px-2 py-1 text-[11px] text-white'
                  >
                    {localizeText('Retry', 'Thu lai')}
                  </button>
                </div>
              )}

              {items.map((item) => {
                const positive = item.changePct >= 0;
                return (
                  <motion.div
                    key={item.symbol}
                    whileTap={{ scale: 0.98 }}
                    className='grid grid-cols-[1fr_auto_auto] items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-2 transition-colors hover:bg-white/[0.06]'
                  >
                    <div>
                      <p className='text-sm font-semibold text-white'>{item.symbol}</p>
                      <p className='text-xs text-white/65'>{item.rate.toFixed(4)}</p>
                    </div>
                    <span className={`text-xs font-medium ${positive ? 'text-cyan-300' : 'text-pink-300'}`}>
                      {positive ? '+' : ''}
                      {item.changePct.toFixed(2)}%
                    </span>
                    <div className='w-[84px]'>{inView ? <Sparkline points={item.sparkline} /> : <div className='h-7' />}</div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  );
}

