'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { CalendarDays, CircleEllipsis, Home, Languages, ListChecks, TimerReset } from 'lucide-react';
import { useLanguageStore, type Locale } from '@/lib/store/language-store';
import { triggerHaptic } from '@/lib/ui/haptics';
import { useDictionary } from '@/hooks/use-dictionary';

const tabs = [
  { key: 'home', href: 'home', icon: Home },
  { key: 'calendar', href: 'calendar', icon: CalendarDays },
  { key: 'subscriptions', href: 'subscriptions', icon: ListChecks },
  { key: 'timeline', href: 'timeline', icon: TimerReset },
  { key: 'more', href: 'more/settings', icon: CircleEllipsis },
] as const;

export function BottomGlassNavbar({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const dictionary = useDictionary();
  const toggleLocale = useLanguageStore((state) => state.toggleLocale);
  const currentLocale = useLanguageStore((state) => state.locale);

  return (
    <nav className='fixed inset-x-3 bottom-3 z-50 rounded-2xl border border-white/10 bg-black/70 p-2 backdrop-blur-2xl shadow-neon'>
      <div className='grid grid-cols-6 items-center gap-1'>
        {tabs.map((tab) => {
          const href = `/${locale}/${tab.href}/`;
          const isActive = pathname.startsWith(href.replace(/\/$/, ''));
          const Icon = tab.icon;

          return (
            <motion.div whileTap={{ scale: 0.95 }} key={tab.key}>
            <Link
              href={href}
              onClick={() => triggerHaptic('soft')}
              className='relative flex min-h-[62px] flex-col items-center justify-center gap-1 rounded-xl'
            >
              {isActive && (
                <motion.span
                  layoutId='active-tab'
                  className='absolute inset-0 rounded-xl bg-white/[0.12]'
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                />
              )}
              <Icon className={`relative z-10 h-4 w-4 ${isActive ? 'text-cyan-300' : 'text-white/70'}`} />
              <span className={`relative z-10 text-[10px] ${isActive ? 'text-white' : 'text-white/65'}`}>
                {dictionary.tabs[tab.key]}
              </span>
            </Link>
            </motion.div>
          );
        })}

        <button
          type='button'
          onClick={() => {
            triggerHaptic('soft');
            toggleLocale();
            const nextLocale = currentLocale === 'en' ? 'vi' : 'en';
            window.location.pathname = window.location.pathname.replace(`/${currentLocale}/`, `/${nextLocale}/`);
          }}
          className='flex min-h-[62px] flex-col items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/85'
          aria-label='toggle language'
        >
          <Languages className='h-4 w-4' />
          <span className='mt-1 text-[10px]'>{currentLocale === 'en' ? 'VI' : 'EN'}</span>
        </button>
      </div>
    </nav>
  );
}
