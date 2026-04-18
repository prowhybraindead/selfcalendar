'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type AuthState = {
  accessToken: string | null;
  personalAccessToken: string | null;
  setTokens: (accessToken: string | null, personalAccessToken: string | null) => void;
  clearTokens: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      personalAccessToken: null,
      setTokens: (accessToken, personalAccessToken) => set({ accessToken, personalAccessToken }),
      clearTokens: () => set({ accessToken: null, personalAccessToken: null }),
    }),
    {
      name: 'selfcalendar-auth',
    },
  ),
);
