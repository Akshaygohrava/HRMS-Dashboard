import { z } from 'zod';

export const employeeRoleEnum = z.enum([
  'INTERN',
  'JUNIOR',
  'FULL_TIME',
  'SENIOR',
  'TEAM_LEAD',
  'MANAGER',
]);

export const employeeStatusEnum = z.enum(['ACTIVE', 'ON_LEAVE', 'INACTIVE']);

export const createEmployeeSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Employee name must be at least 2 characters.')
    .max(100),
  email: z.string().trim().toLowerCase().email('Please provide a valid email address.'),
  phone: z.string().trim().min(7, 'Phone number must be at least 7 digits.').max(20),
  position: z.string().trim().min(2, 'Position is required.').max(100),
  department: z.string().trim().min(2, 'Department is required.').max(80),
  role: employeeRoleEnum.default('FULL_TIME'),
  status: employeeStatusEnum.default('ACTIVE'),
  dateOfJoining: z.string().min(1, 'Date of joining is required.'),
  experience: z.coerce.number().min(0).max(50).default(0),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

export const employeeQuerySchema = z.object({
  search: z.string().trim().optional(),
  department: z.string().trim().optional(),
  role: z.string().trim().optional(),
  status: z.string().trim().optional(),
  position: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
