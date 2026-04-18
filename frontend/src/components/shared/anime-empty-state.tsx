type AnimeEmptyStateProps = {
  title: string;
  subtitle: string;
  variant?: 'subscriptions' | 'timeline' | 'calendar';
};

const variantMap = {
  subscriptions: {
    icon: '💿',
    auraA: 'rgba(0,245,255,0.1)',
    auraB: 'rgba(255,114,214,0.13)',
  },
  timeline: {
    icon: '🕒',
    auraA: 'rgba(87,255,207,0.12)',
    auraB: 'rgba(0,173,255,0.16)',
  },
  calendar: {
    icon: '🌙',
    auraA: 'rgba(255,150,228,0.12)',
    auraB: 'rgba(131,170,255,0.16)',
  },
} as const;

export function AnimeEmptyState({ title, subtitle, variant = 'subscriptions' }: AnimeEmptyStateProps) {
  const style = variantMap[variant];

  return (
    <div className='relative overflow-hidden rounded-2xl border border-dashed border-white/20 bg-white/[0.03] p-5 text-center'>
      <div
        className='pointer-events-none absolute inset-0'
        style={{
          backgroundImage: `radial-gradient(circle at 20% 10%, ${style.auraA}, transparent 35%), radial-gradient(circle at 80% 0%, ${style.auraB}, transparent 40%)`,
        }}
      />
      <div className='relative mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-white/[0.08] text-2xl text-cyan-200 shadow-neon'>
        <span className='animate-pulse'>{style.icon}</span>
        <span className='absolute -right-1 -top-1 text-xs text-pink-200'>✧</span>
        <span className='absolute -bottom-1 -left-1 text-xs text-cyan-200'>✧</span>
      </div>
      <p className='relative mt-3 text-sm font-semibold text-white'>{title}</p>
      <p className='relative mt-1 text-xs text-white/60'>{subtitle}</p>
    </div>
  );
}
