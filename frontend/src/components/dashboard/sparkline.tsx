'use client';

import { motion } from 'framer-motion';
import { memo } from 'react';
import { useId, useMemo } from 'react';

type SparklineProps = {
  points: number[];
  width?: number;
  height?: number;
};

function RawSparkline({ points, width = 84, height = 28 }: SparklineProps) {
  if (!points.length) {
    return <div className='h-7 w-[84px] rounded bg-white/5' />;
  }

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;

  const gradientId = useId();

  const path = useMemo(
    () =>
      points
        .map((value, idx) => {
          const x = (idx / Math.max(points.length - 1, 1)) * width;
          const y = height - ((value - min) / range) * height;
          return `${x},${y}`;
        })
        .join(' '),
    [height, min, points, range, width],
  );

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className='opacity-90'>
      <motion.polyline
        fill='none'
        stroke={`url(#${gradientId})`}
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
        points={path}
        initial={{ pathLength: 0, opacity: 0.55 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
      />
      <defs>
        <linearGradient id={gradientId} x1='0%' y1='0%' x2='100%' y2='0%'>
          <stop offset='0%' stopColor='var(--neon-start)' />
          <stop offset='100%' stopColor='var(--neon-end)' />
        </linearGradient>
      </defs>
    </svg>
  );
}

export const Sparkline = memo(RawSparkline);
