import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F9FC] p-6">
      <div className="max-w-md w-full rounded-3xl bg-white border border-slate-200 p-8 text-center shadow-sm">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-violet-50 text-[#4D007D] flex items-center justify-center mb-4">
          <Compass className="h-7 w-7" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#4D007D]">Error 404</p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm text-slate-500">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="mt-6">
          <Link to="/dashboard">
            <Button leftIcon={<ArrowLeft className="h-4 w-4" />}>Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
