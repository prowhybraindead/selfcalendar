import { ReactNode } from 'react';
import clsx from 'clsx';

type GlassCardProps = {
  children: ReactNode;
  className?: string;
};

export function GlassCard({ children, className }: GlassCardProps) {
  return (
    <div
      className={clsx(
        'rounded-glass border border-white/10 bg-[rgba(255,255,255,var(--glass-alpha))] backdrop-blur-xl shadow-neon will-change-transform',
        className,
      )}
    >
      {children}
    </div>
  );
}
