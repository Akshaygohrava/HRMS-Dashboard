import { api } from '../lib/api';
import { triggerBlobDownload } from '../lib/utils';
import { ApiResponse, Employee, EmployeeRole, EmployeeStatus, Pagination } from '../types';

export interface EmployeeListResponse {
  items: Employee[];
  pagination: Pagination;
  filterOptions: {
    departments: string[];
    positions: string[];
  };
}

export interface EmployeePayload {
  fullName: string;
  email: string;
  phone: string;
  position: string;
  department: string;
  role: EmployeeRole;
  status: EmployeeStatus;
  dateOfJoining: string;
  experience: number;
}

export const employeeApi = {
  async list(params: {
    search?: string;
    department?: string;
    role?: string;
    status?: string;
    position?: string;
    page?: number;
    limit?: number;
  }) {
    const res = await api.get<ApiResponse<EmployeeListResponse>>('/employees', { params });
    return res.data.data;
  },

  async create(payload: EmployeePayload) {
    const res = await api.post<ApiResponse<Employee>>('/employees', payload);
    return res.data;
  },

  async update(id: string, payload: Partial<EmployeePayload>) {
    const res = await api.patch<ApiResponse<Employee>>(`/employees/${id}`, payload);
    return res.data;
  },

  async remove(id: string) {
    const res = await api.delete<ApiResponse<null>>(`/employees/${id}`);
    return res.data;
  },

  async downloadResume(id: string, fallbackName: string) {
    const res = await api.get(`/employees/${id}/resume`, {
      responseType: 'blob',
    });
    triggerBlobDownload(
      res.data as Blob,
      fallbackName.endsWith('.pdf') ? fallbackName : `${fallbackName}.pdf`,
      res.headers['content-disposition']
    );
  },
};
