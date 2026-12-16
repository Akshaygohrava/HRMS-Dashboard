import { z } from 'zod';

export const leaveTypeEnum = z.enum([
  'CASUAL',
  'SICK',
  'ANNUAL',
  'MATERNITY',
  'PATERNITY',
  'UNPAID',
]);

export const leaveStatusEnum = z.enum(['PENDING', 'APPROVED', 'REJECTED']);

export const createLeaveSchema = z
  .object({
    employeeId: z.string().uuid('Please select a valid employee.'),
    leaveType: leaveTypeEnum.default('CASUAL'),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be YYYY-MM-DD.'),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be YYYY-MM-DD.'),
    reason: z
      .string()
      .trim()
      .min(3, 'Please provide a brief reason for the leave.')
      .max(500, 'Reason cannot exceed 500 characters.'),
    status: leaveStatusEnum.default('PENDING'),
  })
  .refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
    message: 'End date must be on or after the start date.',
    path: ['endDate'],
  });

export const updateLeaveStatusSchema = z.object({
  status: leaveStatusEnum,
});

export const leaveQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.string().trim().optional(),
  leaveType: z.string().trim().optional(),
  department: z.string().trim().optional(),
  employeeId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const calendarQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD.')
    .optional(),
});
