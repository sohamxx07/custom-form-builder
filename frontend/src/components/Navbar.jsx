import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  LayoutDashboard,
  Plus,
  LogOut,
  Menu,
  X,
  ArrowRight,
  Sparkles,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useBodyScrollLock(mobileMenuOpen);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setMobileMenuOpen(false);
  };

  // Check if respondent is viewing a live form
  const isPublicForm = location.pathname.startsWith('/public/forms/');

  // Hide global top Navbar on WorkspaceShell routes, Super Admin console & full-screen FormPreview studio
  const usesWorkspaceShell =
    location.pathname.startsWith('/dashboard') ||
    location.pathname === '/forms' ||
    location.pathname.startsWith('/forms/') ||
    location.pathname === '/responses' ||
    location.pathname.startsWith('/admin') ||
    (isAuthenticated && location.pathname === '/pricing');

  if (usesWorkspaceShell) {
    return null;
  }

  const isLinkActive = (path, hash = '') => {
    if (hash) {
      return location.pathname === '/' && location.hash === hash;
    }
    if (path === '/') {
      return location.pathname === '/' && !location.hash;
    }
    return location.pathname === path;
  };

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'CF';

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#E2E8F0] bg-white/95 backdrop-blur-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-8">
            <Link
              to={isAuthenticated ? (user?.role === 'superadmin' ? '/admin' : '/dashboard') : '/'}
              className="flex items-center gap-2.5 transition-opacity hover:opacity-90 group shrink-0"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl overflow-hidden bg-[#FFFFFF] border border-[#E2E8F0] p-1 group-hover:scale-105 transition-transform duration-micro">
                <img
                  src="/logo.png"
                  alt="CloudForms Logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex flex-col">
                <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0F172A] leading-none">
                  CloudForms
                </span>
                <span className="text-[10px] font-semibold text-[#4F46E5] tracking-wide mt-0.5">
                  Form Studio
                </span>
              </div>
            </Link>

            {/* Desktop Navigation for Unauthenticated Visitors */}
            {!isAuthenticated && !isPublicForm && (
              <nav className="hidden md:flex items-center space-x-1" aria-label="Main navigation">
                <Link
                  to="/#features"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/40 ${
                    isLinkActive('/', '#features')
                      ? 'bg-[#F1F5F9] text-[#0F172A] font-semibold'
                      : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#FFFFFF]'
                  }`}
                >
                  Features
                </Link>
                <Link
                  to="/#how-it-works"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/40 ${
                    isLinkActive('/', '#how-it-works')
                      ? 'bg-[#F1F5F9] text-[#0F172A] font-semibold'
                      : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#FFFFFF]'
                  }`}
                >
                  How It Works
                </Link>
                <Link
                  to="/pricing"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/40 ${
                    location.pathname === '/pricing'
                      ? 'bg-[#F1F5F9] text-[#0F172A] font-semibold'
                      : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#FFFFFF]'
                  }`}
                >
                  Pricing
                </Link>
                <Link
                  to="/#faq"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/40 ${
                    isLinkActive('/', '#faq')
                      ? 'bg-[#F1F5F9] text-[#0F172A] font-semibold'
                      : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#FFFFFF]'
                  }`}
                >
                  FAQ
                </Link>
              </nav>
            )}

            {/* Desktop Navigation for Authenticated Users (Role-Separated) */}
            {isAuthenticated && !isPublicForm && (
              <nav className="hidden md:flex items-center space-x-1" aria-label="Workspace quick navigation">
                {user?.role === 'superadmin' ? (
                  <Link
                    to="/admin"
                    className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors duration-micro flex items-center gap-1.5 ${
                      location.pathname.startsWith('/admin')
                        ? 'bg-[#4F46E5]/15 text-[#4F46E5] font-semibold'
                        : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#FFFFFF]'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4 text-[#4F46E5]" />
                    Admin Console
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/dashboard"
                      className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors duration-micro flex items-center gap-1.5 ${
                        location.pathname === '/dashboard'
                          ? 'bg-[#4F46E5]/15 text-[#4F46E5] font-semibold'
                          : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#FFFFFF]'
                      }`}
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Dashboard
                    </Link>
                    <Link
                      to="/forms/new"
                      className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors duration-micro flex items-center gap-1.5 ${
                        location.pathname === '/forms/new'
                          ? 'bg-[#4F46E5]/15 text-[#4F46E5] font-semibold'
                          : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#FFFFFF]'
                      }`}
                    >
                      <Plus className="h-4 w-4" />
                      New Form
                    </Link>
                    <Link
                      to="/pricing"
                      className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors duration-micro flex items-center gap-1.5 ${
                        location.pathname === '/pricing' || location.pathname === '/dashboard/pricing'
                          ? 'bg-[#4F46E5]/15 text-[#4F46E5] font-semibold'
                          : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#FFFFFF]'
                      }`}
                    >
                      <Sparkles className="h-4 w-4 text-[#4F46E5]" />
                      Pricing
                    </Link>
                  </>
                )}
              </nav>
            )}
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            {isAuthenticated ? (
              !isPublicForm && (
                <>
                  {user?.role === 'superadmin' ? (
                    <Link to="/admin" className="hidden sm:inline-flex">
                      <Button size="sm" className="h-9 px-4 text-xs sm:text-sm font-semibold">
                        <ShieldCheck className="h-4 w-4" />
                        <span>Admin Console</span>
                      </Button>
                    </Link>
                  ) : (
                    <Link to="/forms/new" className="hidden sm:inline-flex">
                      <Button size="sm" className="h-9 px-4 text-xs sm:text-sm font-semibold">
                        <Plus className="h-4 w-4" />
                        <span>Create Form</span>
                      </Button>
                    </Link>
                  )}

                  <div className="hidden sm:block h-6 w-px bg-[#E2E8F0] mx-0.5" />

                  <DropdownMenu>
                    <DropdownMenuTrigger>
                      <button
                        type="button"
                        className="flex items-center gap-2 rounded-full py-1 pl-1.5 pr-3 border border-[#E2E8F0] bg-[#FFFFFF] text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] hover:border-[#4F46E5]/40 transition-colors duration-micro focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/30 cursor-pointer"
                      >
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#4F46E5] text-white font-bold text-xs">
                          {userInitials}
                        </div>
                        <span className="hidden md:inline font-semibold text-[#0F172A]">
                          {user?.name}
                        </span>
                        <ChevronDown className="h-3.5 w-3.5 text-[#64748B] hidden md:block" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="right" className="w-56">
                      <div className="px-3 py-2 bg-[#F1F5F9] rounded-lg mb-1.5 border border-[#E2E8F0]">
                        <p className="text-xs font-semibold text-[#0F172A] truncate">{user?.name}</p>
                        <p className="text-[11px] text-[#64748B] truncate">{user?.email}</p>
                      </div>
                      {user?.role === 'superadmin' ? (
                        <DropdownMenuItem onClick={() => navigate('/admin')}>
                          <ShieldCheck className="h-3.5 w-3.5 mr-2 text-[#4F46E5]" />
                          Admin Console
                        </DropdownMenuItem>
                      ) : (
                        <>
                          <DropdownMenuItem
                            onClick={() => navigate('/dashboard')}
                            className={location.pathname === '/dashboard' ? 'bg-[#4F46E5]/15 text-[#4F46E5] font-semibold' : ''}
                          >
                            <LayoutDashboard className="h-3.5 w-3.5 mr-2 text-[#4F46E5]" />
                            Dashboard
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate('/forms/new')}>
                            <Plus className="h-3.5 w-3.5 mr-2 text-[#0284C7]" />
                            New Form
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate('/pricing')}>
                            <Sparkles className="h-3.5 w-3.5 mr-2 text-[#4F46E5]" />
                            Pricing
                          </DropdownMenuItem>
                        </>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={handleLogout}
                        className="text-[#EF4444] hover:bg-[#EF4444]/10 hover:text-[#EF4444] font-semibold"
                      >
                        <LogOut className="h-3.5 w-3.5 mr-2" />
                        Logout
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              )
            ) : (
              !isPublicForm && (
                <div className="hidden sm:flex items-center gap-2.5">
                  <Link to="/login">
                    <Button
                      variant={location.pathname === '/login' ? 'secondary' : 'outline'}
                      size="sm"
                      className="h-9 px-4 text-sm font-semibold"
                    >
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button size="sm" className="h-9 px-4 text-sm font-semibold">
                      <span>Get Started Free</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              )
            )}

            {/* Mobile Hamburger Toggle */}
            {!isPublicForm && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 rounded-lg text-[#0F172A] hover:bg-[#F1F5F9] focus:outline-none cursor-pointer"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer / Menu */}
      {mobileMenuOpen && !isPublicForm && (
        <div className="md:hidden border-t border-[#E2E8F0] bg-[#F1F5F9] px-4 pt-3 pb-6 space-y-1.5">
          {!isAuthenticated ? (
            <>
              <Link
                to="/#features"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                Features
              </Link>
              <Link
                to="/#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                How It Works
              </Link>
              <Link
                to="/pricing"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                  location.pathname === '/pricing'
                    ? 'bg-[#F1F5F9] text-[#4F46E5] font-semibold'
                    : 'text-[#0F172A] hover:bg-[#F1F5F9]'
                }`}
              >
                Pricing
              </Link>
              <Link
                to="/#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                FAQ
              </Link>
              <div className="pt-3 border-t border-[#E2E8F0] flex flex-col gap-2">
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full">Get Started Free</Button>
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="px-3.5 py-2.5 mb-2 bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg">
                <p className="text-xs font-bold text-[#0F172A]">{user?.name}</p>
                <p className="text-[11px] text-[#64748B] truncate">{user?.email}</p>
              </div>
              {user?.role === 'superadmin' ? (
                <>
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#4F46E5]" />
                    Admin Console
                  </Link>
                  <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
                    <button
                      onClick={handleLogout}
                      className="flex items-center justify-center gap-2 w-full px-3.5 py-2.5 rounded-lg text-sm font-semibold text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                      location.pathname === '/dashboard'
                        ? 'bg-[#4F46E5]/15 text-[#4F46E5] font-semibold'
                        : 'text-[#0F172A] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    <LayoutDashboard className="h-4 w-4 text-[#4F46E5]" />
                    Dashboard
                  </Link>
                  <Link
                    to="/forms/new"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    <Plus className="h-4 w-4 text-[#0284C7]" />
                    New Form
                  </Link>
                  <Link
                    to="/pricing"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    <Sparkles className="h-4 w-4 text-[#4F46E5]" />
                    Pricing
                  </Link>
                  <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
                    <Link to="/forms/new" onClick={() => setMobileMenuOpen(false)}>
                      <Button className="w-full">
                        <Plus className="h-4 w-4 mr-1.5" />
                        Create Form
                      </Button>
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="flex items-center justify-center gap-2 w-full px-3.5 py-2.5 rounded-lg text-sm font-semibold text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
