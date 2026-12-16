import { z } from 'zod';

export const attendanceStatusEnum = z.enum([
  'PRESENT',
  'ABSENT',
  'MEDICAL_LEAVE',
  'WORK_FROM_HOME',
  'HALF_DAY',
]);

export const upsertAttendanceSchema = z.object({
  employeeId: z.string().uuid('Valid employee ID is required.'),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format.')
    .optional(),
  status: attendanceStatusEnum,
  task: z.string().trim().max(300, 'Task description cannot exceed 300 characters.').default(''),
  checkInTime: z.string().trim().max(20).optional().or(z.literal('')),
  notes: z.string().trim().max(300).optional().or(z.literal('')),
});

export const updateAttendanceSchema = z.object({
  status: attendanceStatusEnum.optional(),
  task: z.string().trim().max(300).optional(),
  checkInTime: z.string().trim().max(20).optional().or(z.literal('')),
  notes: z.string().trim().max(300).optional().or(z.literal('')),
});

export const attendanceQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format.')
    .optional(),
  search: z.string().trim().optional(),
  department: z.string().trim().optional(),
  role: z.string().trim().optional(),
  position: z.string().trim().optional(),
  status: z.string().trim().optional(),
});
