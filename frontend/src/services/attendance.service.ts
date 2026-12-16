import { api } from '../lib/api';
import { ApiResponse, AttendanceRow, AttendanceStatus, AttendanceSummary } from '../types';

export interface AttendanceListResponse {
  date: string;
  summary: AttendanceSummary;
  items: AttendanceRow[];
  filterOptions: {
    departments: string[];
    positions: string[];
  };
}

export const attendanceApi = {
  async list(params: {
    date?: string;
    search?: string;
    department?: string;
    role?: string;
    position?: string;
    status?: string;
  }) {
    const res = await api.get<ApiResponse<AttendanceListResponse>>('/attendance', { params });
    return res.data.data;
  },

  async upsert(payload: {
    employeeId: string;
    date: string;
    status: AttendanceStatus;
    task: string;
    checkInTime?: string;
    notes?: string;
  }) {
    const res = await api.put<ApiResponse<unknown>>('/attendance', payload);
    return res.data;
  },
};
