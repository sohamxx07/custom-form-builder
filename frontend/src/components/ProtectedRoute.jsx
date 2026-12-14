import React from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Frontend guard layer for Creator workspace routes (`/dashboard`, `/forms/*`, `/responses`).
 * Waits for session verification, blocks unauthenticated users, redirects `superadmin` to `/admin`,
 * and rejects unknown roles. Backend middleware (`requireCreator`) enforces actual API security.
 */
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, authSyncing, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (authSyncing) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#4F46E5]" />
          <p className="text-sm font-semibold text-[#0F172A]">Verifying workspace session...</p>
        </div>
      </div>
    );
  }

  if (user?.role === 'superadmin') {
    return <Navigate to="/admin" replace />;
  }

  if (user?.role !== 'user') {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
