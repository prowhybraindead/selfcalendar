'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { GlassCard } from '@/components/glass/glass-card';
import { useDictionary } from '@/hooks/use-dictionary';
import { bootstrapPersonalToken } from '@/lib/api/auth';
import { supabase } from '@/lib/auth/supabase';
import { useAuthStore } from '@/lib/store/auth-store';
import { triggerHaptic } from '@/lib/ui/haptics';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  personalToken: z.string().optional(),
});

const magicSchema = z.object({
  email: z.string().email(),
});

type LoginFormValues = z.infer<typeof loginSchema>;
type MagicFormValues = z.infer<typeof magicSchema>;

export function AccountAuthCard() {
  const dictionary = useDictionary();
  const [message, setMessage] = useState<string>('');
  const [isBusy, setIsBusy] = useState(false);
  const setTokens = useAuthStore((state) => state.setTokens);
  const clearTokens = useAuthStore((state) => state.clearTokens);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      personalToken: '',
    },
  });

  const magicForm = useForm<MagicFormValues>({
    resolver: zodResolver(magicSchema),
    defaultValues: {
      email: '',
    },
  });

  const handlePasswordLogin = loginForm.handleSubmit(async (values) => {
    setIsBusy(true);
    setMessage('');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error) {
      setMessage(error.message);
      setIsBusy(false);
      return;
    }

    const accessToken = data.session?.access_token ?? null;
    if (!accessToken) {
      setMessage('Missing access token from Supabase session.');
      setIsBusy(false);
      return;
    }

    const personalToken = values.personalToken?.trim() || (await bootstrapPersonalToken(accessToken));
    setTokens(accessToken, personalToken);
    setMessage('Signed in successfully.');
    setIsBusy(false);
  });

  useEffect(() => {
    const syncSession = async () => {
      const { data } = await supabase.auth.getSession();
      const accessToken = data.session?.access_token;
      if (!accessToken) {
        return;
      }

      const current = useAuthStore.getState();
      if (current.accessToken && current.personalAccessToken) {
        return;
      }

      try {
        // Session restore can happen after deep-link auth; bootstrap PAT once to re-enable protected API calls.
        const personalToken = await bootstrapPersonalToken(accessToken);
        setTokens(accessToken, personalToken);
        setMessage('Session restored successfully.');
      } catch {
        setMessage('Session restored, but PAT bootstrap failed. Please sign in again.');
      }
    };

    void syncSession();
  }, [setTokens]);

  const handleMagicLink = magicForm.handleSubmit(async (values) => {
    setIsBusy(true);
    setMessage('');
    const { error } = await supabase.auth.signInWithOtp({
      email: values.email,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${window.location.origin}/${window.location.pathname.split('/')[1]}/more/settings/`,
      },
    });

    if (error) {
      setMessage(error.message);
      setIsBusy(false);
      return;
    }

    setMessage('Magic link/OTP sent. Check your email inbox.');
    setIsBusy(false);
  });

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    clearTokens();
    setMessage('Signed out.');
  };

  return (
    <GlassCard className='p-4'>
      <h2 className='text-lg font-semibold text-white'>{dictionary.settings.accountTitle}</h2>
      <p className='mt-1 text-sm text-white/70'>{dictionary.settings.loginDescription}</p>

      <form className='mt-4 space-y-3' onSubmit={handlePasswordLogin}>
        <input
          type='email'
          placeholder={dictionary.settings.email}
          className='w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm outline-none focus:border-cyan-400'
          {...loginForm.register('email')}
        />
        <input
          type='password'
          placeholder={dictionary.settings.password}
          className='w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm outline-none focus:border-cyan-400'
          {...loginForm.register('password')}
        />
        <input
          type='password'
          placeholder={dictionary.settings.personalToken}
          className='w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm outline-none focus:border-cyan-400'
          {...loginForm.register('personalToken')}
        />
        <motion.button
          whileTap={{ scale: 0.97 }}
          type='submit'
          disabled={isBusy}
          onClick={() => triggerHaptic('soft')}
          className='w-full rounded-xl bg-neon-gradient px-4 py-2 text-sm font-semibold text-black disabled:opacity-60'
        >
          {isBusy ? 'Processing...' : dictionary.settings.loginButton}
        </motion.button>
      </form>

      <form className='mt-3 space-y-3' onSubmit={handleMagicLink}>
        <input
          type='email'
          placeholder={dictionary.settings.email}
          className='w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm outline-none focus:border-purple-400'
          {...magicForm.register('email')}
        />
        <motion.button
          whileTap={{ scale: 0.97 }}
          type='submit'
          disabled={isBusy}
          onClick={() => triggerHaptic('soft')}
          className='w-full rounded-xl border border-white/15 bg-white/[0.08] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60'
        >
          {dictionary.settings.magicButton}
        </motion.button>
      </form>

      <motion.button
        whileTap={{ scale: 0.97 }}
        type='button'
        onClick={handleSignOut}
        className='mt-3 w-full rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-200'
      >
        {dictionary.settings.signOut}
      </motion.button>

      {message && <p className='mt-3 text-xs text-white/70'>{message}</p>}
    </GlassCard>
  );
}
