import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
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
  Sparkles,
  Crown,
  ArrowRight,
  Search,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  CreditCard,
  Sliders,
  Palette,
  BarChart3,
  Edit,
  FileText,
  ShieldCheck,
  Receipt,
  FolderOpen,
} from 'lucide-react';

const WorkspaceShell = ({
  children,
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Search forms...',
  sidebarExtra = null,
  activeFormId = null,
  activeFormTitle = '',
  subscriptionData = undefined,
  headerActions = null,
  variant = 'default',
  pageTitle = 'Workspace',
  dashboardNav = null,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [localSearch, setLocalSearch] = useState('');
  const [fetchedSub, setFetchedSub] = useState(null);

  const isDashboardTheme = variant === 'dashboard';

  useEffect(() => {
    if (subscriptionData !== undefined) return;
    let mounted = true;
    api
      .get('/subscriptions/current')
      .then((res) => {
        if (mounted) {
          setFetchedSub(res.data?.data || null);
        }
      })
      .catch(() => {
        // Non-blocking fallback
      });
    return () => {
      mounted = false;
    };
  }, [subscriptionData]);

  const effectiveSub = subscriptionData !== undefined ? subscriptionData : fetchedSub;
  const isPro = effectiveSub?.subscription?.isPro ?? false;
  const canCreateForm = effectiveSub?.usage?.canCreateForm ?? true;

  const handleLogout = () => {
    logout();
    navigate('/login');
    setSidebarOpen(false);
  };

  const handleSearchInput = (e) => {
    const val = e.target.value;
    if (onSearchChange) {
      onSearchChange(val);
    } else {
      setLocalSearch(val);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!onSearchChange && localSearch.trim()) {
      navigate(`/dashboard?q=${encodeURIComponent(localSearch.trim())}`);
    }
  };

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'CF';

  const isDashboard = location.pathname === '/dashboard';
  const isMyFormsPage = location.pathname === '/forms';
  const isNewForm = location.pathname === '/forms/new';
  const isPricing =
    location.pathname === '/pricing' || location.pathname === '/dashboard/pricing';
  const isBuilder = location.pathname.includes('/builder');
  const isResponses = location.pathname.includes('/responses');
  const isEditInfo = location.pathname.endsWith('/edit');

  const navItemClass = (active) => {
    if (isDashboardTheme) {
      return `w-full flex items-center ${
        sidebarCollapsed ? 'lg:justify-center lg:px-2.5' : 'justify-between px-3.5'
      } py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 ${
        active
          ? 'bg-[#2563EB] text-white font-semibold shadow-xs'
          : 'text-slate-300 hover:text-white hover:bg-white/10'
      }`;
    }

    return `w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
      active
        ? 'bg-gradient-to-r from-[#5428D8] to-[#6B3DF0] text-white font-semibold shadow-lg shadow-[#5428D8]/35'
        : 'text-indigo-100/80 hover:text-white hover:bg-white/10'
    }`;
  };

  // Professional Dark Navy Sidebar (#17243A) + Light Grey Workspace (#F4F6F9)
  if (isDashboardTheme) {
    const totalFormsCount = dashboardNav?.totalFormsCount;
    const totalResponsesCount = dashboardNav?.totalResponsesCount;
    const activeSection = dashboardNav?.activeSection || 'overview';

    return (
      <div className="min-h-screen bg-[#F4F6F9] text-[#0F172A] flex flex-col lg:flex-row">
        {/* LEFT DEEP NAVY SIDEBAR (#17243A) */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 bg-[#17243A] text-slate-100 border-r border-[#0F1929] flex flex-col justify-between transition-all duration-200 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 shrink-0 shadow-xl shadow-slate-900/15 ${
            sidebarCollapsed ? 'w-64 lg:w-[76px]' : 'w-64'
          } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          {/* Top & Scrollable Nav Area */}
          <div className="flex-1 min-h-0 overflow-y-auto cf-sidebar-scroll p-4 space-y-6">
            {/* Brand Header + Desktop Collapse Toggle */}
            <div
              className={`flex items-center ${
                sidebarCollapsed ? 'lg:justify-center justify-between' : 'justify-between'
              } gap-2 pb-3 border-b border-white/10`}
            >
              <Link
                to="/dashboard"
                onClick={() => {
                  setSidebarOpen(false);
                  dashboardNav?.onScrollTop?.();
                }}
                className={`flex items-center gap-2.5 group min-w-0 ${
                  sidebarCollapsed ? 'lg:justify-center' : ''
                }`}
              >
                <div className="h-9 w-9 rounded-xl bg-white flex items-center justify-center p-1 shadow-xs shrink-0">
                  <img
                    src="/logo.png"
                    alt="CloudForms"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                  <span className="text-[16px] font-bold tracking-tight text-white block leading-tight">
                    CloudForms
                  </span>
                  <span className="text-[10px] font-medium text-slate-400 block leading-tight">
                    Form Workspace
                  </span>
                </div>
              </Link>

              {/* Desktop Collapse Toggle */}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((prev) => !prev)}
                className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {sidebarCollapsed ? (
                  <ChevronsRight className="h-4 w-4" />
                ) : (
                  <ChevronsLeft className="h-4 w-4" />
                )}
              </button>

              {/* Mobile Drawer Close */}
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Primary Navigation */}
            <nav aria-label="Workspace navigation" className="space-y-1">
              <p
                className={`px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2 ${
                  sidebarCollapsed ? 'lg:hidden' : ''
                }`}
              >
                Navigation
              </p>

              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  if (dashboardNav?.onScrollTop) {
                    dashboardNav.onScrollTop();
                  } else {
                    navigate('/dashboard');
                  }
                }}
                title="Dashboard"
                className={`${navItemClass(isDashboard && activeSection === 'overview')} cursor-pointer`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <LayoutDashboard className="h-4 w-4 shrink-0" />
                  <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Dashboard</span>
                </span>
              </button>

              <Link
                to="/forms"
                onClick={() => setSidebarOpen(false)}
                title="My Forms"
                className={navItemClass(isMyFormsPage || (isDashboard && activeSection === 'forms'))}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <FolderOpen className="h-4 w-4 shrink-0" />
                  <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>My Forms</span>
                </span>
                {typeof totalFormsCount === 'number' && (
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      isMyFormsPage || activeSection === 'forms'
                        ? 'bg-white/20 text-white'
                        : 'bg-white/10 text-slate-200'
                    } ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                  >
                    {totalFormsCount}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  if (dashboardNav?.onJumpToResponses) {
                    dashboardNav.onJumpToResponses();
                  } else {
                    navigate('/dashboard');
                  }
                }}
                title="Responses"
                className={`${navItemClass(activeSection === 'responses')} cursor-pointer`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <BarChart3 className="h-4 w-4 shrink-0" />
                  <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Responses</span>
                </span>
                {typeof totalResponsesCount === 'number' && (
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      activeSection === 'responses'
                        ? 'bg-white/20 text-white'
                        : 'bg-white/10 text-slate-200'
                    } ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                  >
                    {totalResponsesCount.toLocaleString()}
                  </span>
                )}
              </button>

              <Link
                to={canCreateForm ? '/forms/new' : '/pricing'}
                onClick={() => setSidebarOpen(false)}
                title={canCreateForm ? 'Create Form' : 'Upgrade to Create'}
                className={navItemClass(isNewForm)}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Plus className="h-4 w-4 shrink-0" />
                  <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                    {canCreateForm ? 'Create Form' : 'Upgrade to Create'}
                  </span>
                </span>
              </Link>

              <Link
                to="/pricing"
                onClick={() => setSidebarOpen(false)}
                title="Pricing & Subscriptions"
                className={navItemClass(isPricing)}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <CreditCard className="h-4 w-4 shrink-0" />
                  <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                    Subscriptions
                  </span>
                </span>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    isPro
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : 'bg-white/10 text-slate-200'
                  } ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                >
                  {isPro ? 'Pro' : 'Free'}
                </span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  if (dashboardNav?.onOpenPaymentHistory) {
                    dashboardNav.onOpenPaymentHistory();
                  } else {
                    navigate('/pricing');
                  }
                }}
                title="Payment Invoices"
                className={`${navItemClass(activeSection === 'payments')} cursor-pointer`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Receipt className="h-4 w-4 shrink-0" />
                  <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                    Payments
                  </span>
                </span>
              </button>

              {user?.role === 'superadmin' && (
                <Link
                  to="/admin"
                  onClick={() => setSidebarOpen(false)}
                  title="Super Admin"
                  className={navItemClass(location.pathname.startsWith('/admin'))}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-blue-400" />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                      Super Admin
                    </span>
                  </span>
                </Link>
              )}
            </nav>

            {/* Optional Sidebar Filters when expanded */}
            {sidebarExtra && !sidebarCollapsed && (
              <div className="pt-4 border-t border-white/10">{sidebarExtra}</div>
            )}
          </div>

          {/* Bottom Area: Pro Upgrade Card + Log Out */}
          <div className="p-3.5 space-y-2.5 border-t border-white/10 bg-[#131F33]">
            {!sidebarCollapsed ? (
              !isPro ? (
                <div className="rounded-xl p-3.5 bg-[#1E2F4A] border border-white/10 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-blue-500/20 text-blue-300 flex items-center justify-center shrink-0">
                      <Crown className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white leading-tight">Upgrade to Pro</p>
                      <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                        Unlimited forms &amp; features
                      </p>
                    </div>
                  </div>
                  <Link to="/pricing" onClick={() => setSidebarOpen(false)} className="block">
                    <button
                      type="button"
                      className="w-full h-9 px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>View Plans</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    dashboardNav?.onOpenPaymentHistory?.();
                  }}
                  className="w-full rounded-xl px-3 py-2.5 bg-[#1E2F4A] border border-white/10 flex items-center justify-between hover:bg-[#243857] transition-colors cursor-pointer"
                >
                  <div className="flex items-center space-x-2">
                    <Crown className="h-4 w-4 text-blue-300 shrink-0" />
                    <span className="text-xs font-semibold text-white">Pro Workspace</span>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    Active
                  </span>
                </button>
              )
            ) : (
              <Link
                to="/pricing"
                onClick={() => setSidebarOpen(false)}
                title={isPro ? 'Pro Workspace Active' : 'Upgrade to Pro'}
                className="flex items-center justify-center p-2.5 rounded-xl bg-white/10 text-blue-300 hover:bg-white/15 transition-colors"
              >
                <Crown className="h-4 w-4" />
              </Link>
            )}

            <button
              type="button"
              onClick={handleLogout}
              title="Log out"
              className={`w-full flex items-center ${
                sidebarCollapsed ? 'lg:justify-center' : 'justify-between px-3'
              } py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer`}
            >
              <span className="flex items-center gap-2">
                <LogOut className="h-4 w-4 shrink-0" />
                <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Log out</span>
              </span>
            </button>
          </div>
        </aside>

        {/* Mobile Sidebar Backdrop */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          />
        )}

        {/* RIGHT WORKSPACE COLUMN */}
        <div className="flex-1 flex flex-col min-w-0 min-h-screen">
          {/* Clean White Top Bar */}
          <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg text-[#17243A] hover:bg-slate-100 transition-colors shrink-0"
                aria-label="Open sidebar menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <h2 className="hidden sm:block text-lg font-bold tracking-tight text-[#0F172A] shrink-0 mr-2">
                {pageTitle}
              </h2>

              <form onSubmit={handleSearchSubmit} className="relative w-full max-w-md lg:mx-auto">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={onSearchChange ? searchQuery : localSearch}
                  onChange={handleSearchInput}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full h-10 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-blue-600/15 transition-all"
                />
              </form>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              {headerActions}

              <Link to="/pricing" className="hidden md:inline-flex">
                <span
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                    isPro
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:text-[#2563EB] hover:border-blue-300'
                  }`}
                >
                  <Crown
                    className={`h-3.5 w-3.5 ${isPro ? 'text-emerald-600' : 'text-[#2563EB]'}`}
                  />
                  <span>{isPro ? 'Pro Plan' : 'Free Plan'}</span>
                </span>
              </Link>

              {/* User Profile Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger>
                  <button
                    type="button"
                    aria-label="Open account menu"
                    className="flex items-center gap-2.5 rounded-full p-1 pr-2.5 hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 cursor-pointer"
                  >
                    <div className="h-8 w-8 rounded-full bg-[#17243A] text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {userInitials}
                    </div>
                    <div className="hidden md:block text-left leading-tight">
                      <p className="text-xs font-semibold text-[#0F172A] max-w-[120px] truncate">
                        {user?.name || 'Creator'}
                      </p>
                      <p className="text-[10px] text-slate-500 capitalize">
                        {user?.role === 'superadmin' ? 'Super Admin' : 'Creator'}
                      </p>
                    </div>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden sm:block" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="right" className="w-56 border-slate-200">
                  <div className="px-3 py-2 bg-slate-50 rounded-xl mb-1.5 border border-slate-100">
                    <p className="text-xs font-bold text-[#0F172A] truncate">{user?.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                  </div>
                  <DropdownMenuItem
                    onClick={() => navigate('/dashboard')}
                    className="text-slate-700 hover:bg-slate-100 hover:text-[#0F172A]"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5 mr-2 text-[#2563EB]" />
                    Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate('/forms')}
                    className="text-slate-700 hover:bg-slate-100 hover:text-[#0F172A]"
                  >
                    <FolderOpen className="h-3.5 w-3.5 mr-2 text-[#2563EB]" />
                    My Forms
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate(canCreateForm ? '/forms/new' : '/pricing')}
                    className="text-slate-700 hover:bg-slate-100 hover:text-[#0F172A]"
                  >
                    <FileText className="h-3.5 w-3.5 mr-2 text-[#2563EB]" />
                    Create New Form
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate('/pricing')}
                    className="text-slate-700 hover:bg-slate-100 hover:text-[#0F172A]"
                  >
                    <Sparkles className="h-3.5 w-3.5 mr-2 text-[#2563EB]" />
                    Pricing &amp; Subscriptions
                  </DropdownMenuItem>
                  {user?.role === 'superadmin' && (
                    <DropdownMenuItem
                      onClick={() => navigate('/admin')}
                      className="text-slate-700 hover:bg-slate-100 hover:text-[#0F172A]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 mr-2 text-[#2563EB]" />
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
            </div>
          </header>

          {/* Main Light Neutral Page Canvas */}
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F1EEFF] flex flex-col lg:flex-row">
      {/* 1. LEFT DARK NAVY-PURPLE SIDEBAR (#21145C) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#21145C] text-white flex flex-col justify-between transition-transform duration-200 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 shrink-0 overflow-hidden shadow-2xl shadow-[#21145C]/30 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Decorative Subtle Gradient & Wave Accent matching reference */}
        <div
          className="absolute inset-0 pointer-events-none opacity-90"
          style={{
            background:
              'radial-gradient(circle at 15% 10%, rgba(84, 40, 216, 0.35), transparent 45%), radial-gradient(circle at 85% 88%, rgba(57, 120, 232, 0.25), transparent 50%)',
          }}
        />
        <svg
          className="absolute bottom-0 left-0 w-full h-40 pointer-events-none opacity-20"
          viewBox="0 0 256 160"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M0 96C48 64 96 128 152 104C200 84 228 48 256 64V160H0V96Z"
            fill="url(#cfSidebarWave)"
          />
          <defs>
            <linearGradient id="cfSidebarWave" x1="0" y1="0" x2="256" y2="160" gradientUnits="userSpaceOnUse">
              <stop stopColor="#5428D8" />
              <stop offset="1" stopColor="#3978E8" />
            </linearGradient>
          </defs>
        </svg>

        {/* Top & Scrollable Nav Area */}
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto cf-sidebar-scroll p-4 sm:p-5 space-y-6">
          {/* Brand Header */}
          <div className="flex items-center justify-between">
            <Link
              to="/dashboard"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center space-x-3 group"
            >
              <div className="h-10 w-10 rounded-xl bg-white/95 border border-white/20 flex items-center justify-center p-1 shadow-md group-hover:scale-105 transition-transform shrink-0">
                <img src="/logo.png" alt="CloudForms" className="h-full w-full object-contain" />
              </div>
              <div className="min-w-0">
                <span className="text-lg font-extrabold tracking-tight text-white block leading-tight">
                  CloudForms
                </span>
                <span className="text-[10px] text-indigo-200/75 font-medium tracking-wide block truncate">
                  Build • Customize • Share
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-indigo-200 hover:text-white hover:bg-white/10"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Primary Navigation */}
          <div className="space-y-1.5">
            <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-indigo-300/60 mb-2">
              Workspace
            </p>
            <Link
              to="/dashboard"
              onClick={() => setSidebarOpen(false)}
              className={navItemClass(isDashboard)}
            >
              <span className="flex items-center space-x-2.5">
                <LayoutDashboard className="h-4 w-4 shrink-0" />
                <span>Dashboard</span>
              </span>
            </Link>

            <Link
              to={canCreateForm ? '/forms/new' : '/pricing'}
              onClick={() => setSidebarOpen(false)}
              className={navItemClass(isNewForm)}
            >
              <span className="flex items-center space-x-2.5">
                <Plus className="h-4 w-4 shrink-0" />
                <span>{canCreateForm ? 'Create Form' : 'Upgrade to Create'}</span>
              </span>
            </Link>

            <Link
              to="/pricing"
              onClick={() => setSidebarOpen(false)}
              className={navItemClass(isPricing)}
            >
              <span className="flex items-center space-x-2.5">
                <CreditCard className="h-4 w-4 shrink-0" />
                <span>Subscriptions</span>
              </span>
              {!isPro && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15 text-indigo-100">
                  Free
                </span>
              )}
            </Link>

            {user?.role === 'superadmin' && (
              <Link
                to="/admin"
                onClick={() => setSidebarOpen(false)}
                className={navItemClass(location.pathname.startsWith('/admin'))}
              >
                <span className="flex items-center space-x-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Super Admin</span>
                </span>
              </Link>
            )}
          </div>

          {/* Active Form Context Navigation (Builder / Preview / Responses / Edit Info) */}
          {activeFormId && (
            <div className="space-y-1.5 pt-3 border-t border-white/10">
              <div className="px-3 mb-2">
                <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-300/60">
                  Active Form Studio
                </p>
                {activeFormTitle && (
                  <p
                    title={activeFormTitle}
                    className="text-xs font-semibold text-white/95 line-clamp-2 break-words leading-snug mt-0.5"
                  >
                    {activeFormTitle}
                  </p>
                )}
              </div>

              <Link
                to={`/forms/${activeFormId}/builder`}
                onClick={() => setSidebarOpen(false)}
                className={navItemClass(isBuilder)}
              >
                <span className="flex items-center space-x-2.5">
                  <Sliders className="h-4 w-4 shrink-0" />
                  <span>Form Builder</span>
                </span>
              </Link>

              <Link
                to={`/forms/${activeFormId}/preview`}
                onClick={() => setSidebarOpen(false)}
                className={navItemClass(false)}
              >
                <span className="flex items-center space-x-2.5">
                  <Palette className="h-4 w-4 shrink-0" />
                  <span>Preview &amp; Theme</span>
                </span>
              </Link>

              <Link
                to={`/forms/${activeFormId}/responses`}
                onClick={() => setSidebarOpen(false)}
                className={navItemClass(isResponses)}
              >
                <span className="flex items-center space-x-2.5">
                  <BarChart3 className="h-4 w-4 shrink-0" />
                  <span>Responses</span>
                </span>
              </Link>

              <Link
                to={`/forms/${activeFormId}/edit`}
                onClick={() => setSidebarOpen(false)}
                className={navItemClass(isEditInfo)}
              >
                <span className="flex items-center space-x-2.5">
                  <Edit className="h-4 w-4 shrink-0" />
                  <span>Form Settings</span>
                </span>
              </Link>
            </div>
          )}

          {/* Optional Page-Specific Sidebar Controls (e.g., Dashboard Status Filters) */}
          {sidebarExtra && (
            <div className="pt-3 border-t border-white/10">{sidebarExtra}</div>
          )}
        </div>

        {/* Bottom Area: Upgrade Promo Card + User Profile */}
        <div className="relative z-10 p-4 space-y-3 border-t border-white/10 bg-[#1B104E]/75 backdrop-blur-sm">
          {!isPro ? (
            <div className="rounded-2xl p-4 bg-gradient-to-br from-[#35238A]/90 to-[#29196E]/90 border border-white/15 text-center space-y-2.5 shadow-lg">
              <div className="h-8 w-8 rounded-full bg-amber-400/20 text-amber-300 flex items-center justify-center mx-auto border border-amber-300/30">
                <Crown className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Upgrade to Pro</p>
                <p className="text-[11px] text-indigo-200/80 leading-snug mt-0.5">
                  Unlock unlimited forms and more features!
                </p>
              </div>
              <Link to="/pricing" onClick={() => setSidebarOpen(false)} className="block">
                <button
                  type="button"
                  className="w-full h-10 px-4 rounded-xl bg-gradient-to-r from-[#5428D8] to-[#3978E8] hover:brightness-110 text-white text-xs font-bold shadow-md shadow-[#5428D8]/40 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Go Pro</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </Link>
            </div>
          ) : (
            <div className="rounded-2xl px-3.5 py-2.5 bg-gradient-to-r from-[#5428D8]/45 to-[#3978E8]/35 border border-white/15 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
                <span className="text-xs font-bold text-white">Pro Workspace</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#16A36A] text-white">
                Active
              </span>
            </div>
          )}

          {/* User Info Row */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-[#6B3DF0] to-[#3978E8] text-white font-bold text-xs flex items-center justify-center shrink-0 border border-white/25 shadow-sm">
                {userInitials}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{user?.name || 'Creator'}</p>
                <p className="text-[11px] text-indigo-200/70 truncate">{user?.email || ''}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Log out"
              className="p-2 rounded-xl text-indigo-200/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              aria-label="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#21145C]/60 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* 2. RIGHT WORKSPACE COLUMN (TOP BAR + MAIN CONTENT) */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-[#E3DCFF] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 shrink-0 shadow-[0_2px_12px_-4px_rgba(33,20,92,0.06)]">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-[#19164B] hover:bg-[#F1EEFF] transition-colors shrink-0"
              aria-label="Open sidebar menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Search Forms Input */}
            <form onSubmit={handleSearchSubmit} className="relative w-full max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7C78A6] pointer-events-none" />
              <input
                type="text"
                value={onSearchChange ? searchQuery : localSearch}
                onChange={handleSearchInput}
                placeholder={searchPlaceholder}
                className="w-full h-10 pl-10 pr-4 rounded-xl border border-[#E3DCFF] bg-[#FAF9FF] text-xs sm:text-sm text-[#19164B] placeholder:text-[#8E8AB0] focus:outline-none focus:bg-white focus:border-[#5428D8] focus:ring-2 focus:ring-[#5428D8]/15 transition-all"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {headerActions}

            {!isNewForm && canCreateForm && (
              <Link to="/forms/new" className="hidden sm:inline-flex">
                <Button size="sm" className="h-9 px-3.5 text-xs font-semibold">
                  <Plus className="h-3.5 w-3.5 mr-1.5" />
                  New Form
                </Button>
              </Link>
            )}

            {/* User Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-full p-1 pr-2 hover:bg-[#F1EEFF] transition-colors focus:outline-none focus:ring-2 focus:ring-[#5428D8]/30 cursor-pointer"
                >
                  <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#5428D8] to-[#3978E8] text-white font-bold text-xs flex items-center justify-center shadow-sm">
                    {userInitials}
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-[#5E5B85] hidden sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="right" className="w-56">
                <div className="px-3 py-2 bg-[#F1EEFF]/70 rounded-xl mb-1.5">
                  <p className="text-xs font-bold text-[#19164B] truncate">{user?.name}</p>
                  <p className="text-[11px] text-[#5E5B85] truncate">{user?.email}</p>
                </div>
                <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                  <LayoutDashboard className="h-3.5 w-3.5 mr-2 text-[#5428D8]" />
                  Dashboard
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/forms/new')}>
                  <FileText className="h-3.5 w-3.5 mr-2 text-[#5428D8]" />
                  Create New Form
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/pricing')}>
                  <Sparkles className="h-3.5 w-3.5 mr-2 text-[#5428D8]" />
                  Pricing &amp; Subscriptions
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
          </div>
        </header>

        {/* Main Lavender Page Body */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
};

export default WorkspaceShell;
