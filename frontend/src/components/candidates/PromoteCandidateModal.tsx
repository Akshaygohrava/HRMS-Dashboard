import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { DEPARTMENTS, EMPLOYEE_ROLE_OPTIONS } from '../../lib/constants';
import { extractApiError, getTodayIso } from '../../lib/utils';
import { candidateApi } from '../../services/candidate.service';
import { toast } from '../../store/toastStore';
import { Candidate, Employee, EmployeeRole } from '../../types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';

interface PromoteCandidateModalProps {
  candidate: Candidate | null;
  onClose: () => void;
  onPromoted: (employee: Employee) => void;
}

const inferDefaultRole = (candidate: Candidate): EmployeeRole => {
  const pos = candidate.position.toLowerCase();
  if (pos.includes('intern')) return 'INTERN';
  if (pos.includes('manager')) return 'MANAGER';
  if (pos.includes('lead')) return 'TEAM_LEAD';
  if (pos.includes('senior') || candidate.experience >= 5) return 'SENIOR';
  if (pos.includes('junior') || candidate.experience < 1.5) return 'JUNIOR';
  return 'FULL_TIME';
};

export const PromoteCandidateModal: React.FC<PromoteCandidateModalProps> = ({
  candidate,
  onClose,
  onPromoted,
}) => {
  const [role, setRole] = useState<EmployeeRole>('FULL_TIME');
  const [department, setDepartment] = useState('Engineering');
  const [position, setPosition] = useState('');
  const [dateOfJoining, setDateOfJoining] = useState(getTodayIso());
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (candidate) {
      setRole(inferDefaultRole(candidate));
      setDepartment(candidate.department || 'Engineering');
      setPosition(candidate.position);
      setDateOfJoining(getTodayIso());
    }
  }, [candidate]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidate) return;

    setSubmitting(true);
    try {
      const res = await candidateApi.selectAndMove(candidate.id, {
        role,
        department,
        position,
        dateOfJoining,
      });

      if (res.data.employee) {
        onPromoted(res.data.employee);
      }
      onClose();
    } catch (err) {
      const { message } = extractApiError(err, 'Could not move candidate to Employees.');
      toast.error('Promotion Failed', message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(candidate)}
      onClose={onClose}
      title="Select Candidate & Move to Employees"
      subtitle="All candidate details and their resume PDF will be transferred intact."
      size="md"
    >
      {candidate && (
        <form onSubmit={handleConfirm} className="space-y-4">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 p-4 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-900 space-y-1">
              <p className="font-bold text-sm">{candidate.fullName}</p>
              <p>
                {candidate.email} • {candidate.phone} • {candidate.experience} yrs exp
              </p>
              <p className="text-emerald-700">
                This runs inside a PostgreSQL transaction — removing the applicant from Candidates
                and creating their Employee profile atomically.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Assign Role"
              name="role"
              value={role}
              onChange={(e) => setRole(e.target.value as EmployeeRole)}
              options={EMPLOYEE_ROLE_OPTIONS}
              required
            />
            <Select
              label="Department"
              name="department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              options={DEPARTMENTS.map((d) => ({ value: d, label: d }))}
              required
            />
            <Input
              label="Position Title"
              name="position"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              required
            />
            <Input
              label="Date of Joining"
              name="dateOfJoining"
              type="date"
              value={dateOfJoining}
              onChange={(e) => setDateOfJoining(e.target.value)}
              required
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={submitting}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Confirm & Move to Employees
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
