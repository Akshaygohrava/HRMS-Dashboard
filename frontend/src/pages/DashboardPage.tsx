import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarCheck2,
  CalendarClock,
  Loader2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { StatCard } from '../components/ui/StatCard';
import { STATUS_LABELS } from '../lib/constants';
import { extractApiError, formatDate, formatDateRange } from '../lib/utils';
import { dashboardApi } from '../services/dashboard.service';
import { toast } from '../store/toastStore';
import { DashboardOverview } from '../types';

const DEPT_COLORS = ['#4D007D', '#6D28D9', '#7C3AED', '#8B5CF6', '#A78BFA', '#C4B5FD'];
const ATTENDANCE_COLORS: Record<string, string> = {
  PRESENT: '#10b981',
  WORK_FROM_HOME: '#6366f1',
  HALF_DAY: '#f59e0b',
  MEDICAL_LEAVE: '#f97316',
  ABSENT: '#f43f5e',
};

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await dashboardApi.getOverview();
        if (active) setData(res);
      } catch (err) {
        const { message } = extractApiError(err, 'Failed to load dashboard overview.');
        toast.error('Dashboard Error', message);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-500 gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-[#4D007D]" />
        <p className="text-sm font-medium">Loading live HRMS metrics...</p>
      </div>
    );
  }

  if (!data) return null;

  const attendanceChartData = data.attendanceBreakdown.map((item) => ({
    name: STATUS_LABELS[item.status] || item.status,
    status: item.status,
    count: item.count,
  }));

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Employees"
          value={data.kpis.totalEmployees}
          sublabel={`${data.kpis.activeEmployees} active across departments`}
          icon={<Users className="h-5 w-5" />}
          accent="violet"
          onClick={() => navigate('/employees')}
        />
        <StatCard
          label="Active Candidates"
          value={data.kpis.totalCandidates}
          sublabel="In hiring pipeline"
          icon={<UserPlus className="h-5 w-5" />}
          accent="sky"
          onClick={() => navigate('/candidates')}
        />
        <StatCard
          label="Working Today"
          value={data.kpis.presentToday}
          sublabel={`Attendance for ${formatDate(data.today)}`}
          icon={<UserCheck className="h-5 w-5" />}
          accent="emerald"
          onClick={() => navigate('/attendance')}
        />
        <StatCard
          label="Pending Leaves"
          value={data.kpis.pendingLeaves}
          sublabel={`${data.kpis.approvedLeavesTodayCount} approved off today`}
          icon={<CalendarClock className="h-5 w-5" />}
          accent="amber"
          onClick={() => navigate('/leaves')}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Department Headcount */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Headcount by Department</h2>
              <p className="text-xs text-slate-500">Live PostgreSQL distribution across teams</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/employees')}
              rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
            >
              Directory
            </Button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.departmentBreakdown} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: '#f5f3ff' }}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Employees" radius={[8, 8, 0, 0]} maxBarSize={44}>
                  {data.departmentBreakdown.map((entry, index) => (
                    <Cell key={entry.department} fill={DEPT_COLORS[index % DEPT_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Today's Attendance Breakdown */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Today&apos;s Attendance</h2>
              <p className="text-xs text-slate-500">{formatDate(data.today)} breakdown</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/attendance')}
              rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
            >
              Manage
            </Button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={attendanceChartData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={105} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Employees" radius={[0, 8, 8, 0]} maxBarSize={24}>
                  {attendanceChartData.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={ATTENDANCE_COLORS[entry.status] || '#4D007D'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Approved Leaves Today */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarCheck2 className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">Approved Off Today</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/leaves')}>
              Calendar
            </Button>
          </div>

          {data.approvedLeavesToday.length === 0 ? (
            <div className="rounded-xl bg-slate-50 border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
              No employees on approved leave today.
            </div>
          ) : (
            <div className="space-y-3">
              {data.approvedLeavesToday.map((leave) => (
                <div
                  key={leave.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={leave.employee.fullName} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {leave.employee.fullName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {leave.employee.department} • {formatDateRange(leave.startDate, leave.endDate)}
                      </p>
                    </div>
                  </div>
                  <Badge value={leave.leaveType} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Candidates */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">Recent Candidates</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/candidates')}>
              View All
            </Button>
          </div>
          <div className="space-y-3">
            {data.recentCandidates.map((cand) => (
              <div
                key={cand.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar name={cand.fullName} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{cand.fullName}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {cand.position} • {cand.experience} yrs
                    </p>
                  </div>
                </div>
                <Badge value={cand.status} />
              </div>
            ))}
          </div>
        </div>

        {/* Recent Leave Requests */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">Recent Leave Requests</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/leaves')}>
              Review
            </Button>
          </div>
          <div className="space-y-3">
            {data.recentLeaves.map((leave) => (
              <div
                key={leave.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {leave.employee.fullName}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {formatDateRange(leave.startDate, leave.endDate)}
                  </p>
                </div>
                <Badge value={leave.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
