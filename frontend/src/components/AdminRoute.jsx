import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ShieldAlert, Loader2, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

/**
 * Frontend guard layer for Super Admin routes.
 * Backend APIs independently verify JWT and DB user role (HTTP 401 / HTTP 403).
 */
const AdminRoute = ({ children }) => {
  const { isAuthenticated, isSuperAdmin, authSyncing } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (authSyncing && !isSuperAdmin) {
    return (
      <div className="min-h-screen bg-[#F1EEFF] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#5428D8]" />
          <p className="text-sm font-semibold text-[#19164B]">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen bg-[#F1EEFF] flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-rose-200 bg-white shadow-brand text-center rounded-2xl">
          <CardContent className="p-7 space-y-4">
            <div className="h-14 w-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
                HTTP 403 · Access Denied
              </p>
              <h1 className="text-xl font-extrabold text-[#19164B]">
                Super Admin Privileges Required
              </h1>
              <p className="text-xs text-[#5E5B85] leading-relaxed">
                This administration area is restricted to authorized CloudForms Super Administrators. Ordinary user accounts cannot access platform analytics or billing controls.
              </p>
            </div>
            <Button asChild className="w-full">
              <Link to="/dashboard">
                <ArrowLeft className="h-4 w-4 mr-1.5" />
                Return to Workspace Dashboard
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return children;
};

export default AdminRoute;
