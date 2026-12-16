import React from 'react';
import { cn } from '../../lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  accent?: 'violet' | 'emerald' | 'amber' | 'sky' | 'rose';
  onClick?: () => void;
}

const accentStyles = {
  violet: 'bg-violet-50 text-[#4D007D]',
  emerald: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  sky: 'bg-sky-50 text-sky-700',
  rose: 'bg-rose-50 text-rose-700',
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  sublabel,
  icon,
  accent = 'violet',
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs transition-all',
        onClick && 'cursor-pointer hover:border-violet-300 hover:shadow-sm'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tracking-tight">{value}</p>
          {sublabel && <p className="mt-1 text-xs text-slate-500">{sublabel}</p>}
        </div>
        <div className={cn('h-11 w-11 rounded-xl flex items-center justify-center shrink-0', accentStyles[accent])}>
          {icon}
        </div>
      </div>
    </div>
  );
};
