import { prisma } from '../config/prisma';

export const dashboardService = {
  async getOverview() {
    const todayIso = new Date().toISOString().slice(0, 10);
    const todayDate = new Date(`${todayIso}T00:00:00.000Z`);

    const [
      totalEmployees,
      activeEmployees,
      totalCandidates,
      pendingLeaves,
      approvedLeavesToday,
      todayAttendance,
      departmentBreakdown,
      candidatePipeline,
      recentLeaves,
      recentCandidates,
    ] = await Promise.all([
      prisma.employee.count(),
      prisma.employee.count({ where: { status: 'ACTIVE' } }),
      prisma.candidate.count(),
      prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
      prisma.leaveRequest.findMany({
        where: {
          status: 'APPROVED',
          startDate: { lte: todayDate },
          endDate: { gte: todayDate },
        },
        include: {
          employee: {
            select: {
              id: true,
              fullName: true,
              department: true,
              position: true,
            },
          },
        },
      }),
      prisma.attendance.groupBy({
        by: ['status'],
        where: { date: todayDate },
        _count: { status: true },
      }),
      prisma.employee.groupBy({
        by: ['department'],
        _count: { department: true },
        orderBy: { _count: { department: 'desc' } },
      }),
      prisma.candidate.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
      prisma.leaveRequest.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          employee: {
            select: {
              id: true,
              fullName: true,
              department: true,
              position: true,
            },
          },
        },
      }),
      prisma.candidate.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const attendanceMap: Record<string, number> = {
      PRESENT: 0,
      ABSENT: 0,
      MEDICAL_LEAVE: 0,
      WORK_FROM_HOME: 0,
      HALF_DAY: 0,
    };
    for (const row of todayAttendance) {
      attendanceMap[row.status] = row._count.status;
    }

    return {
      today: todayIso,
      kpis: {
        totalEmployees,
        activeEmployees,
        totalCandidates,
        pendingLeaves,
        approvedLeavesTodayCount: approvedLeavesToday.length,
        presentToday: attendanceMap.PRESENT + attendanceMap.WORK_FROM_HOME + attendanceMap.HALF_DAY,
      },
      attendanceBreakdown: Object.entries(attendanceMap).map(([status, count]) => ({
        status,
        count,
      })),
      departmentBreakdown: departmentBreakdown.map((d) => ({
        department: d.department,
        count: d._count.department,
      })),
      candidatePipeline: candidatePipeline.map((c) => ({
        status: c.status,
        count: c._count.status,
      })),
      approvedLeavesToday,
      recentLeaves,
      recentCandidates,
    };
  },
};
