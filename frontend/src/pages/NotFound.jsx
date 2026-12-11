import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Compass, Home, LayoutDashboard } from 'lucide-react';

const NotFound = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-[#E2E8F0] bg-white p-8 sm:p-10 text-center space-y-5 cf-shadow-soft">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#4F46E5]/15 border border-[#4F46E5]/30 text-[#4F46E5] flex items-center justify-center">
          <Compass className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <span className="inline-block font-mono text-xs font-bold uppercase tracking-widest text-[#4F46E5]">
            Error 404
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Page not found
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
            The CloudForms page or link you followed does not exist or may have been moved.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          {isAuthenticated ? (
            <Button asChild className="w-full sm:w-auto h-10 px-5 text-xs font-semibold">
              <Link to="/dashboard">
                <LayoutDashboard className="w-3.5 h-3.5 mr-1.5" />
                Go to Dashboard
              </Link>
            </Button>
          ) : (
            <Button asChild className="w-full sm:w-auto h-10 px-5 text-xs font-semibold">
              <Link to="/">
                <Home className="w-3.5 h-3.5 mr-1.5" />
                Back to Home
              </Link>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => window.history.back()}
            className="w-full sm:w-auto h-10 px-5 text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
            Go Back
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
