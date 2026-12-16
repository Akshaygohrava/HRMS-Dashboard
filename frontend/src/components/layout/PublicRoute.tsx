import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

export const PublicRoute: React.FC = () => {
  const isSessionValid = useAuthStore((s) => s.isSessionValid);

  if (isSessionValid()) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};
