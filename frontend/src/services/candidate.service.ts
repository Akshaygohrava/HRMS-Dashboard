import { api } from '../lib/api';
import { triggerBlobDownload } from '../lib/utils';
import { ApiResponse, Candidate, Employee, EmployeeRole, Pagination } from '../types';

export interface CandidateListResponse {
  items: Candidate[];
  pagination: Pagination;
  filterOptions: {
    positions: string[];
    departments: string[];
  };
}

export interface CandidateMutationResponse {
  movedToEmployee: boolean;
  candidate: Candidate | null;
  employee: Employee | null;
}

export const candidateApi = {
  async list(params: {
    search?: string;
    status?: string;
    position?: string;
    department?: string;
    page?: number;
    limit?: number;
  }) {
    const res = await api.get<ApiResponse<CandidateListResponse>>('/candidates', { params });
    return res.data.data;
  },

  async create(formData: FormData) {
    const res = await api.post<ApiResponse<CandidateMutationResponse>>('/candidates', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async update(id: string, payload: FormData | Record<string, unknown>) {
    const isFormData = payload instanceof FormData;
    const res = await api.patch<ApiResponse<CandidateMutationResponse>>(
      `/candidates/${id}`,
      payload,
      isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
    );
    return res.data;
  },

  async selectAndMove(
    id: string,
    payload?: {
      role?: EmployeeRole;
      department?: string;
      position?: string;
      dateOfJoining?: string;
    }
  ) {
    const res = await api.post<ApiResponse<CandidateMutationResponse>>(
      `/candidates/${id}/select`,
      payload || {}
    );
    return res.data;
  },

  async remove(id: string) {
    const res = await api.delete<ApiResponse<null>>(`/candidates/${id}`);
    return res.data;
  },

  async downloadResume(id: string, fallbackName: string) {
    const res = await api.get(`/candidates/${id}/resume`, {
      responseType: 'blob',
    });
    triggerBlobDownload(
      res.data as Blob,
      fallbackName.endsWith('.pdf') ? fallbackName : `${fallbackName}.pdf`,
      res.headers['content-disposition']
    );
  },
};
