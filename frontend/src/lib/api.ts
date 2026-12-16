import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { toast } from '../store/toastStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

// Attach JWT Bearer token and enforce pre-flight 2-hour expiry check
api.interceptors.request.use(
  (config) => {
    const { token, expiresAt, clearSession } = useAuthStore.getState();

    if (token && expiresAt) {
      if (new Date(expiresAt).getTime() <= Date.now()) {
        clearSession('Your 2-hour HR session has expired. Please sign in again.');
        toast.warning(
          'Session Expired',
          'Your 2-hour HR session has ended. You have been logged out automatically.'
        );
        return Promise.reject(new axios.Cancel('HR session expired'));
      }
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Auto-logout immediately when backend rejects an expired/invalid token with 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl: string = error?.config?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint) {
      const { token, clearSession } = useAuthStore.getState();
      if (token) {
        const msg =
          error?.response?.data?.message ||
          'Your 2-hour HR session has expired. Please sign in again.';
        clearSession(msg);
        toast.warning('Auto-Logged Out', msg);
      }
    }

    return Promise.reject(error);
  }
);
