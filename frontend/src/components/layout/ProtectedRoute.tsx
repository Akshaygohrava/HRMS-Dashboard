import React, { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

export const ProtectedRoute: React.FC = () => {
  const { token, expiresAt, clearSession } = useAuthStore();
  const location = useLocation();

  const isExpired = !token || !expiresAt || new Date(expiresAt).getTime() <= Date.now();

  useEffect(() => {
    if (token && isExpired) {
      clearSession('Your 2-hour HR session has expired. Please sign in again.');
    }
  }, [token, isExpired, clearSession]);

  if (isExpired) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};
