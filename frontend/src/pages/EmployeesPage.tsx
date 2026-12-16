import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  FileDown,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import { EmployeeModal } from '../components/employees/EmployeeModal';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Pagination } from '../components/ui/Pagination';
import { SearchInput } from '../components/ui/SearchInput';
import { Select } from '../components/ui/Select';
import { useDebounce } from '../hooks/useDebounce';
import {
  EMPLOYEE_ROLE_OPTIONS,
  EMPLOYEE_STATUS_OPTIONS,
  ROLE_LABELS,
} from '../lib/constants';
import { exportRowsToCsv, extractApiError, formatDate } from '../lib/utils';
import { employeeApi } from '../services/employee.service';
import { toast } from '../store/toastStore';
import { Employee, EmployeeRole, Pagination as PaginationType } from '../types';

export const EmployeesPage: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [departments, setDepartments] = useState<string[]>([]);
  const [positions, setPositions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [positionFilter, setPositionFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [deletingEmployee, setDeletingEmployee] = useState<Employee | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const data = await employeeApi.list({
        search: debouncedSearch || undefined,
        department: departmentFilter !== 'ALL' ? departmentFilter : undefined,
        role: roleFilter !== 'ALL' ? roleFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        position: positionFilter !== 'ALL' ? positionFilter : undefined,
        page,
        limit: 10,
      });
      setEmployees(data.items);
      setPagination(data.pagination);
      setDepartments(data.filterOptions.departments);
      setPositions(data.filterOptions.positions);
    } catch (err) {
      const { message } = extractApiError(err, 'Failed to fetch employees.');
      toast.error('Load Error', message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, departmentFilter, roleFilter, statusFilter, positionFilter, page]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, departmentFilter, roleFilter, statusFilter, positionFilter]);

  const handleRoleChange = async (employee: Employee, newRole: EmployeeRole) => {
    setUpdatingRoleId(employee.id);
    try {
      await employeeApi.update(employee.id, { role: newRole });
      setEmployees((prev) =>
        prev.map((e) => (e.id === employee.id ? { ...e, role: newRole } : e))
      );
      toast.success(
        'Role Assigned',
        `${employee.fullName}'s role updated to ${ROLE_LABELS[newRole]}.`
      );
    } catch (err) {
      const { message } = extractApiError(err, 'Failed to update employee role.');
      toast.error('Update Failed', message);
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const handleDelete = async () => {
    if (!deletingEmployee) return;
    setDeleteLoading(true);
    try {
      await employeeApi.remove(deletingEmployee.id);
      toast.success('Employee Removed', `${deletingEmployee.fullName} was deleted.`);
      setDeletingEmployee(null);
      fetchEmployees();
    } catch (err) {
      const { message } = extractApiError(err, 'Failed to remove employee.');
      toast.error('Delete Failed', message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleDownloadResume = async (employee: Employee) => {
    try {
      await employeeApi.downloadResume(
        employee.id,
        employee.resumeOriginalName || `${employee.fullName}_Resume.pdf`
      );
    } catch (err) {
      const { message } = extractApiError(err, 'Unable to download resume.');
      toast.error('Download Failed', message);
    }
  };

  const hasFilters =
    search !== '' ||
    departmentFilter !== 'ALL' ||
    roleFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    positionFilter !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setDepartmentFilter('ALL');
    setRoleFilter('ALL');
    setStatusFilter('ALL');
    setPositionFilter('ALL');
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      'vighnotech_employees.csv',
      ['Code', 'Name', 'Email', 'Phone', 'Position', 'Department', 'Role', 'Status', 'Joined'],
      employees.map((e) => [
        e.employeeCode,
        e.fullName,
        e.email,
        e.phone,
        e.position,
        e.department,
        ROLE_LABELS[e.role],
        e.status,
        e.dateOfJoining.slice(0, 10),
      ])
    );
  };

  return (
    <div className="space-y-5">
      {/* Filters & Actions */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 flex-1">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search name, ID, email, dept..."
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
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[{ value: 'ALL', label: 'All Statuses' }, ...EMPLOYEE_STATUS_OPTIONS]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hasFilters && (
              <Button
                variant="ghost"
                onClick={resetFilters}
                leftIcon={<RotateCcw className="h-4 w-4" />}
              >
                Reset
              </Button>
            )}
            <Button
              variant="outline"
              onClick={handleExportCsv}
              disabled={employees.length === 0}
              leftIcon={<FileDown className="h-4 w-4" />}
            >
              Export
            </Button>
            <Button
              onClick={() => {
                setEditingEmployee(null);
                setModalOpen(true);
              }}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Add Employee
            </Button>
          </div>
        </div>
      </div>

      {/* Table / Cards */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-20 flex items-center justify-center gap-2.5 text-slate-500 text-sm">
            <Loader2 className="h-5 w-5 animate-spin text-[#4D007D]" />
            <span>Loading employee directory...</span>
          </div>
        ) : employees.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No employees match your criteria"
            description={
              hasFilters
                ? 'Adjust or clear your active filters to see more employees.'
                : 'Add employees directly or promote selected candidates from the Candidates tab.'
            }
            action={
              hasFilters ? (
                <Button variant="outline" onClick={resetFilters}>
                  Clear Filters
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    setEditingEmployee(null);
                    setModalOpen(true);
                  }}
                  leftIcon={<Plus className="h-4 w-4" />}
                >
                  Add Employee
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
                    <th className="py-3.5 px-4">Contact</th>
                    <th className="py-3.5 px-4">Position & Dept</th>
                    <th className="py-3.5 px-4">Assigned Role</th>
                    <th className="py-3.5 px-4">Joined</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-violet-50/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={emp.fullName} />
                          <div>
                            <p className="font-semibold text-slate-900">{emp.fullName}</p>
                            <p className="text-[11px] font-mono text-slate-500">
                              {emp.employeeCode} • {emp.experience} yrs
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs font-medium text-slate-800">{emp.email}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{emp.phone}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs font-semibold text-slate-900">{emp.position}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{emp.department}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={emp.role}
                          disabled={updatingRoleId === emp.id}
                          onChange={(e) =>
                            handleRoleChange(emp, e.target.value as EmployeeRole)
                          }
                          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 focus:border-[#4D007D] focus:outline-none cursor-pointer"
                          aria-label={`Assign role for ${emp.fullName}`}
                        >
                          {EMPLOYEE_ROLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600">
                        {formatDate(emp.dateOfJoining)}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge value={emp.status} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          {emp.resumePath && (
                            <button
                              type="button"
                              onClick={() => handleDownloadResume(emp)}
                              title="Download archived resume PDF"
                              className="p-2 rounded-lg text-slate-500 hover:text-[#4D007D] hover:bg-violet-50 transition-colors cursor-pointer"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEmployee(emp);
                              setModalOpen(true);
                            }}
                            title="Edit employee"
                            className="p-2 rounded-lg text-slate-500 hover:text-[#4D007D] hover:bg-violet-50 transition-colors cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingEmployee(emp)}
                            title="Delete employee"
                            className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {employees.map((emp) => (
                <div key={emp.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={emp.fullName} />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{emp.fullName}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {emp.employeeCode} • {emp.position}
                        </p>
                      </div>
                    </div>
                    <Badge value={emp.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 rounded-xl p-3">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Department</span>
                      {emp.department}
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Joined</span>
                      {formatDate(emp.dateOfJoining)}
                    </div>
                    <div className="truncate">
                      <span className="text-slate-400 block text-[11px]">Email</span>
                      {emp.email}
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Phone</span>
                      {emp.phone}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={emp.role}
                      onChange={(e) =>
                        handleRoleChange(emp, e.target.value as EmployeeRole)
                      }
                      className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800"
                    >
                      {EMPLOYEE_ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          Role: {opt.label}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingEmployee(emp);
                          setModalOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-600"
                        onClick={() => setDeletingEmployee(emp)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Add/Edit Employee Modal */}
      <EmployeeModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        employee={editingEmployee}
        onSuccess={fetchEmployees}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingEmployee)}
        onClose={() => setDeletingEmployee(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Remove Employee"
        description={`Removing ${deletingEmployee?.fullName} will also remove their attendance logs and leave history. Continue?`}
        confirmLabel="Remove Employee"
      />
    </div>
  );
};
