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
    <header className="sticky top-0 z-50 w-full border-b border-white/[0.08] bg-[#0A0F1E]/85 backdrop-blur-xl transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-8">
            <Link
              to={isAuthenticated ? '/dashboard' : '/'}
              className="flex items-center gap-2.5 transition-opacity hover:opacity-90 group shrink-0"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl overflow-hidden bg-white/[0.08] border border-white/15 p-1 group-hover:scale-105 transition-transform">
                <img
                  src="/logo.png"
                  alt="CloudForms Logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex flex-col">
                <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white leading-none">
                  CloudForms
                </span>
                <span className="text-[10px] font-semibold text-[#20B8C5] tracking-wide mt-0.5">
                  Form Studio
                </span>
              </div>
            </Link>

            {/* Desktop Navigation for Unauthenticated Visitors */}
            {!isAuthenticated && !isPublicForm && (
              <nav className="hidden md:flex items-center space-x-1" aria-label="Main navigation">
                <Link
                  to="/#features"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20B8C5]/40 ${
                    isLinkActive('/', '#features')
                      ? 'bg-white/[0.09] text-white font-semibold'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  Features
                </Link>
                <Link
                  to="/#how-it-works"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20B8C5]/40 ${
                    isLinkActive('/', '#how-it-works')
                      ? 'bg-white/[0.09] text-white font-semibold'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  How It Works
                </Link>
                <Link
                  to="/pricing"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20B8C5]/40 ${
                    location.pathname === '/pricing'
                      ? 'bg-white/[0.09] text-white font-semibold'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  Pricing
                </Link>
                <Link
                  to="/#faq"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20B8C5]/40 ${
                    isLinkActive('/', '#faq')
                      ? 'bg-white/[0.09] text-white font-semibold'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  FAQ
                </Link>
              </nav>
            )}

            {/* Desktop Navigation for Authenticated Creators */}
            {isAuthenticated && !isPublicForm && (
              <nav className="hidden md:flex items-center space-x-1" aria-label="Workspace quick navigation">
                <Link
                  to="/dashboard"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                    location.pathname === '/dashboard'
                      ? 'bg-[#EEEAFE] text-[#4B42B8] font-semibold'
                      : 'text-[#68738A] hover:text-[#172033] hover:bg-[#F5F6FA]'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
                <Link
                  to="/forms/new"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                    location.pathname === '/forms/new'
                      ? 'bg-[#EEEAFE] text-[#4B42B8] font-semibold'
                      : 'text-[#68738A] hover:text-[#172033] hover:bg-[#F5F6FA]'
                  }`}
                >
                  <Plus className="h-4 w-4" />
                  New Form
                </Link>
                <Link
                  to="/pricing"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                    location.pathname === '/pricing' || location.pathname === '/dashboard/pricing'
                      ? 'bg-[#EEEAFE] text-[#4B42B8] font-semibold'
                      : 'text-[#68738A] hover:text-[#172033] hover:bg-[#F5F6FA]'
                  }`}
                >
                  <Sparkles className="h-4 w-4 text-[#635BDB]" />
                  Pricing
                </Link>
              </nav>
            )}
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            {isAuthenticated ? (
              !isPublicForm && (
                <>
                  <Link to="/forms/new" className="hidden sm:inline-flex">
                    <Button size="sm" className="h-9 px-4 text-xs sm:text-sm font-semibold">
                      <Plus className="h-4 w-4" />
                      <span>Create Form</span>
                    </Button>
                  </Link>

                  <div className="hidden sm:block h-6 w-px bg-[#E3E7F0] mx-0.5" />

                  <DropdownMenu>
                    <DropdownMenuTrigger>
                      <button
                        type="button"
                        className="flex items-center gap-2 rounded-full py-1 pl-1.5 pr-3 border border-[#E3E7F0] bg-[#F5F6FA] text-xs font-medium text-[#172033] hover:bg-[#EEEAFE] hover:border-[#DDD5FA] transition-colors focus:outline-none focus:ring-2 focus:ring-[#635BDB]/30 cursor-pointer"
                      >
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#635BDB] text-white font-bold text-xs">
                          {userInitials}
                        </div>
                        <span className="hidden md:inline font-semibold text-[#172033]">
                          {user?.name}
                        </span>
                        <ChevronDown className="h-3.5 w-3.5 text-[#68738A] hidden md:block" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="right" className="w-56">
                      <div className="px-3 py-2 bg-[#F5F6FA] rounded-lg mb-1.5 border border-[#E3E7F0]">
                        <p className="text-xs font-semibold text-[#172033] truncate">{user?.name}</p>
                        <p className="text-[11px] text-[#68738A] truncate">{user?.email}</p>
                      </div>
                      <DropdownMenuItem
                        onClick={() => navigate('/dashboard')}
                        className={location.pathname === '/dashboard' ? 'bg-[#EEEAFE] text-[#4B42B8] font-semibold' : ''}
                      >
                        <LayoutDashboard className="h-3.5 w-3.5 mr-2 text-[#635BDB]" />
                        Dashboard
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/forms/new')}>
                        <Plus className="h-3.5 w-3.5 mr-2 text-[#635BDB]" />
                        New Form
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/pricing')}>
                        <Sparkles className="h-3.5 w-3.5 mr-2 text-[#635BDB]" />
                        Pricing
                      </DropdownMenuItem>
                      {user?.role === 'superadmin' && (
                        <DropdownMenuItem onClick={() => navigate('/admin')}>
                          <ShieldCheck className="h-3.5 w-3.5 mr-2 text-[#635BDB]" />
                          Super Admin
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={handleLogout}
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 font-semibold"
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
                className="md:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10 focus:outline-none cursor-pointer"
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
        <div className="md:hidden border-t border-white/10 bg-[#0E1526] px-4 pt-3 pb-6 space-y-1.5">
          {!isAuthenticated ? (
            <>
              <Link
                to="/#features"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-white/[0.08]"
              >
                Features
              </Link>
              <Link
                to="/#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-white/[0.08]"
              >
                How It Works
              </Link>
              <Link
                to="/pricing"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                  location.pathname === '/pricing'
                    ? 'bg-white/[0.1] text-white font-semibold'
                    : 'text-slate-200 hover:bg-white/[0.08]'
                }`}
              >
                Pricing
              </Link>
              <Link
                to="/#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-white/[0.08]"
              >
                FAQ
              </Link>
              <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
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
              <div className="px-3.5 py-2.5 mb-2 bg-[#F5F6FA] border border-[#E3E7F0] rounded-lg">
                <p className="text-xs font-bold text-[#172033]">{user?.name}</p>
                <p className="text-[11px] text-[#68738A] truncate">{user?.email}</p>
              </div>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                  location.pathname === '/dashboard'
                    ? 'bg-[#EEEAFE] text-[#4B42B8] font-semibold'
                    : 'text-[#172033] hover:bg-[#F5F6FA]'
                }`}
              >
                <LayoutDashboard className="h-4 w-4 text-[#635BDB]" />
                Dashboard
              </Link>
              <Link
                to="/forms/new"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#172033] hover:bg-[#F5F6FA]"
              >
                <Plus className="h-4 w-4 text-[#635BDB]" />
                New Form
              </Link>
              <Link
                to="/pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#172033] hover:bg-[#F5F6FA]"
              >
                <Sparkles className="h-4 w-4 text-[#635BDB]" />
                Pricing
              </Link>
              {user?.role === 'superadmin' && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#172033] hover:bg-[#F5F6FA]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#635BDB]" />
                  Super Admin
                </Link>
              )}
              <div className="pt-3 border-t border-[#E3E7F0] space-y-2">
                <Link to="/forms/new" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full">
                    <Plus className="h-4 w-4 mr-1.5" />
                    Create Form
                  </Button>
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center justify-center gap-2 w-full px-3.5 py-2.5 rounded-lg text-sm font-semibold text-rose-600 hover:bg-rose-50 transition"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
