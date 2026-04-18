'use client';

import { motion } from 'framer-motion';

import { GlassCard } from '@/components/glass/glass-card';
import { useAppSettingsStore, type AnimationLevel, type GlassIntensity, type ThemeVariant } from '@/lib/store/settings/app-settings-store';
import { triggerHaptic } from '@/lib/ui/haptics';

const themeVariants: Array<{ key: ThemeVariant; label: string; preview: string }> = [
  { key: 'cyanPurple', label: 'Cyan Purple', preview: 'from-cyan-300 to-fuchsia-500' },
  { key: 'sakuraPink', label: 'Sakura Pink', preview: 'from-pink-300 to-pink-500' },
  { key: 'cyberBlue', label: 'Cyber Blue', preview: 'from-sky-300 to-blue-500' },
  { key: 'pastelAnime', label: 'Pastel Anime', preview: 'from-cyan-200 to-pink-300' },
  { key: 'neonNight', label: 'Neon Night', preview: 'from-emerald-300 to-sky-500' },
];

const glassIntensities: Array<{ key: GlassIntensity; label: string }> = [
  { key: 'low', label: 'Low' },
  { key: 'medium', label: 'Medium' },
  { key: 'high', label: 'High' },
];

const animationLevels: Array<{ key: AnimationLevel; label: string }> = [
  { key: 'low', label: 'Low' },
  { key: 'medium', label: 'Medium' },
  { key: 'high', label: 'High' },
];

export function AppearanceSettingsCard() {
  const appearance = useAppSettingsStore((state) => state.appearance);
  const setThemeVariant = useAppSettingsStore((state) => state.setThemeVariant);
  const setGlassIntensity = useAppSettingsStore((state) => state.setGlassIntensity);
  const setAnimationLevel = useAppSettingsStore((state) => state.setAnimationLevel);

  return (
    <GlassCard className='space-y-4 p-4'>
      <h2 className='text-sm font-semibold text-white'>Appearance</h2>

      <div>
        <p className='mb-2 text-xs text-white/70'>Anime Theme Variant</p>
        <div className='grid grid-cols-2 gap-2 md:grid-cols-3'>
          {themeVariants.map((item) => (
            <motion.button
              whileTap={{ scale: 0.97 }}
              key={item.key}
              type='button'
              onClick={() => {
                triggerHaptic('soft');
                setThemeVariant(item.key);
              }}
              className={`rounded-xl border px-2 py-2 text-xs ${
                appearance.themeVariant === item.key
                  ? 'border-cyan-300/60 bg-cyan-300/10 text-cyan-200'
                  : 'border-white/10 bg-white/[0.03] text-white/75'
              }`}
            >
              <span className={`mb-1 block h-2.5 w-full rounded-full bg-gradient-to-r ${item.preview}`} />
              {item.label}
            </motion.button>
          ))}
        </div>
      </div>

      <div>
        <p className='mb-2 text-xs text-white/70'>Glass Intensity</p>
        <div className='grid grid-cols-3 gap-2'>
          {glassIntensities.map((item) => (
            <motion.button
              whileTap={{ scale: 0.97 }}
              key={item.key}
              type='button'
              onClick={() => {
                triggerHaptic('soft');
                setGlassIntensity(item.key);
              }}
              className={`rounded-xl border px-2 py-2 text-xs ${
                appearance.glassIntensity === item.key
                  ? 'border-cyan-300/60 bg-cyan-300/10 text-cyan-200'
                  : 'border-white/10 bg-white/[0.03] text-white/75'
              }`}
            >
              {item.label}
            </motion.button>
          ))}
        </div>
      </div>

      <div>
        <p className='mb-2 text-xs text-white/70'>Animation Level</p>
        <div className='grid grid-cols-3 gap-2'>
          {animationLevels.map((item) => (
            <motion.button
              whileTap={{ scale: 0.97 }}
              key={item.key}
              type='button'
              onClick={() => {
                triggerHaptic('soft');
                setAnimationLevel(item.key);
              }}
              className={`rounded-xl border px-2 py-2 text-xs ${
                appearance.animationLevel === item.key
                  ? 'border-cyan-300/60 bg-cyan-300/10 text-cyan-200'
                  : 'border-white/10 bg-white/[0.03] text-white/75'
              }`}
            >
              {item.label}
            </motion.button>
          ))}
        </div>
      </div>

      <div className='rounded-xl border border-white/10 bg-white/[0.03] p-3'>
        <p className='text-xs text-white/70'>Live Preview</p>
        <div className='mt-2 rounded-xl bg-neon-gradient p-[1px]'>
          <div className='rounded-xl bg-black/70 p-3 text-sm text-white'>
            Theme preview: dreamy anime glow with premium neon glass layers.
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
