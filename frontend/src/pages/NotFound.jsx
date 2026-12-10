import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Compass, Home, LayoutDashboard } from 'lucide-react';

const NotFound = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F7F5F0] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-[#E7E3DA] bg-[#FFFFFF] p-8 sm:p-10 text-center space-y-5 shadow-[0_20px_50px_rgba(41,39,32,0.08)]">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#D97757]/15 border border-[#D97757]/30 text-[#D97757] flex items-center justify-center">
          <Compass className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <span className="inline-block font-mono text-xs font-bold uppercase tracking-widest text-[#D97757]">
            Error 404
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#292720] tracking-tight">
            Page not found
          </h1>
          <p className="text-xs sm:text-sm text-[#68665F] leading-relaxed">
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
