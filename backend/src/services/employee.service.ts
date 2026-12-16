import { EmployeeRole, EmployeeStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { removeUploadedFileIfExists, RESUMES_DIR } from '../config/upload';
import { AppError } from '../utils/AppError';
import { generateNextEmployeeCode } from './candidate.service';

export interface EmployeeFilterParams {
  search?: string;
  department?: string;
  role?: string;
  status?: string;
  position?: string;
  page: number;
  limit: number;
}

export const employeeService = {
  async list(filters: EmployeeFilterParams) {
    const where: Prisma.EmployeeWhereInput = {};

    if (filters.department && filters.department !== 'ALL') {
      where.department = { equals: filters.department, mode: 'insensitive' };
    }

    if (filters.role && filters.role !== 'ALL') {
      where.role = filters.role as EmployeeRole;
    }

    if (filters.status && filters.status !== 'ALL') {
      where.status = filters.status as EmployeeStatus;
    }

    if (filters.position && filters.position !== 'ALL') {
      where.position = { equals: filters.position, mode: 'insensitive' };
    }

    if (filters.search) {
      where.OR = [
        { fullName: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        { phone: { contains: filters.search, mode: 'insensitive' } },
        { position: { contains: filters.search, mode: 'insensitive' } },
        { department: { contains: filters.search, mode: 'insensitive' } },
        { employeeCode: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const skip = (filters.page - 1) * filters.limit;

    const [items, total, distinctDepartments, distinctPositions] = await Promise.all([
      prisma.employee.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: filters.limit,
      }),
      prisma.employee.count({ where }),
      prisma.employee.findMany({
        distinct: ['department'],
        select: { department: true },
        orderBy: { department: 'asc' },
      }),
      prisma.employee.findMany({
        distinct: ['position'],
        select: { position: true },
        orderBy: { position: 'asc' },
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
        departments: distinctDepartments.map((d) => d.department),
        positions: distinctPositions.map((d) => d.position),
      },
    };
  },

  async getById(id: string) {
    const employee = await prisma.employee.findUnique({
      where: { id },
      include: {
        attendances: { orderBy: { date: 'desc' }, take: 10 },
        leaves: { orderBy: { startDate: 'desc' }, take: 10 },
      },
    });
    if (!employee) {
      throw new AppError('Employee not found.', 404);
    }
    return employee;
  },

  async create(data: {
    fullName: string;
    email: string;
    phone: string;
    position: string;
    department: string;
    role: EmployeeRole;
    status: EmployeeStatus;
    dateOfJoining: string;
    experience: number;
  }) {
    const existing = await prisma.employee.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new AppError('An employee with this email already exists.', 409, {
        email: ['This email is already assigned to an employee.'],
      });
    }

    return prisma.$transaction(async (tx) => {
      const employeeCode = await generateNextEmployeeCode(tx);
      return tx.employee.create({
        data: {
          employeeCode,
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          position: data.position,
          department: data.department,
          role: data.role,
          status: data.status,
          dateOfJoining: new Date(`${data.dateOfJoining}T00:00:00.000Z`),
          experience: data.experience,
        },
      });
    });
  },

  async update(
    id: string,
    data: Partial<{
      fullName: string;
      email: string;
      phone: string;
      position: string;
      department: string;
      role: EmployeeRole;
      status: EmployeeStatus;
      dateOfJoining: string;
      experience: number;
    }>
  ) {
    const existing = await prisma.employee.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Employee not found.', 404);
    }

    return prisma.employee.update({
      where: { id },
      data: {
        ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.position !== undefined ? { position: data.position } : {}),
        ...(data.department !== undefined ? { department: data.department } : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.experience !== undefined ? { experience: data.experience } : {}),
        ...(data.dateOfJoining !== undefined
          ? { dateOfJoining: new Date(`${data.dateOfJoining}T00:00:00.000Z`) }
          : {}),
      },
    });
  },

  async remove(id: string) {
    const existing = await prisma.employee.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Employee not found.', 404);
    }

    await prisma.employee.delete({ where: { id } });
    removeUploadedFileIfExists(RESUMES_DIR, existing.resumePath);
  },
};
