import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Check, Loader2, RotateCcw, Save, UserCheck } from 'lucide-react';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { SearchInput } from '../components/ui/SearchInput';
import { Select } from '../components/ui/Select';
import { useDebounce } from '../hooks/useDebounce';
import {
  ATTENDANCE_STATUS_OPTIONS,
  EMPLOYEE_ROLE_OPTIONS,
  ROLE_LABELS,
  STATUS_LABELS,
} from '../lib/constants';
import { extractApiError, formatDate, getTodayIso } from '../lib/utils';
import { attendanceApi } from '../services/attendance.service';
import { toast } from '../store/toastStore';
import { AttendanceRow, AttendanceStatus, AttendanceSummary } from '../types';

export const AttendancePage: React.FC = () => {
  const [date, setDate] = useState(getTodayIso());
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary>({
    total: 0,
    present: 0,
    absent: 0,
    medicalLeave: 0,
    workFromHome: 0,
    halfDay: 0,
  });
  const [departments, setDepartments] = useState<string[]>([]);
  const [positions, setPositions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [positionFilter, setPositionFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Local draft tasks map so HR can type tasks smoothly and save inline
  const [taskDrafts, setTaskDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const data = await attendanceApi.list({
        date,
        search: debouncedSearch || undefined,
        department: departmentFilter !== 'ALL' ? departmentFilter : undefined,
        role: roleFilter !== 'ALL' ? roleFilter : undefined,
        position: positionFilter !== 'ALL' ? positionFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
      });
      setRows(data.items);
      setSummary(data.summary);
      setDepartments(data.filterOptions.departments);
      setPositions(data.filterOptions.positions);

      const drafts: Record<string, string> = {};
      for (const row of data.items) {
        drafts[row.employeeId] = row.task;
      }
      setTaskDrafts(drafts);
    } catch (err) {
      const { message } = extractApiError(err, 'Failed to load attendance records.');
      toast.error('Load Error', message);
    } finally {
      setLoading(false);
    }
  }, [date, debouncedSearch, departmentFilter, roleFilter, positionFilter, statusFilter]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const handleSaveAttendance = async (
    row: AttendanceRow,
    nextStatus: AttendanceStatus,
    nextTask: string
  ) => {
    setSavingId(row.employeeId);
    try {
      await attendanceApi.upsert({
        employeeId: row.employeeId,
        date,
        status: nextStatus,
        task: nextTask,
        checkInTime: row.checkInTime || undefined,
      });

      toast.success(
        'Attendance Saved',
        `${row.fullName} updated to ${STATUS_LABELS[nextStatus]} for ${formatDate(date)}.`
      );
      await fetchAttendance();
    } catch (err) {
      const { message } = extractApiError(err, 'Failed to save attendance.');
      toast.error('Save Failed', message);
    } finally {
      setSavingId(null);
    }
  };

  const hasFilters =
    search !== '' ||
    departmentFilter !== 'ALL' ||
    roleFilter !== 'ALL' ||
    positionFilter !== 'ALL' ||
    statusFilter !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setDepartmentFilter('ALL');
    setRoleFilter('ALL');
    setPositionFilter('ALL');
    setStatusFilter('ALL');
  };

  return (
    <div className="space-y-5">
      {/* Daily Summary Pills + Date Picker */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-1.5">
            <Calendar className="h-4 w-4 text-[#4D007D]" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
              aria-label="Attendance date"
            />
          </div>
          {date !== getTodayIso() && (
            <Button variant="secondary" size="sm" onClick={() => setDate(getTodayIso())}>
              Jump to Today
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-slate-100 text-slate-700 px-3 py-1">
            Total: {summary.total}
          </span>
          <span className="rounded-full bg-emerald-50 text-emerald-700 px-3 py-1">
            Present: {summary.present}
          </span>
          <span className="rounded-full bg-indigo-50 text-indigo-700 px-3 py-1">
            WFH: {summary.workFromHome}
          </span>
          <span className="rounded-full bg-amber-50 text-amber-700 px-3 py-1">
            Half Day: {summary.halfDay}
          </span>
          <span className="rounded-full bg-orange-50 text-orange-700 px-3 py-1">
            Medical: {summary.medicalLeave}
          </span>
          <span className="rounded-full bg-rose-50 text-rose-700 px-3 py-1">
            Absent: {summary.absent}
          </span>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 flex-1">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search employee name, ID, dept..."
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: 'ALL', label: 'All Attendance' },
                ...ATTENDANCE_STATUS_OPTIONS,
              ]}
            />
            <Select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              options={[
                { value: 'ALL', label: 'All Departments' },
                ...departments.map((d) => ({ value: d, label: d })),
              ]}
            />
            <Select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              options={[{ value: 'ALL', label: 'All Roles' }, ...EMPLOYEE_ROLE_OPTIONS]}
            />
            <Select
              value={positionFilter}
              onChange={(e) => setPositionFilter(e.target.value)}
              options={[
                { value: 'ALL', label: 'All Positions' },
                ...positions.map((p) => ({ value: p, label: p })),
              ]}
            />
          </div>

          {hasFilters && (
            <Button
              variant="ghost"
              onClick={resetFilters}
              leftIcon={<RotateCcw className="h-4 w-4" />}
              className="shrink-0"
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Attendance Table & Mobile Cards */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-20 flex items-center justify-center gap-2.5 text-slate-500 text-sm">
            <Loader2 className="h-5 w-5 animate-spin text-[#4D007D]" />
            <span>Loading attendance sheet for {formatDate(date)}...</span>
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<UserCheck className="h-6 w-6" />}
            title="No employees found"
            description="No active employees match your selected attendance filters."
            action={
              hasFilters ? (
                <Button variant="outline" onClick={resetFilters}>
                  Clear Filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#4D007D] text-white text-xs font-semibold uppercase tracking-wider">
                    <th className="py-3.5 px-4">Employee</th>
                    <th className="py-3.5 px-4">Position & Dept</th>
                    <th className="py-3.5 px-4">Role</th>
                    <th className="py-3.5 px-4 w-[34%]">Assigned Task</th>
                    <th className="py-3.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {rows.map((row) => {
                    const draftTask = taskDrafts[row.employeeId] ?? row.task;
                    const taskModified = draftTask !== row.task;
                    const isSaving = savingId === row.employeeId;

                    return (
                      <tr key={row.employeeId} className="hover:bg-violet-50/30 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <Avatar name={row.fullName} />
                            <div>
                              <p className="font-semibold text-slate-900">{row.fullName}</p>
                              <p className="text-[11px] font-mono text-slate-500">
                                {row.employeeCode}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-xs font-semibold text-slate-900">{row.position}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{row.department}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge value={row.role} label={ROLE_LABELS[row.role]} />
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={draftTask}
                              onChange={(e) =>
                                setTaskDrafts((prev) => ({
                                  ...prev,
                                  [row.employeeId]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handleSaveAttendance(row, row.status, draftTask);
                                }
                              }}
                              placeholder="Assign or update daily task..."
                              className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#4D007D] focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                            />
                            <Button
                              size="sm"
                              variant={taskModified ? 'primary' : 'outline'}
                              loading={isSaving}
                              onClick={() => handleSaveAttendance(row, row.status, draftTask)}
                              title="Save task"
                              className="shrink-0 h-9 px-2.5"
                            >
                              {taskModified ? <Save className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                            </Button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={row.status}
                            disabled={isSaving}
                            onChange={(e) =>
                              handleSaveAttendance(
                                row,
                                e.target.value as AttendanceStatus,
                                draftTask
                              )
                            }
                            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 focus:border-[#4D007D] focus:outline-none cursor-pointer"
                            aria-label={`Attendance status for ${row.fullName}`}
                          >
                            {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet Card Layout */}
            <div className="lg:hidden divide-y divide-slate-100">
              {rows.map((row) => {
                const draftTask = taskDrafts[row.employeeId] ?? row.task;
                const taskModified = draftTask !== row.task;
                const isSaving = savingId === row.employeeId;

                return (
                  <div key={row.employeeId} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar name={row.fullName} />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {row.fullName}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {row.position} • {row.department}
                          </p>
                        </div>
                      </div>
                      <Badge value={row.status} />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[11px] font-semibold text-slate-500">
                        Daily Task
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={draftTask}
                          onChange={(e) =>
                            setTaskDrafts((prev) => ({
                              ...prev,
                              [row.employeeId]: e.target.value,
                            }))
                          }
                          placeholder="Assign or update daily task..."
                          className="flex-1 h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800"
                        />
                        <Button
                          size="sm"
                          variant={taskModified ? 'primary' : 'outline'}
                          loading={isSaving}
                          onClick={() => handleSaveAttendance(row, row.status, draftTask)}
                        >
                          Save
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Badge value={row.role} label={ROLE_LABELS[row.role]} />
                      <select
                        value={row.status}
                        disabled={isSaving}
                        onChange={(e) =>
                          handleSaveAttendance(
                            row,
                            e.target.value as AttendanceStatus,
                            draftTask
                          )
                        }
                        className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800"
                      >
                        {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
