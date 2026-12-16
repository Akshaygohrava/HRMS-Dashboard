import { api } from '../lib/api';
import { ApiResponse, AuthResponse, User } from '../types';

export const authApi = {
  async login(payload: { email: string; password: string }) {
    const res = await api.post<ApiResponse<AuthResponse>>('/auth/login', payload);
    return res.data.data;
  },

  async register(payload: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) {
    const res = await api.post<ApiResponse<AuthResponse>>('/auth/register', payload);
    return res.data.data;
  },

  async me() {
    const res = await api.get<ApiResponse<{ user: User; expiresAt: string | null }>>('/auth/me');
    return res.data.data;
  },

  async logout() {
    await api.post('/auth/logout');
  },
};
