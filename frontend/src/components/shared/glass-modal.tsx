'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { ReactNode } from 'react';

type GlassModalProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

export function GlassModal({ open, title, onClose, children }: GlassModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className='fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-3 md:items-center'
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 25 }}
            className='w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur-xl shadow-neonStrong'
          >
            <div className='mb-4 flex items-center justify-between'>
              <h3 className='text-base font-semibold text-white'>{title}</h3>
              <button type='button' onClick={onClose} className='rounded-lg border border-white/10 bg-white/5 p-1 text-white/80'>
                <X className='h-4 w-4' />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
