import React from 'react';
import { cn, getInitials } from '../../lib/utils';

const PALETTES = [
  'bg-violet-100 text-violet-800',
  'bg-indigo-100 text-indigo-800',
  'bg-emerald-100 text-emerald-800',
  'bg-sky-100 text-sky-800',
  'bg-amber-100 text-amber-800',
  'bg-rose-100 text-rose-800',
  'bg-fuchsia-100 text-fuchsia-800',
];

interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({ name, size = 'md', className }) => {
  const hash = name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const color = PALETTES[hash % PALETTES.length];
  const sizeClass =
    size === 'sm' ? 'h-8 w-8 text-xs' : size === 'lg' ? 'h-11 w-11 text-sm' : 'h-9 w-9 text-xs';

  return (
    <div
      className={cn(
        'rounded-full font-bold flex items-center justify-center shrink-0 select-none',
        color,
        sizeClass,
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
};
