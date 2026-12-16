import React, { useEffect, useState } from 'react';
import { z } from 'zod';
import { LEAVE_STATUS_OPTIONS, LEAVE_TYPE_OPTIONS } from '../../lib/constants';
import { extractApiError, getTodayIso } from '../../lib/utils';
import { leaveApi } from '../../services/leave.service';
import { toast } from '../../store/toastStore';
import { Employee, LeaveStatus, LeaveType } from '../../types';
import { Button } from '../ui/Button';
import { FileUpload } from '../ui/FileUpload';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Textarea';

const leaveFormSchema = z
  .object({
    employeeId: z.string().min(1, 'Please select an employee.'),
    leaveType: z.enum(['CASUAL', 'SICK', 'ANNUAL', 'MATERNITY', 'PATERNITY', 'UNPAID']),
    startDate: z.string().min(1, 'Start date is required.'),
    endDate: z.string().min(1, 'End date is required.'),
    reason: z.string().trim().min(3, 'Please provide a brief reason (min 3 chars).'),
    status: z.enum(['PENDING', 'APPROVED', 'REJECTED']),
  })
  .refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
    message: 'End date must be on or after the start date.',
    path: ['endDate'],
  });

interface CreateLeaveModalProps {
  open: boolean;
  onClose: () => void;
  employees: Employee[];
  onSuccess: () => void;
}

export const CreateLeaveModal: React.FC<CreateLeaveModalProps> = ({
  open,
  onClose,
  employees,
  onSuccess,
}) => {
  const [employeeId, setEmployeeId] = useState('');
  const [leaveType, setLeaveType] = useState<LeaveType>('CASUAL');
  const [startDate, setStartDate] = useState(getTodayIso());
  const [endDate, setEndDate] = useState(getTodayIso());
  const [reason, setReason] = useState('');
  const [status, setStatus] = useState<LeaveStatus>('PENDING');
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setEmployeeId(employees[0]?.id ?? '');
      setLeaveType('CASUAL');
      const today = getTodayIso();
      setStartDate(today);
      setEndDate(today);
      setReason('');
      setStatus('PENDING');
      setDocumentFile(null);
      setErrors({});
    }
  }, [open, employees]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = leaveFormSchema.safeParse({
      employeeId,
      leaveType,
      startDate,
      endDate,
      reason,
      status,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'general');
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('employeeId', parsed.data.employeeId);
      formData.append('leaveType', parsed.data.leaveType);
      formData.append('startDate', parsed.data.startDate);
      formData.append('endDate', parsed.data.endDate);
      formData.append('reason', parsed.data.reason);
      formData.append('status', parsed.data.status);
      if (documentFile) formData.append('document', documentFile);

      await leaveApi.create(formData);
      toast.success(
        'Leave Created',
        parsed.data.status === 'APPROVED'
          ? 'Leave created as Approved and immediately reflected on the Leave Calendar.'
          : 'Leave request created successfully.'
      );
      onSuccess();
      onClose();
    } catch (err) {
      const { message, fieldErrors } = extractApiError(err, 'Failed to create leave request.');
      toast.error('Create Failed', message);
      if (Object.keys(fieldErrors).length > 0) {
        const mapped: Record<string, string> = {};
        for (const [k, v] of Object.entries(fieldErrors)) mapped[k] = v[0];
        setErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Leave Request"
      subtitle="Submit a new leave entry with optional supporting document."
      size="lg"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Employee"
            name="employeeId"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            placeholder="Select an employee..."
            options={employees.map((emp) => ({
              value: emp.id,
              label: `${emp.fullName} (${emp.department})`,
            }))}
            error={errors.employeeId}
            required
          />
          <Select
            label="Leave Type"
            name="leaveType"
            value={leaveType}
            onChange={(e) => setLeaveType(e.target.value as LeaveType)}
            options={LEAVE_TYPE_OPTIONS}
            error={errors.leaveType}
            required
          />
          <Input
            label="Start Date"
            name="startDate"
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              if (e.target.value > endDate) setEndDate(e.target.value);
            }}
            error={errors.startDate}
            required
          />
          <Input
            label="End Date"
            name="endDate"
            type="date"
            min={startDate}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            error={errors.endDate}
            required
          />
        </div>

        <Select
          label="Initial Status"
          name="status"
          value={status}
          onChange={(e) => setStatus(e.target.value as LeaveStatus)}
          options={LEAVE_STATUS_OPTIONS}
          error={errors.status}
        />

        <Textarea
          label="Reason"
          name="reason"
          placeholder="Describe reason for leave..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          error={errors.reason}
          required
          rows={3}
        />

        <FileUpload
          label="Supporting Document (Optional)"
          accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
          hint="Medical certificate or supporting doc (PDF, PNG, JPG, DOC up to 5 MB)"
          file={documentFile}
          onChange={setDocumentFile}
        />

        <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Submit Leave
          </Button>
        </div>
      </form>
    </Modal>
  );
};
