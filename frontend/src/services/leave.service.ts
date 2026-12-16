import { api } from '../lib/api';
import { triggerBlobDownload } from '../lib/utils';
import { ApiResponse, LeaveRequest, LeaveStatus, Pagination } from '../types';

export interface LeaveListResponse {
  items: LeaveRequest[];
  counts: {
    PENDING: number;
    APPROVED: number;
    REJECTED: number;
  };
  pagination: Pagination;
  filterOptions: {
    departments: string[];
  };
}

export interface ApprovedCalendarMonthResponse {
  year: number;
  month: number;
  today: string;
  datesMap: Record<string, number>;
  leaves: LeaveRequest[];
}

export interface ApprovedCalendarDateResponse {
  date: string;
  today: string;
  leaves: LeaveRequest[];
}

export const leaveApi = {
  async list(params: {
    search?: string;
    status?: string;
    leaveType?: string;
    department?: string;
    page?: number;
    limit?: number;
  }) {
    const res = await api.get<ApiResponse<LeaveListResponse>>('/leaves', { params });
    return res.data.data;
  },

  async getApprovedCalendarMonth(year: number, month: number) {
    const res = await api.get<ApiResponse<ApprovedCalendarMonthResponse>>('/leaves/calendar', {
      params: { year, month },
    });
    return res.data.data;
  },

  async getApprovedCalendarByDate(date: string) {
    const res = await api.get<ApiResponse<ApprovedCalendarDateResponse>>('/leaves/calendar', {
      params: { date },
    });
    return res.data.data;
  },

  async create(formData: FormData) {
    const res = await api.post<ApiResponse<LeaveRequest>>('/leaves', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async updateStatus(id: string, status: LeaveStatus) {
    const res = await api.patch<ApiResponse<LeaveRequest>>(`/leaves/${id}/status`, { status });
    return res.data;
  },

  async remove(id: string) {
    const res = await api.delete<ApiResponse<null>>(`/leaves/${id}`);
    return res.data;
  },

  async downloadDocument(id: string, fallbackName: string) {
    const res = await api.get(`/leaves/${id}/document`, {
      responseType: 'blob',
    });
    triggerBlobDownload(
      res.data as Blob,
      fallbackName,
      res.headers['content-disposition']
    );
  },
};
