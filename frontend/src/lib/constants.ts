import {
  AttendanceStatus,
  CandidateStatus,
  EmployeeRole,
  EmployeeStatus,
  LeaveStatus,
  LeaveType,
} from '../types';

export const DEPARTMENTS = [
  'Engineering',
  'Design',
  'Product',
  'Human Resources',
  'Marketing',
  'Operations',
  'Finance',
  'Sales',
];

export const CANDIDATE_STATUS_OPTIONS: { value: CandidateStatus; label: string }[] = [
  { value: 'NEW', label: 'New' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'ONGOING', label: 'Ongoing' },
  { value: 'SELECTED', label: 'Selected (Move to Employees)' },
  { value: 'REJECTED', label: 'Rejected' },
];

export const EMPLOYEE_ROLE_OPTIONS: { value: EmployeeRole; label: string }[] = [
  { value: 'INTERN', label: 'Intern' },
  { value: 'JUNIOR', label: 'Junior' },
  { value: 'FULL_TIME', label: 'Full Time' },
  { value: 'SENIOR', label: 'Senior' },
  { value: 'TEAM_LEAD', label: 'Team Lead' },
  { value: 'MANAGER', label: 'Manager' },
];

export const EMPLOYEE_STATUS_OPTIONS: { value: EmployeeStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'ON_LEAVE', label: 'On Leave' },
  { value: 'INACTIVE', label: 'Inactive' },
];

export const ATTENDANCE_STATUS_OPTIONS: { value: AttendanceStatus; label: string }[] = [
  { value: 'PRESENT', label: 'Present' },
  { value: 'WORK_FROM_HOME', label: 'Work From Home' },
  { value: 'HALF_DAY', label: 'Half Day' },
  { value: 'MEDICAL_LEAVE', label: 'Medical Leave' },
  { value: 'ABSENT', label: 'Absent' },
];

export const LEAVE_TYPE_OPTIONS: { value: LeaveType; label: string }[] = [
  { value: 'CASUAL', label: 'Casual Leave' },
  { value: 'SICK', label: 'Sick Leave' },
  { value: 'ANNUAL', label: 'Annual Leave' },
  { value: 'MATERNITY', label: 'Maternity Leave' },
  { value: 'PATERNITY', label: 'Paternity Leave' },
  { value: 'UNPAID', label: 'Unpaid Leave' },
];

export const LEAVE_STATUS_OPTIONS: { value: LeaveStatus; label: string }[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
];

export const ROLE_LABELS: Record<EmployeeRole, string> = {
  INTERN: 'Intern',
  JUNIOR: 'Junior',
  FULL_TIME: 'Full Time',
  SENIOR: 'Senior',
  TEAM_LEAD: 'Team Lead',
  MANAGER: 'Manager',
};

export const STATUS_LABELS: Record<string, string> = {
  NEW: 'New',
  SCHEDULED: 'Scheduled',
  ONGOING: 'Ongoing',
  SELECTED: 'Selected',
  REJECTED: 'Rejected',
  ACTIVE: 'Active',
  ON_LEAVE: 'On Leave',
  INACTIVE: 'Inactive',
  PRESENT: 'Present',
  ABSENT: 'Absent',
  MEDICAL_LEAVE: 'Medical Leave',
  WORK_FROM_HOME: 'Work From Home',
  HALF_DAY: 'Half Day',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  CASUAL: 'Casual',
  SICK: 'Sick',
  ANNUAL: 'Annual',
  MATERNITY: 'Maternity',
  PATERNITY: 'Paternity',
  UNPAID: 'Unpaid',
};
