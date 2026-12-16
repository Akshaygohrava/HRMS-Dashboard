import { CandidateStatus, EmployeeRole, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { removeUploadedFileIfExists, RESUMES_DIR } from '../config/upload';
import { AppError } from '../utils/AppError';

export const generateNextEmployeeCode = async (tx: Prisma.TransactionClient) => {
  const latest = await tx.employee.findFirst({
    orderBy: { createdAt: 'desc' },
    select: { employeeCode: true },
  });

  if (!latest) return 'EMP-1001';

  const match = latest.employeeCode.match(/(\d+)$/);
  const nextNum = match ? parseInt(match[1], 10) + 1 : 1001;

  // Ensure uniqueness even if older codes had gaps
  let candidateCode = `EMP-${nextNum}`;
  let counter = nextNum;
  while (await tx.employee.findUnique({ where: { employeeCode: candidateCode } })) {
    counter += 1;
    candidateCode = `EMP-${counter}`;
  }
  return candidateCode;
};

const inferRoleFromExperienceAndPosition = (
  experience: number,
  position: string
): EmployeeRole => {
  const lower = position.toLowerCase();
  if (lower.includes('intern')) return 'INTERN';
  if (lower.includes('manager') || lower.includes('director')) return 'MANAGER';
  if (lower.includes('lead') || lower.includes('architect')) return 'TEAM_LEAD';
  if (lower.includes('senior') || experience >= 5) return 'SENIOR';
  if (lower.includes('junior') || experience < 1.5) return 'JUNIOR';
  return 'FULL_TIME';
};

export interface CandidateFilterParams {
  search?: string;
  status?: string;
  position?: string;
  department?: string;
  minExperience?: number;
  maxExperience?: number;
  page: number;
  limit: number;
}

export const candidateService = {
  async list(filters: CandidateFilterParams) {
    const where: Prisma.CandidateWhereInput = {};

    if (filters.status && filters.status !== 'ALL') {
      where.status = filters.status as CandidateStatus;
    }

    if (filters.position && filters.position !== 'ALL') {
      where.position = { equals: filters.position, mode: 'insensitive' };
    }

    if (filters.department && filters.department !== 'ALL') {
      where.department = { equals: filters.department, mode: 'insensitive' };
    }

    if (filters.minExperience !== undefined || filters.maxExperience !== undefined) {
      where.experience = {
        ...(filters.minExperience !== undefined ? { gte: filters.minExperience } : {}),
        ...(filters.maxExperience !== undefined ? { lte: filters.maxExperience } : {}),
      };
    }

    if (filters.search) {
      where.OR = [
        { fullName: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        { phone: { contains: filters.search, mode: 'insensitive' } },
        { position: { contains: filters.search, mode: 'insensitive' } },
        { department: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const skip = (filters.page - 1) * filters.limit;

    const [items, total, distinctPositions, distinctDepartments] = await Promise.all([
      prisma.candidate.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: filters.limit,
      }),
      prisma.candidate.count({ where }),
      prisma.candidate.findMany({
        distinct: ['position'],
        select: { position: true },
        orderBy: { position: 'asc' },
      }),
      prisma.candidate.findMany({
        distinct: ['department'],
        select: { department: true },
        orderBy: { department: 'asc' },
      }),
    ]);

    return {
      items,
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / filters.limit)),
      },
      filterOptions: {
        positions: distinctPositions.map((d) => d.position),
        departments: distinctDepartments.map((d) => d.department),
      },
    };
  },

  async getById(id: string) {
    const candidate = await prisma.candidate.findUnique({ where: { id } });
    if (!candidate) {
      throw new AppError('Candidate not found.', 404);
    }
    return candidate;
  },

  async create(
    data: {
      fullName: string;
      email: string;
      phone: string;
      position: string;
      department: string;
      experience: number;
      status: CandidateStatus;
      notes?: string;
    },
    file?: Express.Multer.File
  ) {
    // Check if email already exists in candidates or employees
    const [existingCandidate, existingEmployee] = await Promise.all([
      prisma.candidate.findUnique({ where: { email: data.email } }),
      prisma.employee.findUnique({ where: { email: data.email } }),
    ]);

    if (existingCandidate) {
      removeUploadedFileIfExists(RESUMES_DIR, file?.filename);
      throw new AppError('A candidate with this email already exists.', 409, {
        email: ['This email is already in the candidate pipeline.'],
      });
    }

    if (existingEmployee) {
      removeUploadedFileIfExists(RESUMES_DIR, file?.filename);
      throw new AppError('An employee with this email already exists.', 409, {
        email: ['This person is already an employee.'],
      });
    }

    const candidate = await prisma.candidate.create({
      data: {
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        position: data.position,
        department: data.department,
        experience: data.experience,
        status: data.status === 'SELECTED' ? 'NEW' : data.status,
        notes: data.notes || null,
        resumePath: file?.filename ?? null,
        resumeOriginalName: file?.originalname ?? null,
      },
    });

    // If created directly with SELECTED status, immediately promote to employee atomically
    if (data.status === 'SELECTED') {
      return this.selectAndMoveToEmployee(candidate.id);
    }

    return {
      movedToEmployee: false,
      candidate,
      employee: null,
    };
  },

  async update(
    id: string,
    data: {
      fullName?: string;
      email?: string;
      phone?: string;
      position?: string;
      department?: string;
      experience?: number;
      status?: CandidateStatus;
      notes?: string;
    },
    file?: Express.Multer.File
  ) {
    const existing = await prisma.candidate.findUnique({ where: { id } });
    if (!existing) {
      removeUploadedFileIfExists(RESUMES_DIR, file?.filename);
      throw new AppError('Candidate not found.', 404);
    }

    const updatePayload: Prisma.CandidateUpdateInput = {
      ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
      ...(data.email !== undefined ? { email: data.email } : {}),
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
      ...(data.position !== undefined ? { position: data.position } : {}),
      ...(data.department !== undefined ? { department: data.department } : {}),
      ...(data.experience !== undefined ? { experience: data.experience } : {}),
      ...(data.notes !== undefined ? { notes: data.notes || null } : {}),
      ...(data.status !== undefined && data.status !== 'SELECTED'
        ? { status: data.status }
        : {}),
    };

    if (file) {
      updatePayload.resumePath = file.filename;
      updatePayload.resumeOriginalName = file.originalname;
    }

    const updated = await prisma.candidate.update({
      where: { id },
      data: updatePayload,
    });

    // Remove superseded resume file if replaced
    if (file && existing.resumePath) {
      removeUploadedFileIfExists(RESUMES_DIR, existing.resumePath);
    }

    // Per requirement: Selecting a candidate moves them to the employee list with details intact
    if (data.status === 'SELECTED') {
      return this.selectAndMoveToEmployee(updated.id);
    }

    return {
      movedToEmployee: false,
      candidate: updated,
      employee: null,
    };
  },

  /**
   * Atomically converts a Candidate into an Employee inside a PostgreSQL transaction,
   * preserving all candidate details (including resume reference) and removing them
   * from the active candidates pipeline.
   */
  async selectAndMoveToEmployee(
    candidateId: string,
    overrides?: {
      role?: EmployeeRole;
      department?: string;
      position?: string;
      dateOfJoining?: string;
    }
  ) {
    const employee = await prisma.$transaction(async (tx) => {
      const candidate = await tx.candidate.findUnique({ where: { id: candidateId } });
      if (!candidate) {
        throw new AppError('Candidate not found.', 404);
      }

      const duplicateEmployee = await tx.employee.findUnique({
        where: { email: candidate.email },
      });
      if (duplicateEmployee) {
        throw new AppError(
          `Cannot move candidate: an employee with email ${candidate.email} already exists.`,
          409
        );
      }

      const employeeCode = await generateNextEmployeeCode(tx);
      const assignedPosition = overrides?.position || candidate.position;
      const assignedRole =
        overrides?.role ||
        inferRoleFromExperienceAndPosition(candidate.experience, assignedPosition);

      const joiningDate = overrides?.dateOfJoining
        ? new Date(`${overrides.dateOfJoining}T00:00:00.000Z`)
        : new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z');

      const createdEmployee = await tx.employee.create({
        data: {
          employeeCode,
          fullName: candidate.fullName,
          email: candidate.email,
          phone: candidate.phone,
          position: assignedPosition,
          department: overrides?.department || candidate.department,
          role: assignedRole,
          status: 'ACTIVE',
          dateOfJoining: joiningDate,
          experience: candidate.experience,
          resumePath: candidate.resumePath,
          resumeOriginalName: candidate.resumeOriginalName,
          sourceCandidateId: candidate.id,
        },
      });

      await tx.candidate.delete({ where: { id: candidate.id } });

      return createdEmployee;
    });

    return {
      movedToEmployee: true,
      candidate: null,
      employee,
    };
  },

  async remove(id: string) {
    const existing = await prisma.candidate.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Candidate not found.', 404);
    }

    await prisma.candidate.delete({ where: { id } });
    removeUploadedFileIfExists(RESUMES_DIR, existing.resumePath);
  },
};
