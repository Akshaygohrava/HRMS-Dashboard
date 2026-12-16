export type CandidateStatus = 'NEW' | 'SCHEDULED' | 'ONGOING' | 'SELECTED' | 'REJECTED';

export type EmployeeRole =
  | 'INTERN'
  | 'JUNIOR'
  | 'FULL_TIME'
  | 'SENIOR'
  | 'TEAM_LEAD'
  | 'MANAGER';

export type EmployeeStatus = 'ACTIVE' | 'ON_LEAVE' | 'INACTIVE';

export type AttendanceStatus =
  | 'PRESENT'
  | 'ABSENT'
  | 'MEDICAL_LEAVE'
  | 'WORK_FROM_HOME'
  | 'HALF_DAY';

export type LeaveType = 'CASUAL' | 'SICK' | 'ANNUAL' | 'MATERNITY' | 'PATERNITY' | 'UNPAID';

export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: string;
  createdAt?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
  expiresAt: string;
  expiresInSeconds: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Candidate {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  position: string;
  department: string;
  experience: number;
  status: CandidateStatus;
  resumePath: string | null;
  resumeOriginalName: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Employee {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string;
  position: string;
  department: string;
  role: EmployeeRole;
  status: EmployeeStatus;
  dateOfJoining: string;
  experience: number;
  resumePath: string | null;
  resumeOriginalName: string | null;
  sourceCandidateId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceRow {
  employeeId: string;
  employeeCode: string;
  fullName: string;
  email: string;
  position: string;
  department: string;
  role: EmployeeRole;
  date: string;
  attendanceId: string | null;
  status: AttendanceStatus;
  isRecorded: boolean;
  task: string;
  checkInTime: string;
  notes: string;
  updatedAt: string | null;
}

export interface AttendanceSummary {
  total: number;
  present: number;
  absent: number;
  medicalLeave: number;
  workFromHome: number;
  halfDay: number;
}

export interface LeaveEmployeeRef {
  id: string;
  employeeCode: string;
  fullName: string;
  email?: string;
  department: string;
  position: string;
  role: EmployeeRole;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  documentPath: string | null;
  documentOriginalName: string | null;
  documentMimeType: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  employee: LeaveEmployeeRef;
}

export interface DashboardOverview {
  today: string;
  kpis: {
    totalEmployees: number;
    activeEmployees: number;
    totalCandidates: number;
    pendingLeaves: number;
    approvedLeavesTodayCount: number;
    presentToday: number;
  };
  attendanceBreakdown: { status: AttendanceStatus; count: number }[];
  departmentBreakdown: { department: string; count: number }[];
  candidatePipeline: { status: CandidateStatus; count: number }[];
  approvedLeavesToday: LeaveRequest[];
  recentLeaves: LeaveRequest[];
  recentCandidates: Candidate[];
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  errors?: Record<string, string[]>;
}
