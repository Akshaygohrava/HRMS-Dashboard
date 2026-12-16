import { LeaveStatus, LeaveType, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { LEAVES_DIR, removeUploadedFileIfExists } from '../config/upload';
import { AppError } from '../utils/AppError';

export interface LeaveFilterParams {
  search?: string;
  status?: string;
  leaveType?: string;
  department?: string;
  employeeId?: string;
  page: number;
  limit: number;
}

export const leaveService = {
  async list(filters: LeaveFilterParams) {
    const where: Prisma.LeaveRequestWhereInput = {};

    if (filters.status && filters.status !== 'ALL') {
      where.status = filters.status as LeaveStatus;
    }

    if (filters.leaveType && filters.leaveType !== 'ALL') {
      where.leaveType = filters.leaveType as LeaveType;
    }

    if (filters.employeeId) {
      where.employeeId = filters.employeeId;
    }

    if (filters.department && filters.department !== 'ALL') {
      where.employee = {
        department: { equals: filters.department, mode: 'insensitive' },
      };
    }

    if (filters.search) {
      where.OR = [
        { reason: { contains: filters.search, mode: 'insensitive' } },
        {
          employee: {
            OR: [
              { fullName: { contains: filters.search, mode: 'insensitive' } },
              { email: { contains: filters.search, mode: 'insensitive' } },
              { department: { contains: filters.search, mode: 'insensitive' } },
              { position: { contains: filters.search, mode: 'insensitive' } },
              { employeeCode: { contains: filters.search, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    const skip = (filters.page - 1) * filters.limit;

    const [items, total, statusCounts, distinctDepartments] = await Promise.all([
      prisma.leaveRequest.findMany({
        where,
        include: {
          employee: {
            select: {
              id: true,
              employeeCode: true,
              fullName: true,
              email: true,
              department: true,
              position: true,
              role: true,
            },
          },
        },
        orderBy: [{ createdAt: 'desc' }],
        skip,
        take: filters.limit,
      }),
      prisma.leaveRequest.count({ where }),
      prisma.leaveRequest.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
      prisma.employee.findMany({
        distinct: ['department'],
        select: { department: true },
        orderBy: { department: 'asc' },
      }),
    ]);

    const counts = {
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
    };
    for (const row of statusCounts) {
      counts[row.status] = row._count.status;
    }

    return {
      items,
      counts,
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / filters.limit)),
      },
      filterOptions: {
        departments: distinctDepartments.map((d) => d.department),
      },
    };
  },

  /**
   * Returns ONLY APPROVED leaves for the Leave Calendar section.
   * Supports fetching an entire month (to highlight calendar dates and counts)
   * or a specific date (e.g. when clicking a date or the "Today" button).
   */
  async getApprovedCalendar(params: { month?: number; year?: number; date?: string }) {
    const todayIso = new Date().toISOString().slice(0, 10);

    if (params.date) {
      const targetDate = new Date(`${params.date}T00:00:00.000Z`);
      const leaves = await prisma.leaveRequest.findMany({
        where: {
          status: 'APPROVED',
          startDate: { lte: targetDate },
          endDate: { gte: targetDate },
        },
        include: {
          employee: {
            select: {
              id: true,
              employeeCode: true,
              fullName: true,
              department: true,
              position: true,
              role: true,
            },
          },
        },
        orderBy: { startDate: 'asc' },
      });

      return {
        date: params.date,
        today: todayIso,
        leaves,
      };
    }

    const now = new Date();
    const year = params.year ?? now.getUTCFullYear();
    const month = params.month ?? now.getUTCMonth() + 1;

    const monthStart = new Date(Date.UTC(year, month - 1, 1));
    const monthEnd = new Date(Date.UTC(year, month, 0));

    const approvedLeaves = await prisma.leaveRequest.findMany({
      where: {
        status: 'APPROVED',
        startDate: { lte: monthEnd },
        endDate: { gte: monthStart },
      },
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            department: true,
            position: true,
            role: true,
          },
        },
      },
      orderBy: { startDate: 'asc' },
    });

    // Build a map of YYYY-MM-DD -> approved leaves count for quick calendar badges
    const datesMap: Record<string, number> = {};
    for (const leave of approvedLeaves) {
      const start = new Date(Math.max(leave.startDate.getTime(), monthStart.getTime()));
      const end = new Date(Math.min(leave.endDate.getTime(), monthEnd.getTime()));
      const cursor = new Date(start);
      while (cursor <= end) {
        const key = cursor.toISOString().slice(0, 10);
        datesMap[key] = (datesMap[key] ?? 0) + 1;
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
    }

    return {
      year,
      month,
      today: todayIso,
      datesMap,
      leaves: approvedLeaves,
    };
  },

  async getById(id: string) {
    const leave = await prisma.leaveRequest.findUnique({
      where: { id },
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            department: true,
            position: true,
            role: true,
          },
        },
      },
    });
    if (!leave) {
      throw new AppError('Leave request not found.', 404);
    }
    return leave;
  },

  async create(
    data: {
      employeeId: string;
      leaveType: LeaveType;
      startDate: string;
      endDate: string;
      reason: string;
      status: LeaveStatus;
    },
    file?: Express.Multer.File
  ) {
    const employee = await prisma.employee.findUnique({ where: { id: data.employeeId } });
    if (!employee) {
      removeUploadedFileIfExists(LEAVES_DIR, file?.filename);
      throw new AppError('Selected employee does not exist.', 404);
    }

    const startDate = new Date(`${data.startDate}T00:00:00.000Z`);
    const endDate = new Date(`${data.endDate}T00:00:00.000Z`);

    return prisma.leaveRequest.create({
      data: {
        employeeId: data.employeeId,
        leaveType: data.leaveType,
        startDate,
        endDate,
        reason: data.reason,
        status: data.status,
        reviewedAt: data.status !== 'PENDING' ? new Date() : null,
        documentPath: file?.filename ?? null,
        documentOriginalName: file?.originalname ?? null,
        documentMimeType: file?.mimetype ?? null,
      },
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            email: true,
            department: true,
            position: true,
            role: true,
          },
        },
      },
    });
  },

  async updateStatus(id: string, status: LeaveStatus) {
    const existing = await prisma.leaveRequest.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Leave request not found.', 404);
    }

    return prisma.leaveRequest.update({
      where: { id },
      data: {
        status,
        reviewedAt: status === 'PENDING' ? null : new Date(),
      },
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            email: true,
            department: true,
            position: true,
            role: true,
          },
        },
      },
    });
  },

  async remove(id: string) {
    const existing = await prisma.leaveRequest.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Leave request not found.', 404);
    }

    await prisma.leaveRequest.delete({ where: { id } });
    removeUploadedFileIfExists(LEAVES_DIR, existing.documentPath);
  },
};
