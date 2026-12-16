import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  FileDown,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { CandidateModal } from '../components/candidates/CandidateModal';
import { PromoteCandidateModal } from '../components/candidates/PromoteCandidateModal';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Pagination } from '../components/ui/Pagination';
import { SearchInput } from '../components/ui/SearchInput';
import { Select } from '../components/ui/Select';
import { useDebounce } from '../hooks/useDebounce';
import { CANDIDATE_STATUS_OPTIONS } from '../lib/constants';
import { exportRowsToCsv, extractApiError } from '../lib/utils';
import { candidateApi } from '../services/candidate.service';
import { toast } from '../store/toastStore';
import { Candidate, CandidateStatus, Employee, Pagination as PaginationType } from '../types';

export const CandidatesPage: React.FC = () => {
  const navigate = useNavigate();

  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [positions, setPositions] = useState<string[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [positionFilter, setPositionFilter] = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  // Modals & Action states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<Candidate | null>(null);
  const [promoteCandidate, setPromoteCandidate] = useState<Candidate | null>(null);
  const [deletingCandidate, setDeletingCandidate] = useState<Candidate | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  const fetchCandidates = useCallback(async () => {
    setLoading(true);
    try {
      const data = await candidateApi.list({
        search: debouncedSearch || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        position: positionFilter !== 'ALL' ? positionFilter : undefined,
        department: departmentFilter !== 'ALL' ? departmentFilter : undefined,
        page,
        limit: 10,
      });
      setCandidates(data.items);
      setPagination(data.pagination);
      setPositions(data.filterOptions.positions);
      setDepartments(data.filterOptions.departments);
    } catch (err) {
      const { message } = extractApiError(err, 'Failed to fetch candidates.');
      toast.error('Load Error', message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, positionFilter, departmentFilter, page]);

  useEffect(() => {
    fetchCandidates();
  }, [fetchCandidates]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, positionFilter, departmentFilter]);

  const handleStatusChange = async (candidate: Candidate, newStatus: CandidateStatus) => {
    // Selecting a candidate triggers the Promote confirmation modal to move them to Employees
    if (newStatus === 'SELECTED') {
      setPromoteCandidate(candidate);
      return;
    }

    setUpdatingStatusId(candidate.id);
    try {
      await candidateApi.update(candidate.id, { status: newStatus });
      setCandidates((prev) =>
        prev.map((c) => (c.id === candidate.id ? { ...c, status: newStatus } : c))
      );
      toast.success('Status Updated', `${candidate.fullName} marked as ${newStatus.toLowerCase()}.`);
    } catch (err) {
      const { message } = extractApiError(err, 'Failed to update status.');
      toast.error('Update Failed', message);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handlePromoted = (employee: Employee) => {
    toast.success(
      'Moved to Employee List!',
      `${employee.fullName} (${employee.employeeCode}) has been transferred with all details intact.`,
      {
        label: 'View in Employees',
        onClick: () => navigate('/employees'),
      }
    );
    fetchCandidates();
  };

  const handleDownloadResume = async (candidate: Candidate) => {
    try {
      await candidateApi.downloadResume(
        candidate.id,
        candidate.resumeOriginalName || `${candidate.fullName}_Resume.pdf`
      );
    } catch (err) {
      const { message } = extractApiError(err, 'Unable to download resume PDF.');
      toast.error('Download Failed', message);
    }
  };

  const handleDelete = async () => {
    if (!deletingCandidate) return;
    setDeleteLoading(true);
    try {
      await candidateApi.remove(deletingCandidate.id);
      toast.success('Candidate Deleted', `${deletingCandidate.fullName} was removed.`);
      setDeletingCandidate(null);
      fetchCandidates();
    } catch (err) {
      const { message } = extractApiError(err, 'Failed to delete candidate.');
      toast.error('Delete Failed', message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const hasFilters =
    search !== '' || statusFilter !== 'ALL' || positionFilter !== 'ALL' || departmentFilter !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setPositionFilter('ALL');
    setDepartmentFilter('ALL');
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      'vighnotech_candidates.csv',
      ['Name', 'Email', 'Phone', 'Position', 'Department', 'Experience (Yrs)', 'Status'],
      candidates.map((c) => [
        c.fullName,
        c.email,
        c.phone,
        c.position,
        c.department,
        c.experience,
        c.status,
      ])
    );
  };

  return (
    <div className="space-y-5">
      {/* Filter & Action Toolbar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search name, email, phone, position..."
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: 'ALL', label: 'All Statuses' },
                ...CANDIDATE_STATUS_OPTIONS.filter((o) => o.value !== 'SELECTED'),
              ]}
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
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              options={[
                { value: 'ALL', label: 'All Departments' },
                ...departments.map((d) => ({ value: d, label: d })),
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hasFilters && (
              <Button
                variant="ghost"
                size="md"
                onClick={resetFilters}
                leftIcon={<RotateCcw className="h-4 w-4" />}
              >
                Reset
              </Button>
            )}
            <Button
              variant="outline"
              size="md"
              onClick={handleExportCsv}
              disabled={candidates.length === 0}
              leftIcon={<FileDown className="h-4 w-4" />}
            >
              Export
            </Button>
            <Button
              size="md"
              onClick={() => {
                setEditingCandidate(null);
                setModalOpen(true);
              }}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Add Candidate
            </Button>
          </div>
        </div>
      </div>

      {/* Data Container */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-20 flex items-center justify-center gap-2.5 text-slate-500 text-sm">
            <Loader2 className="h-5 w-5 animate-spin text-[#4D007D]" />
            <span>Loading candidates...</span>
          </div>
        ) : candidates.length === 0 ? (
          <EmptyState
            icon={<UserPlus className="h-6 w-6" />}
            title="No candidates found"
            description={
              hasFilters
                ? 'Try adjusting your search query or filters.'
                : 'Start building your talent pipeline by adding your first candidate.'
            }
            action={
              hasFilters ? (
                <Button variant="outline" onClick={resetFilters}>
                  Clear Filters
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    setEditingCandidate(null);
                    setModalOpen(true);
                  }}
                  leftIcon={<Plus className="h-4 w-4" />}
                >
                  Add Candidate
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
                    <th className="py-3.5 px-4">Candidate</th>
                    <th className="py-3.5 px-4">Contact</th>
                    <th className="py-3.5 px-4">Position & Dept</th>
                    <th className="py-3.5 px-4">Exp</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Resume</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {candidates.map((cand) => (
                    <tr key={cand.id} className="hover:bg-violet-50/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={cand.fullName} />
                          <div>
                            <p className="font-semibold text-slate-900">{cand.fullName}</p>
                            {cand.notes && (
                              <p className="text-xs text-slate-500 max-w-[200px] truncate">
                                {cand.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs font-medium text-slate-800">{cand.email}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{cand.phone}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs font-semibold text-slate-900">{cand.position}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{cand.department}</p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold text-slate-700">
                        {cand.experience} yrs
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={cand.status}
                          disabled={updatingStatusId === cand.id}
                          onChange={(e) =>
                            handleStatusChange(cand, e.target.value as CandidateStatus)
                          }
                          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 focus:border-[#4D007D] focus:outline-none cursor-pointer"
                          aria-label={`Change status for ${cand.fullName}`}
                        >
                          {CANDIDATE_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4">
                        {cand.resumePath ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleDownloadResume(cand)}
                            leftIcon={<Download className="h-3.5 w-3.5" />}
                          >
                            PDF
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400">No file</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setPromoteCandidate(cand)}
                            title="Select & Move to Employees"
                            className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                          >
                            <UserCheck className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCandidate(cand);
                              setModalOpen(true);
                            }}
                            title="Edit candidate"
                            className="p-2 rounded-lg text-slate-500 hover:text-[#4D007D] hover:bg-violet-50 transition-colors cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingCandidate(cand)}
                            title="Delete candidate"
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

            {/* Mobile Card Layout */}
            <div className="md:hidden divide-y divide-slate-100">
              {candidates.map((cand) => (
                <div key={cand.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={cand.fullName} />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{cand.fullName}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {cand.position} • {cand.department}
                        </p>
                      </div>
                    </div>
                    <Badge value={cand.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 rounded-xl p-3">
                    <div className="truncate">
                      <span className="text-slate-400 block text-[11px]">Email</span>
                      {cand.email}
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Phone</span>
                      {cand.phone}
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Experience</span>
                      {cand.experience} years
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Resume</span>
                      {cand.resumePath ? (
                        <button
                          type="button"
                          onClick={() => handleDownloadResume(cand)}
                          className="font-semibold text-[#4D007D] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="h-3 w-3" /> Download PDF
                        </button>
                      ) : (
                        'None'
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <select
                      value={cand.status}
                      onChange={(e) =>
                        handleStatusChange(cand, e.target.value as CandidateStatus)
                      }
                      className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800"
                    >
                      {CANDIDATE_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setPromoteCandidate(cand)}
                      >
                        Select
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingCandidate(cand);
                          setModalOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-600"
                        onClick={() => setDeletingCandidate(cand)}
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

      {/* Add/Edit Candidate Modal */}
      <CandidateModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        candidate={editingCandidate}
        onSuccess={(movedEmployee) => {
          if (movedEmployee) {
            handlePromoted(movedEmployee);
          } else {
            fetchCandidates();
          }
        }}
      />

      {/* Promote Candidate -> Employee Modal */}
      <PromoteCandidateModal
        candidate={promoteCandidate}
        onClose={() => setPromoteCandidate(null)}
        onPromoted={handlePromoted}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingCandidate)}
        onClose={() => setDeletingCandidate(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete Candidate"
        description={`Are you sure you want to permanently remove ${deletingCandidate?.fullName} from the candidate pipeline?`}
        confirmLabel="Delete Candidate"
      />
    </div>
  );
};
