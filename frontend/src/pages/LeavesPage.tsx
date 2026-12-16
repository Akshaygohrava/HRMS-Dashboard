import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Download, Loader2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { CreateLeaveModal } from '../components/leaves/CreateLeaveModal';
import { LeaveCalendarPanel } from '../components/leaves/LeaveCalendarPanel';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Pagination } from '../components/ui/Pagination';
import { SearchInput } from '../components/ui/SearchInput';
import { Select } from '../components/ui/Select';
import { useDebounce } from '../hooks/useDebounce';
import { LEAVE_STATUS_OPTIONS, LEAVE_TYPE_OPTIONS } from '../lib/constants';
import { calculateLeaveDays, extractApiError, formatDateRange } from '../lib/utils';
import { employeeApi } from '../services/employee.service';
import { leaveApi } from '../services/leave.service';
import { toast } from '../store/toastStore';
import { Employee, LeaveRequest, LeaveStatus, Pagination as PaginationType } from '../types';

export const LeavesPage: React.FC = () => {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [counts, setCounts] = useState({ PENDING: 0, APPROVED: 0, REJECTED: 0 });
  const [departments, setDepartments] = useState<string[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [calendarRefreshKey, setCalendarRefreshKey] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [leaveTypeFilter, setLeaveTypeFilter] = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  // Modals & action states
  const [createOpen, setCreateOpen] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingLeave, setDeletingLeave] = useState<LeaveRequest | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const data = await leaveApi.list({
        search: debouncedSearch || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        leaveType: leaveTypeFilter !== 'ALL' ? leaveTypeFilter : undefined,
        department: departmentFilter !== 'ALL' ? departmentFilter : undefined,
        page,
        limit: 10,
      });
      setLeaves(data.items);
      setCounts(data.counts);
      setPagination(data.pagination);
      setDepartments(data.filterOptions.departments);
    } catch (err) {
      const { message } = extractApiError(err, 'Failed to fetch leave requests.');
      toast.error('Load Error', message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, leaveTypeFilter, departmentFilter, page]);

  const fetchEmployeesForModal = useCallback(async () => {
    try {
      const data = await employeeApi.list({ limit: 100 });
      setEmployees(data.items);
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  useEffect(() => {
    fetchEmployeesForModal();
  }, [fetchEmployeesForModal]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, leaveTypeFilter, departmentFilter]);

  const handleStatusChange = async (leave: LeaveRequest, newStatus: LeaveStatus) => {
    setUpdatingId(leave.id);
    try {
      await leaveApi.updateStatus(leave.id, newStatus);
      toast.success(
        'Leave Status Updated',
        newStatus === 'APPROVED'
          ? `${leave.employee.fullName}'s leave is Approved and added to the Leave Calendar.`
          : `${leave.employee.fullName}'s leave marked as ${newStatus.toLowerCase()}.`
      );
      await fetchLeaves();
      // Immediately sync the Approved Leaves Calendar!
      setCalendarRefreshKey((k) => k + 1);
    } catch (err) {
      const { message } = extractApiError(err, 'Failed to update leave status.');
      toast.error('Update Failed', message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDownloadDocument = async (leave: LeaveRequest) => {
    try {
      await leaveApi.downloadDocument(
        leave.id,
        leave.documentOriginalName || `${leave.employee.fullName}_leave_doc.pdf`
      );
    } catch (err) {
      const { message } = extractApiError(err, 'Failed to download supporting document.');
      toast.error('Download Failed', message);
    }
  };

  const handleDelete = async () => {
    if (!deletingLeave) return;
    setDeleteLoading(true);
    try {
      await leaveApi.remove(deletingLeave.id);
      toast.success('Leave Deleted', 'The leave request has been removed.');
      setDeletingLeave(null);
      await fetchLeaves();
      setCalendarRefreshKey((k) => k + 1);
    } catch (err) {
      const { message } = extractApiError(err, 'Failed to delete leave request.');
      toast.error('Delete Failed', message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const hasFilters =
    search !== '' ||
    statusFilter !== 'ALL' ||
    leaveTypeFilter !== 'ALL' ||
    departmentFilter !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setLeaveTypeFilter('ALL');
    setDepartmentFilter('ALL');
  };

  return (
    <div className="space-y-5">
      {/* Top Status Counters + Create Leave Action */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`rounded-full px-3.5 py-1.5 transition-colors cursor-pointer ${
              statusFilter === 'ALL'
                ? 'bg-[#4D007D] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All ({counts.PENDING + counts.APPROVED + counts.REJECTED})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('PENDING')}
            className={`rounded-full px-3.5 py-1.5 transition-colors cursor-pointer ${
              statusFilter === 'PENDING'
                ? 'bg-amber-600 text-white'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            Pending ({counts.PENDING})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('APPROVED')}
            className={`rounded-full px-3.5 py-1.5 transition-colors cursor-pointer ${
              statusFilter === 'APPROVED'
                ? 'bg-emerald-600 text-white'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            Approved ({counts.APPROVED})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('REJECTED')}
            className={`rounded-full px-3.5 py-1.5 transition-colors cursor-pointer ${
              statusFilter === 'REJECTED'
                ? 'bg-rose-600 text-white'
                : 'bg-rose-50 text-rose-800 hover:bg-rose-100'
            }`}
          >
            Rejected ({counts.REJECTED})
          </button>
        </div>

        <Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
          Add Leave
        </Button>
      </div>

      {/* Main Split Layout: Leave Requests (Left) + Approved Leaves Calendar (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Filters + Leave Requests Table */}
        <div className="xl:col-span-8 space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search employee or reason..."
              />
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[{ value: 'ALL', label: 'All Statuses' }, ...LEAVE_STATUS_OPTIONS]}
              />
              <Select
                value={leaveTypeFilter}
                onChange={(e) => setLeaveTypeFilter(e.target.value)}
                options={[{ value: 'ALL', label: 'All Leave Types' }, ...LEAVE_TYPE_OPTIONS]}
              />
              <Select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Departments' },
                  ...departments.map((d) => ({ value: d, label: d })),
                ]}
              />
            </div>
            {hasFilters && (
              <div className="mt-3 flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                >
                  Reset Filters
                </Button>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
            {loading ? (
              <div className="py-20 flex items-center justify-center gap-2.5 text-slate-500 text-sm">
                <Loader2 className="h-5 w-5 animate-spin text-[#4D007D]" />
                <span>Loading leave requests...</span>
              </div>
            ) : leaves.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="h-6 w-6" />}
                title="No leave requests found"
                description={
                  hasFilters
                    ? 'No leave entries match your current filter criteria.'
                    : 'Create a leave request to start tracking employee time off.'
                }
                action={
                  hasFilters ? (
                    <Button variant="outline" onClick={resetFilters}>
                      Clear Filters
                    </Button>
                  ) : (
                    <Button
                      onClick={() => setCreateOpen(true)}
                      leftIcon={<Plus className="h-4 w-4" />}
                    >
                      Add Leave
                    </Button>
                  )
                }
              />
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#4D007D] text-white text-xs font-semibold uppercase tracking-wider">
                        <th className="py-3.5 px-4">Employee</th>
                        <th className="py-3.5 px-4">Date & Type</th>
                        <th className="py-3.5 px-4">Reason</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Docs</th>
                        <th className="py-3.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {leaves.map((leave) => {
                        const days = calculateLeaveDays(leave.startDate, leave.endDate);
                        return (
                          <tr key={leave.id} className="hover:bg-violet-50/30 transition-colors">
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2.5">
                                <Avatar name={leave.employee.fullName} size="sm" />
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-900 truncate">
                                    {leave.employee.fullName}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {leave.employee.position} • {leave.employee.department}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <p className="text-xs font-semibold text-slate-800">
                                {formatDateRange(leave.startDate, leave.endDate)}
                              </p>
                              <div className="mt-1 flex items-center gap-1.5">
                                <Badge value={leave.leaveType} />
                                <span className="text-[11px] text-slate-500">
                                  {days} {days === 1 ? 'day' : 'days'}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 max-w-[200px]">
                              <p className="text-xs text-slate-600 line-clamp-2" title={leave.reason}>
                                {leave.reason}
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              <select
                                value={leave.status}
                                disabled={updatingId === leave.id}
                                onChange={(e) =>
                                  handleStatusChange(leave, e.target.value as LeaveStatus)
                                }
                                className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-800 focus:border-[#4D007D] focus:outline-none cursor-pointer"
                                aria-label={`Leave status for ${leave.employee.fullName}`}
                              >
                                {LEAVE_STATUS_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3.5 px-4">
                              {leave.documentPath ? (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => handleDownloadDocument(leave)}
                                  leftIcon={<Download className="h-3.5 w-3.5" />}
                                >
                                  Doc
                                </Button>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => setDeletingLeave(leave)}
                                title="Delete leave request"
                                className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-slate-100">
                  {leaves.map((leave) => {
                    const days = calculateLeaveDays(leave.startDate, leave.endDate);
                    return (
                      <div key={leave.id} className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar name={leave.employee.fullName} size="sm" />
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {leave.employee.fullName}
                              </p>
                              <p className="text-xs text-slate-500 truncate">
                                {leave.employee.department}
                              </p>
                            </div>
                          </div>
                          <Badge value={leave.status} />
                        </div>

                        <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-800">
                              {formatDateRange(leave.startDate, leave.endDate)}
                            </span>
                            <span className="text-slate-500">
                              {days} {days === 1 ? 'day' : 'days'}
                            </span>
                          </div>
                          <p className="text-slate-600">{leave.reason}</p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <select
                            value={leave.status}
                            disabled={updatingId === leave.id}
                            onChange={(e) =>
                              handleStatusChange(leave, e.target.value as LeaveStatus)
                            }
                            className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800"
                          >
                            {LEAVE_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>

                          <div className="flex items-center gap-1.5">
                            {leave.documentPath && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => handleDownloadDocument(leave)}
                                leftIcon={<Download className="h-3.5 w-3.5" />}
                              >
                                Download Doc
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-rose-600"
                              onClick={() => setDeletingLeave(leave)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Pagination pagination={pagination} onPageChange={setPage} />
              </>
            )}
          </div>
        </div>

        {/* Right: Approved Leaves Calendar Section */}
        <div className="xl:col-span-4 xl:sticky xl:top-24">
          <LeaveCalendarPanel refreshKey={calendarRefreshKey} />
        </div>
      </div>

      {/* Create Leave Modal */}
      <CreateLeaveModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        employees={employees}
        onSuccess={() => {
          fetchLeaves();
          setCalendarRefreshKey((k) => k + 1);
        }}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingLeave)}
        onClose={() => setDeletingLeave(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete Leave Request"
        description={`Are you sure you want to delete ${deletingLeave?.employee.fullName}'s leave request?`}
        confirmLabel="Delete Leave"
      />
    </div>
  );
};
