import React from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Frontend guard layer for Super Admin routes (`/admin/*`).
 * Waits for authoritative `/api/auth/me` verification before rendering to prevent role-tampering flashes.
 * Redirects `user` creators to `/dashboard` and unauthenticated/unknown roles to `/login`.
 * Backend APIs independently verify JWT and DB user role (`requireSuperAdmin` -> HTTP 403).
 */
const AdminRoute = ({ children }) => {
  const { isAuthenticated, authSyncing, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (authSyncing) {
    return (
      <div className="min-h-screen bg-[#F1F5F9] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#4F46E5]" />
          <p className="text-sm font-semibold text-[#0F172A]">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (user?.role === 'user') {
    return <Navigate to="/dashboard" replace />;
  }

  if (user?.role !== 'superadmin') {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default AdminRoute;
