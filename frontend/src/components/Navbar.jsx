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
    <header className="sticky top-0 z-50 w-full border-b border-[#29374A] bg-[#0B1220]/90 backdrop-blur-xl transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-8">
            <Link
              to={isAuthenticated ? '/dashboard' : '/'}
              className="flex items-center gap-2.5 transition-opacity hover:opacity-90 group shrink-0"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl overflow-hidden bg-[#151F30] border border-[#29374A] p-1 group-hover:scale-105 transition-transform duration-micro">
                <img
                  src="/logo.png"
                  alt="CloudForms Logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex flex-col">
                <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#F4F7FB] leading-none">
                  CloudForms
                </span>
                <span className="text-[10px] font-semibold text-[#45CDBB] tracking-wide mt-0.5">
                  Form Studio
                </span>
              </div>
            </Link>

            {/* Desktop Navigation for Unauthenticated Visitors */}
            {!isAuthenticated && !isPublicForm && (
              <nav className="hidden md:flex items-center space-x-1" aria-label="Main navigation">
                <Link
                  to="/#features"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#45CDBB]/40 ${
                    isLinkActive('/', '#features')
                      ? 'bg-[#1B293B] text-[#F4F7FB] font-semibold'
                      : 'text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#151F30]'
                  }`}
                >
                  Features
                </Link>
                <Link
                  to="/#how-it-works"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#45CDBB]/40 ${
                    isLinkActive('/', '#how-it-works')
                      ? 'bg-[#1B293B] text-[#F4F7FB] font-semibold'
                      : 'text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#151F30]'
                  }`}
                >
                  How It Works
                </Link>
                <Link
                  to="/pricing"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#45CDBB]/40 ${
                    location.pathname === '/pricing'
                      ? 'bg-[#1B293B] text-[#F4F7FB] font-semibold'
                      : 'text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#151F30]'
                  }`}
                >
                  Pricing
                </Link>
                <Link
                  to="/#faq"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#45CDBB]/40 ${
                    isLinkActive('/', '#faq')
                      ? 'bg-[#1B293B] text-[#F4F7FB] font-semibold'
                      : 'text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#151F30]'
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
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors duration-micro flex items-center gap-1.5 ${
                    location.pathname === '/dashboard'
                      ? 'bg-[#45CDBB]/15 text-[#45CDBB] font-semibold'
                      : 'text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#151F30]'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
                <Link
                  to="/forms/new"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors duration-micro flex items-center gap-1.5 ${
                    location.pathname === '/forms/new'
                      ? 'bg-[#45CDBB]/15 text-[#45CDBB] font-semibold'
                      : 'text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#151F30]'
                  }`}
                >
                  <Plus className="h-4 w-4" />
                  New Form
                </Link>
                <Link
                  to="/pricing"
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors duration-micro flex items-center gap-1.5 ${
                    location.pathname === '/pricing' || location.pathname === '/dashboard/pricing'
                      ? 'bg-[#45CDBB]/15 text-[#45CDBB] font-semibold'
                      : 'text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#151F30]'
                  }`}
                >
                  <Sparkles className="h-4 w-4 text-[#45CDBB]" />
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

                  <div className="hidden sm:block h-6 w-px bg-[#29374A] mx-0.5" />

                  <DropdownMenu>
                    <DropdownMenuTrigger>
                      <button
                        type="button"
                        className="flex items-center gap-2 rounded-full py-1 pl-1.5 pr-3 border border-[#29374A] bg-[#151F30] text-xs font-medium text-[#F4F7FB] hover:bg-[#1B293B] hover:border-[#45CDBB]/40 transition-colors duration-micro focus:outline-none focus:ring-2 focus:ring-[#45CDBB]/30 cursor-pointer"
                      >
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#45CDBB] text-[#0B1220] font-bold text-xs">
                          {userInitials}
                        </div>
                        <span className="hidden md:inline font-semibold text-[#F4F7FB]">
                          {user?.name}
                        </span>
                        <ChevronDown className="h-3.5 w-3.5 text-[#9AA9BC] hidden md:block" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="right" className="w-56">
                      <div className="px-3 py-2 bg-[#101A2B] rounded-lg mb-1.5 border border-[#29374A]">
                        <p className="text-xs font-semibold text-[#F4F7FB] truncate">{user?.name}</p>
                        <p className="text-[11px] text-[#9AA9BC] truncate">{user?.email}</p>
                      </div>
                      <DropdownMenuItem
                        onClick={() => navigate('/dashboard')}
                        className={location.pathname === '/dashboard' ? 'bg-[#45CDBB]/15 text-[#45CDBB] font-semibold' : ''}
                      >
                        <LayoutDashboard className="h-3.5 w-3.5 mr-2 text-[#45CDBB]" />
                        Dashboard
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/forms/new')}>
                        <Plus className="h-3.5 w-3.5 mr-2 text-[#6D9EFF]" />
                        New Form
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/pricing')}>
                        <Sparkles className="h-3.5 w-3.5 mr-2 text-[#45CDBB]" />
                        Pricing
                      </DropdownMenuItem>
                      {user?.role === 'superadmin' && (
                        <DropdownMenuItem onClick={() => navigate('/admin')}>
                          <ShieldCheck className="h-3.5 w-3.5 mr-2 text-[#6D9EFF]" />
                          Super Admin
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={handleLogout}
                        className="text-[#EF747B] hover:bg-[#EF747B]/10 hover:text-[#EF747B] font-semibold"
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
                className="md:hidden p-2 rounded-lg text-[#F4F7FB] hover:bg-[#1B293B] focus:outline-none cursor-pointer"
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
        <div className="md:hidden border-t border-[#29374A] bg-[#101A2B] px-4 pt-3 pb-6 space-y-1.5">
          {!isAuthenticated ? (
            <>
              <Link
                to="/#features"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#F4F7FB] hover:bg-[#1B293B]"
              >
                Features
              </Link>
              <Link
                to="/#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#F4F7FB] hover:bg-[#1B293B]"
              >
                How It Works
              </Link>
              <Link
                to="/pricing"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                  location.pathname === '/pricing'
                    ? 'bg-[#1B293B] text-[#45CDBB] font-semibold'
                    : 'text-[#F4F7FB] hover:bg-[#1B293B]'
                }`}
              >
                Pricing
              </Link>
              <Link
                to="/#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#F4F7FB] hover:bg-[#1B293B]"
              >
                FAQ
              </Link>
              <div className="pt-3 border-t border-[#29374A] flex flex-col gap-2">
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
              <div className="px-3.5 py-2.5 mb-2 bg-[#151F30] border border-[#29374A] rounded-lg">
                <p className="text-xs font-bold text-[#F4F7FB]">{user?.name}</p>
                <p className="text-[11px] text-[#9AA9BC] truncate">{user?.email}</p>
              </div>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                  location.pathname === '/dashboard'
                    ? 'bg-[#45CDBB]/15 text-[#45CDBB] font-semibold'
                    : 'text-[#F4F7FB] hover:bg-[#1B293B]'
                }`}
              >
                <LayoutDashboard className="h-4 w-4 text-[#45CDBB]" />
                Dashboard
              </Link>
              <Link
                to="/forms/new"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#F4F7FB] hover:bg-[#1B293B]"
              >
                <Plus className="h-4 w-4 text-[#6D9EFF]" />
                New Form
              </Link>
              <Link
                to="/pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#F4F7FB] hover:bg-[#1B293B]"
              >
                <Sparkles className="h-4 w-4 text-[#45CDBB]" />
                Pricing
              </Link>
              {user?.role === 'superadmin' && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#F4F7FB] hover:bg-[#1B293B]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#6D9EFF]" />
                  Super Admin
                </Link>
              )}
              <div className="pt-3 border-t border-[#29374A] space-y-2">
                <Link to="/forms/new" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full">
                    <Plus className="h-4 w-4 mr-1.5" />
                    Create Form
                  </Button>
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center justify-center gap-2 w-full px-3.5 py-2.5 rounded-lg text-sm font-semibold text-[#EF747B] hover:bg-[#EF747B]/10 transition-colors"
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
