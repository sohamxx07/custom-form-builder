import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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
    location.pathname.startsWith('/admin') ||
    (isAuthenticated && location.pathname === '/pricing');

  if (usesWorkspaceShell) {
    return null;
  }

  // Helper to test if a nav link is currently active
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
    <header className="sticky top-0 z-50 w-full border-b border-[#E3DCFF] bg-white/95 backdrop-blur-md shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-8">
            <Link
              to={isAuthenticated ? '/dashboard' : '/'}
              className="flex items-center gap-2.5 transition-all hover:opacity-90 group shrink-0"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl overflow-hidden bg-gradient-to-br from-[#F1EEFF] to-white shadow-sm border border-[#DDD6FE] group-hover:scale-105 transition-transform p-1">
                <img
                  src="/logo.png"
                  alt="CloudForms Logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-extrabold tracking-tight text-[#19164B] leading-none">
                  CloudForms
                </span>
                <span className="text-[10px] font-semibold text-[#5428D8] tracking-wide mt-0.5">
                  Form Studio
                </span>
              </div>
            </Link>

            {/* Desktop Navigation for Unauthenticated Visitors */}
            {!isAuthenticated && !isPublicForm && (
              <nav className="hidden md:flex items-center space-x-1">
                <a
                  href="/#features"
                  className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all ${
                    isLinkActive('/', '#features')
                      ? 'bg-[#F1EEFF] text-[#5428D8] font-semibold'
                      : 'text-[#5E5B85] hover:text-[#19164B] hover:bg-[#FAF9FF]'
                  }`}
                >
                  Features
                </a>
                <a
                  href="/#how-it-works"
                  className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all ${
                    isLinkActive('/', '#how-it-works')
                      ? 'bg-[#F1EEFF] text-[#5428D8] font-semibold'
                      : 'text-[#5E5B85] hover:text-[#19164B] hover:bg-[#FAF9FF]'
                  }`}
                >
                  How It Works
                </a>
                <Link
                  to="/pricing"
                  className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all ${
                    location.pathname === '/pricing'
                      ? 'bg-[#F1EEFF] text-[#5428D8] font-semibold'
                      : 'text-[#5E5B85] hover:text-[#19164B] hover:bg-[#FAF9FF]'
                  }`}
                >
                  Pricing
                </Link>
                <a
                  href="/#faq"
                  className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all ${
                    isLinkActive('/', '#faq')
                      ? 'bg-[#F1EEFF] text-[#5428D8] font-semibold'
                      : 'text-[#5E5B85] hover:text-[#19164B] hover:bg-[#FAF9FF]'
                  }`}
                >
                  FAQ
                </a>
              </nav>
            )}

            {/* Desktop Navigation for Authenticated Creators */}
            {isAuthenticated && !isPublicForm && (
              <nav className="hidden md:flex items-center space-x-1">
                <Link
                  to="/dashboard"
                  className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all flex items-center gap-1.5 ${
                    location.pathname === '/dashboard'
                      ? 'bg-[#F1EEFF] text-[#5428D8] font-semibold'
                      : 'text-[#5E5B85] hover:text-[#19164B] hover:bg-[#FAF9FF]'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
                <Link
                  to="/forms/new"
                  className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all flex items-center gap-1.5 ${
                    location.pathname === '/forms/new'
                      ? 'bg-[#F1EEFF] text-[#5428D8] font-semibold'
                      : 'text-[#5E5B85] hover:text-[#19164B] hover:bg-[#FAF9FF]'
                  }`}
                >
                  <Plus className="h-4 w-4" />
                  New Form
                </Link>
                <Link
                  to="/pricing"
                  className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all flex items-center gap-1.5 ${
                    location.pathname === '/pricing' || location.pathname === '/dashboard/pricing'
                      ? 'bg-[#F1EEFF] text-[#5428D8] font-semibold'
                      : 'text-[#5E5B85] hover:text-[#19164B] hover:bg-[#FAF9FF]'
                  }`}
                >
                  <Sparkles className="h-4 w-4 text-[#5428D8]" />
                  Pricing
                </Link>
              </nav>
            )}
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-3 shrink-0">
            {isAuthenticated ? (
              !isPublicForm && (
                <>
                  <Link to="/forms/new" className="hidden sm:inline-flex">
                    <Button size="default" className="h-10 px-4 text-xs sm:text-sm font-semibold shadow-sm">
                      <Plus className="h-4 w-4" />
                      <span>Create Form</span>
                    </Button>
                  </Link>

                  <div className="hidden sm:block h-6 w-px bg-[#E3DCFF] mx-0.5" />

                  {/* User Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger>
                      <button
                        type="button"
                        className="flex items-center gap-2.5 rounded-full py-1 pl-1.5 pr-3 border border-[#E3DCFF] bg-[#FAF9FF] text-xs font-medium text-[#19164B] hover:bg-[#F1EEFF] hover:border-[#5428D8]/30 transition-all focus:outline-none focus:ring-2 focus:ring-[#5428D8]/30 cursor-pointer"
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#5428D8] to-[#3978E8] text-white font-bold text-xs shadow-sm">
                          {userInitials}
                        </div>
                        <span className="hidden md:inline font-semibold text-[#19164B]">
                          {user?.name}
                        </span>
                        <ChevronDown className="h-3.5 w-3.5 text-[#5E5B85] hidden md:block" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="right" className="w-56">
                      <div className="px-3 py-2 bg-[#F1EEFF]/70 rounded-xl mb-1.5">
                        <p className="text-xs font-bold text-[#19164B] truncate">{user?.name}</p>
                        <p className="text-[11px] text-[#5E5B85] truncate">{user?.email}</p>
                      </div>
                      <DropdownMenuItem
                        onClick={() => navigate('/dashboard')}
                        className={location.pathname === '/dashboard' ? 'bg-[#F1EEFF] text-[#5428D8] font-semibold' : ''}
                      >
                        <LayoutDashboard className="h-3.5 w-3.5 mr-2 text-[#5428D8]" />
                        Dashboard
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/forms/new')}>
                        <Plus className="h-3.5 w-3.5 mr-2 text-[#5428D8]" />
                        New Form
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/pricing')}>
                        <Sparkles className="h-3.5 w-3.5 mr-2 text-[#5428D8]" />
                        Pricing
                      </DropdownMenuItem>
                      {user?.role === 'superadmin' && (
                        <DropdownMenuItem onClick={() => navigate('/admin')}>
                          <ShieldCheck className="h-3.5 w-3.5 mr-2 text-[#5428D8]" />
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
                      size="default"
                      className="h-10 px-4 text-sm font-semibold"
                    >
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button size="default" className="h-10 px-5 text-sm font-semibold shadow-sm">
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
                className="md:hidden p-2 rounded-xl text-[#19164B] hover:bg-[#F1EEFF] focus:outline-none"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer / Menu */}
      {mobileMenuOpen && !isPublicForm && (
        <div className="md:hidden border-t border-[#E3DCFF] bg-white px-4 pt-3 pb-6 space-y-1.5 animate-in slide-in-from-top-2 duration-150">
          {!isAuthenticated ? (
            <>
              <a
                href="/#features"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#19164B] hover:bg-[#F1EEFF]"
              >
                Features
              </a>
              <a
                href="/#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#19164B] hover:bg-[#F1EEFF]"
              >
                How It Works
              </a>
              <Link
                to="/pricing"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                  location.pathname === '/pricing'
                    ? 'bg-[#F1EEFF] text-[#5428D8] font-semibold'
                    : 'text-[#19164B] hover:bg-[#F1EEFF]'
                }`}
              >
                Pricing
              </Link>
              <a
                href="/#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#19164B] hover:bg-[#F1EEFF]"
              >
                FAQ
              </a>
              <div className="pt-3 border-t border-[#F1EEFF] flex flex-col gap-2">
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
              <div className="px-3.5 py-2.5 mb-2 bg-[#F1EEFF] rounded-xl">
                <p className="text-xs font-bold text-[#19164B]">{user?.name}</p>
                <p className="text-[11px] text-[#5E5B85] truncate">{user?.email}</p>
              </div>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                  location.pathname === '/dashboard'
                    ? 'bg-[#F1EEFF] text-[#5428D8] font-semibold'
                    : 'text-[#19164B] hover:bg-[#FAF9FF]'
                }`}
              >
                <LayoutDashboard className="h-4 w-4 text-[#5428D8]" />
                Dashboard
              </Link>
              <Link
                to="/forms/new"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#19164B] hover:bg-[#FAF9FF]"
              >
                <Plus className="h-4 w-4 text-[#5428D8]" />
                New Form
              </Link>
              <Link
                to="/pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#19164B] hover:bg-[#FAF9FF]"
              >
                <Sparkles className="h-4 w-4 text-[#5428D8]" />
                Pricing
              </Link>
              {user?.role === 'superadmin' && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#19164B] hover:bg-[#FAF9FF]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#5428D8]" />
                  Super Admin
                </Link>
              )}
              <div className="pt-3 border-t border-[#F1EEFF] space-y-2">
                <Link to="/forms/new" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full">
                    <Plus className="h-4 w-4 mr-1.5" />
                    Create Form
                  </Button>
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center justify-center gap-2 w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition"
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
