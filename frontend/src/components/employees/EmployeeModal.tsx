import React, { useEffect, useState } from 'react';
import { z } from 'zod';
import {
  DEPARTMENTS,
  EMPLOYEE_ROLE_OPTIONS,
  EMPLOYEE_STATUS_OPTIONS,
} from '../../lib/constants';
import { extractApiError, getTodayIso } from '../../lib/utils';
import { employeeApi } from '../../services/employee.service';
import { toast } from '../../store/toastStore';
import { Employee, EmployeeRole, EmployeeStatus } from '../../types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';

const employeeFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.'),
  email: z.string().trim().email('Please provide a valid email address.'),
  phone: z.string().trim().min(7, 'Enter a valid phone number.'),
  position: z.string().trim().min(2, 'Position is required.'),
  department: z.string().trim().min(2, 'Department is required.'),
  role: z.enum(['INTERN', 'JUNIOR', 'FULL_TIME', 'SENIOR', 'TEAM_LEAD', 'MANAGER']),
  status: z.enum(['ACTIVE', 'ON_LEAVE', 'INACTIVE']),
  dateOfJoining: z.string().min(1, 'Joining date is required.'),
  experience: z.coerce.number().min(0, 'Cannot be negative.').max(50, 'Max 50 years.'),
});

interface EmployeeModalProps {
  open: boolean;
  onClose: () => void;
  employee: Employee | null;
  onSuccess: () => void;
}

export const EmployeeModal: React.FC<EmployeeModalProps> = ({
  open,
  onClose,
  employee,
  onSuccess,
}) => {
  const isEdit = Boolean(employee);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [position, setPosition] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [role, setRole] = useState<EmployeeRole>('FULL_TIME');
  const [status, setStatus] = useState<EmployeeStatus>('ACTIVE');
  const [dateOfJoining, setDateOfJoining] = useState(getTodayIso());
  const [experience, setExperience] = useState('0');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setFullName(employee?.fullName ?? '');
      setEmail(employee?.email ?? '');
      setPhone(employee?.phone ?? '');
      setPosition(employee?.position ?? '');
      setDepartment(employee?.department ?? 'Engineering');
      setRole(employee?.role ?? 'FULL_TIME');
      setStatus(employee?.status ?? 'ACTIVE');
      setDateOfJoining(employee?.dateOfJoining?.slice(0, 10) ?? getTodayIso());
      setExperience(String(employee?.experience ?? 0));
      setErrors({});
    }
  }, [open, employee]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = employeeFormSchema.safeParse({
      fullName,
      email,
      phone,
      position,
      department,
      role,
      status,
      dateOfJoining,
      experience,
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
      if (isEdit && employee) {
        await employeeApi.update(employee.id, parsed.data);
        toast.success('Employee Updated', `${parsed.data.fullName}'s profile has been updated.`);
      } else {
        await employeeApi.create(parsed.data);
        toast.success('Employee Added', `${parsed.data.fullName} has been added to the directory.`);
      }
      onSuccess();
      onClose();
    } catch (err) {
      const { message, fieldErrors } = extractApiError(err, 'Failed to save employee.');
      toast.error('Save Failed', message);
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
      title={isEdit ? `Edit Employee (${employee?.employeeCode})` : 'Add New Employee'}
      subtitle="Manage employee details, department placement, and assigned role."
      size="lg"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full Name"
            name="fullName"
            placeholder="e.g. Aarav Patel"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            error={errors.fullName}
            required
          />
          <Input
            label="Email Address"
            name="email"
            type="email"
            placeholder="aarav@vighnotech.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            required
          />
          <Input
            label="Phone Number"
            name="phone"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={errors.phone}
            required
          />
          <Input
            label="Position"
            name="position"
            placeholder="e.g. Backend Engineer"
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            error={errors.position}
            required
          />
          <Select
            label="Department"
            name="department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            options={DEPARTMENTS.map((d) => ({ value: d, label: d }))}
            error={errors.department}
            required
          />
          <Select
            label="Assigned Role"
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value as EmployeeRole)}
            options={EMPLOYEE_ROLE_OPTIONS}
            error={errors.role}
            required
          />
          <Input
            label="Date of Joining"
            name="dateOfJoining"
            type="date"
            value={dateOfJoining}
            onChange={(e) => setDateOfJoining(e.target.value)}
            error={errors.dateOfJoining}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Experience (Yrs)"
              name="experience"
              type="number"
              step="0.5"
              min="0"
              max="50"
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              error={errors.experience}
            />
            <Select
              label="Status"
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as EmployeeStatus)}
              options={EMPLOYEE_STATUS_OPTIONS}
              error={errors.status}
            />
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {isEdit ? 'Save Changes' : 'Add Employee'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
