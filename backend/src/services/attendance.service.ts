import { AttendanceStatus, EmployeeRole, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';

const toUtcDateOnly = (dateStr?: string) => {
  const isoDate = dateStr || new Date().toISOString().slice(0, 10);
  return {
    isoDate,
    dateObj: new Date(`${isoDate}T00:00:00.000Z`),
  };
};

export interface AttendanceFilterParams {
  date?: string;
  search?: string;
  department?: string;
  role?: string;
  position?: string;
  status?: string;
}

export const attendanceService = {
  /**
   * Returns all active/matching employees combined with their attendance record for the chosen date.
   * This allows HR to view and immediately update tasks & attendance status for every employee.
   */
  async listByDate(filters: AttendanceFilterParams) {
    const { isoDate, dateObj } = toUtcDateOnly(filters.date);

    const employeeWhere: Prisma.EmployeeWhereInput = {
      status: { not: 'INACTIVE' },
    };

    if (filters.department && filters.department !== 'ALL') {
      employeeWhere.department = { equals: filters.department, mode: 'insensitive' };
    }

    if (filters.role && filters.role !== 'ALL') {
      employeeWhere.role = filters.role as EmployeeRole;
    }

    if (filters.position && filters.position !== 'ALL') {
      employeeWhere.position = { equals: filters.position, mode: 'insensitive' };
    }

    if (filters.search) {
      employeeWhere.OR = [
        { fullName: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        { position: { contains: filters.search, mode: 'insensitive' } },
        { department: { contains: filters.search, mode: 'insensitive' } },
        { employeeCode: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [employees, distinctDepartments, distinctPositions] = await Promise.all([
      prisma.employee.findMany({
        where: employeeWhere,
        orderBy: { fullName: 'asc' },
        include: {
          attendances: {
            where: { date: dateObj },
            take: 1,
          },
        },
      }),
      prisma.employee.findMany({
        where: { status: { not: 'INACTIVE' } },
        distinct: ['department'],
        select: { department: true },
        orderBy: { department: 'asc' },
      }),
      prisma.employee.findMany({
        where: { status: { not: 'INACTIVE' } },
        distinct: ['position'],
        select: { position: true },
        orderBy: { position: 'asc' },
      }),
    ]);

    let records = employees.map((emp) => {
      const record = emp.attendances[0] ?? null;
      return {
        employeeId: emp.id,
        employeeCode: emp.employeeCode,
        fullName: emp.fullName,
        email: emp.email,
        position: emp.position,
        department: emp.department,
        role: emp.role,
        date: isoDate,
        attendanceId: record?.id ?? null,
        status: (record?.status ?? 'PRESENT') as AttendanceStatus,
        isRecorded: Boolean(record),
        task: record?.task ?? '',
        checkInTime: record?.checkInTime ?? (record ? '09:30 AM' : ''),
        notes: record?.notes ?? '',
        updatedAt: record?.updatedAt ?? null,
      };
    });

    // Compute summary before status filter so HR always sees daily distribution
    const summary = {
      total: records.length,
      present: records.filter((r) => r.status === 'PRESENT').length,
      absent: records.filter((r) => r.status === 'ABSENT').length,
      medicalLeave: records.filter((r) => r.status === 'MEDICAL_LEAVE').length,
      workFromHome: records.filter((r) => r.status === 'WORK_FROM_HOME').length,
      halfDay: records.filter((r) => r.status === 'HALF_DAY').length,
    };

    if (filters.status && filters.status !== 'ALL') {
      records = records.filter((r) => r.status === filters.status);
    }

    return {
      date: isoDate,
      summary,
      items: records,
      filterOptions: {
        departments: distinctDepartments.map((d) => d.department),
        positions: distinctPositions.map((d) => d.position),
      },
    };
  },

  async upsert(data: {
    employeeId: string;
    date?: string;
    status: AttendanceStatus;
    task: string;
    checkInTime?: string;
    notes?: string;
  }) {
    const employee = await prisma.employee.findUnique({ where: { id: data.employeeId } });
    if (!employee) {
      throw new AppError('Employee not found.', 404);
    }

    const { dateObj } = toUtcDateOnly(data.date);

    return prisma.attendance.upsert({
      where: {
        employeeId_date: {
          employeeId: data.employeeId,
          date: dateObj,
        },
      },
      create: {
        employeeId: data.employeeId,
        date: dateObj,
        status: data.status,
        task: data.task,
        checkInTime: data.checkInTime || null,
        notes: data.notes || null,
      },
      update: {
        status: data.status,
        task: data.task,
        checkInTime: data.checkInTime || null,
        notes: data.notes || null,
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
    });
  },

  async updateById(
    id: string,
    data: {
      status?: AttendanceStatus;
      task?: string;
      checkInTime?: string;
      notes?: string;
    }
  ) {
    const existing = await prisma.attendance.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Attendance record not found.', 404);
    }

    return prisma.attendance.update({
      where: { id },
      data: {
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.task !== undefined ? { task: data.task } : {}),
        ...(data.checkInTime !== undefined ? { checkInTime: data.checkInTime || null } : {}),
        ...(data.notes !== undefined ? { notes: data.notes || null } : {}),
      },
    });
  },
};
