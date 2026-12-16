import React from 'react';
import { STATUS_LABELS } from '../../lib/constants';
import { cn } from '../../lib/utils';

const STATUS_STYLE_MAP: Record<string, string> = {
  // Candidate statuses
  NEW: 'bg-sky-50 text-sky-700 ring-sky-200',
  SCHEDULED: 'bg-amber-50 text-amber-700 ring-amber-200',
  ONGOING: 'bg-violet-50 text-violet-700 ring-violet-200',
  SELECTED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 ring-rose-200',

  // Employee statuses
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  ON_LEAVE: 'bg-amber-50 text-amber-700 ring-amber-200',
  INACTIVE: 'bg-slate-100 text-slate-600 ring-slate-200',

  // Attendance statuses
  PRESENT: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  WORK_FROM_HOME: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  HALF_DAY: 'bg-amber-50 text-amber-700 ring-amber-200',
  MEDICAL_LEAVE: 'bg-orange-50 text-orange-700 ring-orange-200',
  ABSENT: 'bg-rose-50 text-rose-700 ring-rose-200',

  // Leave statuses
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',

  // Roles
  INTERN: 'bg-cyan-50 text-cyan-700 ring-cyan-200',
  JUNIOR: 'bg-blue-50 text-blue-700 ring-blue-200',
  FULL_TIME: 'bg-slate-100 text-slate-700 ring-slate-200',
  SENIOR: 'bg-violet-50 text-violet-700 ring-violet-200',
  TEAM_LEAD: 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200',
  MANAGER: 'bg-purple-100 text-[#4D007D] ring-purple-200',
};

interface BadgeProps {
  value: string;
  label?: string;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ value, label, className }) => {
  const styles =
    STATUS_STYLE_MAP[value] || 'bg-slate-100 text-slate-700 ring-slate-200';
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset whitespace-nowrap',
        styles,
        className
      )}
    >
      {label || STATUS_LABELS[value] || value}
    </span>
  );
};
