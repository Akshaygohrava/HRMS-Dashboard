import React, { useEffect, useState } from 'react';
import { z } from 'zod';
import { CANDIDATE_STATUS_OPTIONS, DEPARTMENTS } from '../../lib/constants';
import { extractApiError } from '../../lib/utils';
import { candidateApi } from '../../services/candidate.service';
import { toast } from '../../store/toastStore';
import { Candidate, CandidateStatus, Employee } from '../../types';
import { Button } from '../ui/Button';
import { FileUpload } from '../ui/FileUpload';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Textarea';

const candidateFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required (min 2 chars).'),
  email: z.string().trim().email('Please enter a valid email address.'),
  phone: z.string().trim().min(7, 'Enter a valid phone number.'),
  position: z.string().trim().min(2, 'Position is required.'),
  department: z.string().trim().min(2, 'Department is required.'),
  experience: z.coerce.number().min(0, 'Cannot be negative.').max(50, 'Max 50 years.'),
  status: z.enum(['NEW', 'SCHEDULED', 'ONGOING', 'SELECTED', 'REJECTED']),
  notes: z.string().max(500).optional(),
});

interface CandidateModalProps {
  open: boolean;
  onClose: () => void;
  candidate: Candidate | null;
  onSuccess: (movedEmployee?: Employee | null) => void;
}

export const CandidateModal: React.FC<CandidateModalProps> = ({
  open,
  onClose,
  candidate,
  onSuccess,
}) => {
  const isEdit = Boolean(candidate);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [position, setPosition] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [experience, setExperience] = useState('0');
  const [status, setStatus] = useState<CandidateStatus>('NEW');
  const [notes, setNotes] = useState('');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setFullName(candidate?.fullName ?? '');
      setEmail(candidate?.email ?? '');
      setPhone(candidate?.phone ?? '');
      setPosition(candidate?.position ?? '');
      setDepartment(candidate?.department ?? 'Engineering');
      setExperience(String(candidate?.experience ?? 0));
      setStatus(candidate?.status ?? 'NEW');
      setNotes(candidate?.notes ?? '');
      setResumeFile(null);
      setErrors({});
    }
  }, [open, candidate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = candidateFormSchema.safeParse({
      fullName,
      email,
      phone,
      position,
      department,
      experience,
      status,
      notes,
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

    if (resumeFile && !resumeFile.name.toLowerCase().endsWith('.pdf')) {
      setErrors({ resume: 'Resume must be a valid PDF (.pdf) file.' });
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('fullName', parsed.data.fullName);
      formData.append('email', parsed.data.email);
      formData.append('phone', parsed.data.phone);
      formData.append('position', parsed.data.position);
      formData.append('department', parsed.data.department);
      formData.append('experience', String(parsed.data.experience));
      formData.append('status', parsed.data.status);
      if (parsed.data.notes) formData.append('notes', parsed.data.notes);
      if (resumeFile) formData.append('resume', resumeFile);

      const response = isEdit && candidate
        ? await candidateApi.update(candidate.id, formData)
        : await candidateApi.create(formData);

      if (response.data.movedToEmployee) {
        toast.success(
          'Candidate Promoted to Employee!',
          response.message || `${response.data.employee?.fullName} is now in the Employee directory.`
        );
      } else {
        toast.success(
          isEdit ? 'Candidate Updated' : 'Candidate Added',
          response.message || 'Candidate profile saved successfully.'
        );
      }

      onSuccess(response.data.employee);
      onClose();
    } catch (err) {
      const { message, fieldErrors } = extractApiError(err, 'Failed to save candidate.');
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
      title={isEdit ? 'Edit Candidate Profile' : 'Add New Candidate'}
      subtitle={
        isEdit
          ? 'Update candidate details or upload a newer PDF resume.'
          : 'Enter candidate information and attach their PDF resume.'
      }
      size="lg"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full Name"
            name="fullName"
            placeholder="e.g. Siddharth Rao"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            error={errors.fullName}
            required
          />
          <Input
            label="Email Address"
            name="email"
            type="email"
            placeholder="siddharth@example.com"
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
            placeholder="e.g. Senior React Developer"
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
          <Input
            label="Experience (Years)"
            name="experience"
            type="number"
            step="0.5"
            min="0"
            max="50"
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            error={errors.experience}
            required
          />
        </div>

        <Select
          label="Recruitment Status"
          name="status"
          value={status}
          onChange={(e) => setStatus(e.target.value as CandidateStatus)}
          options={CANDIDATE_STATUS_OPTIONS}
          error={errors.status}
        />

        {status === 'SELECTED' && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800">
            Setting status to <strong>Selected</strong> will automatically move this candidate into
            the <strong>Employees</strong> directory with all their details and resume intact.
          </div>
        )}

        <FileUpload
          label="Resume (PDF)"
          accept="application/pdf,.pdf"
          hint="PDF format only, up to 5 MB"
          file={resumeFile}
          existingFileName={candidate?.resumeOriginalName}
          onChange={setResumeFile}
          error={errors.resume}
        />

        <Textarea
          label="Interview Notes (Optional)"
          name="notes"
          placeholder="Key feedback, notice period, portfolio links..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          error={errors.notes}
          rows={2}
        />

        <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {isEdit ? 'Save Changes' : 'Add Candidate'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
