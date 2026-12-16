import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  expiresAt: string | null;
  sessionExpiredReason: string | null;
  setSession: (payload: { user: User; token: string; expiresAt: string }) => void;
  clearSession: (reason?: string | null) => void;
  clearExpiredReason: () => void;
  isSessionValid: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      expiresAt: null,
      sessionExpiredReason: null,

      setSession: ({ user, token, expiresAt }) =>
        set({
          user,
          token,
          expiresAt,
          sessionExpiredReason: null,
        }),

      clearSession: (reason = null) =>
        set({
          user: null,
          token: null,
          expiresAt: null,
          sessionExpiredReason: reason,
        }),

      clearExpiredReason: () => set({ sessionExpiredReason: null }),

      isSessionValid: () => {
        const { token, expiresAt } = get();
        if (!token || !expiresAt) return false;
        return new Date(expiresAt).getTime() > Date.now();
      },
    }),
    {
      name: 'vighnotech-hrms-auth',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        expiresAt: state.expiresAt,
      }),
    }
  )
);
