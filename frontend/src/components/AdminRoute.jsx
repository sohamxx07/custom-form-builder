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
      <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#D97757]" />
          <p className="text-sm font-semibold text-[#292720]">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-[#C45C55]/30 bg-[#FFFFFF] shadow-card text-center rounded-xl">
          <CardContent className="p-7 space-y-4">
            <div className="h-14 w-14 rounded-xl bg-[#C45C55]/15 border border-[#C45C55]/30 text-[#C45C55] flex items-center justify-center mx-auto">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#C45C55]">
                HTTP 403 · Access Denied
              </p>
              <h1 className="text-xl font-bold text-[#292720]">
                Super Admin Privileges Required
              </h1>
              <p className="text-xs text-[#68665F] leading-relaxed">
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
