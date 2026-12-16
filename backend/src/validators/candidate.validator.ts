import { z } from 'zod';

export const candidateStatusEnum = z.enum([
  'NEW',
  'SCHEDULED',
  'ONGOING',
  'SELECTED',
  'REJECTED',
]);

export const createCandidateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Candidate name must be at least 2 characters.')
    .max(100),
  email: z.string().trim().toLowerCase().email('Please provide a valid email address.'),
  phone: z
    .string()
    .trim()
    .min(7, 'Phone number must be at least 7 digits.')
    .max(20, 'Phone number is too long.'),
  position: z.string().trim().min(2, 'Position is required.').max(100),
  department: z.string().trim().min(2, 'Department is required.').max(80).default('Engineering'),
  experience: z.coerce
    .number()
    .min(0, 'Experience cannot be negative.')
    .max(50, 'Experience cannot exceed 50 years.')
    .default(0),
  status: candidateStatusEnum.default('NEW'),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
});

export const updateCandidateSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  position: z.string().trim().min(2).max(100).optional(),
  department: z.string().trim().min(2).max(80).optional(),
  experience: z.coerce.number().min(0).max(50).optional(),
  status: candidateStatusEnum.optional(),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
});

export const selectCandidateSchema = z.object({
  role: z
    .enum(['INTERN', 'JUNIOR', 'FULL_TIME', 'SENIOR', 'TEAM_LEAD', 'MANAGER'])
    .optional(),
  department: z.string().trim().min(2).max(80).optional(),
  position: z.string().trim().min(2).max(100).optional(),
  dateOfJoining: z.string().optional(),
});

export const candidateQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.string().trim().optional(),
  position: z.string().trim().optional(),
  department: z.string().trim().optional(),
  minExperience: z.coerce.number().min(0).optional(),
  maxExperience: z.coerce.number().max(50).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
