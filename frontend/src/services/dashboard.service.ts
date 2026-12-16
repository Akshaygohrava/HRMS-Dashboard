import { api } from '../lib/api';
import { ApiResponse, DashboardOverview } from '../types';

export const dashboardApi = {
  async getOverview() {
    const res = await api.get<ApiResponse<DashboardOverview>>('/dashboard/overview');
    return res.data.data;
  },
};
