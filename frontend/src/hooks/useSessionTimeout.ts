import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { toast } from '../store/toastStore';

/**
 * Enforces the 2-hour HR session limit on the client:
 * - Tracks live remaining milliseconds every second for the header countdown badge.
 * - Schedules automatic logout at the exact server-issued expiration timestamp.
 * - Re-validates when the browser tab regains focus after sleep/inactivity.
 */
export function useSessionTimeout() {
  const { token, expiresAt, clearSession } = useAuthStore();
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    expiresAt ? Math.max(0, new Date(expiresAt).getTime() - Date.now()) : 0
  );

  useEffect(() => {
    if (!token || !expiresAt) {
      setRemainingMs(0);
      return;
    }

    const expiryTime = new Date(expiresAt).getTime();

    const triggerAutoLogout = () => {
      const reason = 'Your 2-hour HR session has expired. Please log in again to continue.';
      clearSession(reason);
      toast.warning('Session Expired', reason);
    };

    const checkSession = () => {
      const left = expiryTime - Date.now();
      if (left <= 0) {
        setRemainingMs(0);
        triggerAutoLogout();
        return false;
      }
      setRemainingMs(left);
      return true;
    };

    if (!checkSession()) return;

    const interval = window.setInterval(checkSession, 1000);
    const timeout = window.setTimeout(triggerAutoLogout, Math.max(0, expiryTime - Date.now()));

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkSession();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', checkSession);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', checkSession);
    };
  }, [token, expiresAt, clearSession]);

  return {
    remainingMs,
    isExpiringSoon: remainingMs > 0 && remainingMs <= 10 * 60 * 1000, // under 10 min
  };
}
