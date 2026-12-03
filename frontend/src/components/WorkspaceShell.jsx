import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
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
  ArrowUpRight,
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
  pageTitle = '',
  dashboardNav = null,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [localSearch, setLocalSearch] = useState('');
  const [fetchedSub, setFetchedSub] = useState(null);

  useBodyScrollLock(sidebarOpen);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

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
      navigate(`/forms?q=${encodeURIComponent(localSearch.trim())}`);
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
  const isResponsesOverview = location.pathname === '/responses';
  const isResponses = location.pathname.includes('/responses') && !isResponsesOverview;
  const isEditInfo = location.pathname.endsWith('/edit');

  const totalFormsCount = dashboardNav?.totalFormsCount;
  const totalResponsesCount = dashboardNav?.totalResponsesCount;
  const activeSection = dashboardNav?.activeSection || 'overview';

  const resolvedTitle =
    pageTitle ||
    (isDashboard
      ? 'Dashboard'
      : isMyFormsPage
      ? 'My Forms'
      : isNewForm
      ? 'Create New Form'
      : isBuilder
      ? 'Form Builder'
      : isResponsesOverview
      ? 'Responses Overview'
      : isResponses
      ? 'Form Responses'
      : isEditInfo
      ? 'Form Settings'
      : isPricing
      ? 'Subscriptions & Pricing'
      : 'Workspace');

  const navItemClass = (active) =>
    `group relative w-full flex items-center ${
      sidebarCollapsed ? 'lg:justify-center lg:px-2.5' : 'justify-between px-3.5'
    } py-2.5 rounded-xl text-[13px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20B8C5] ${
      active
        ? 'bg-gradient-to-r from-[#635BDB] to-[#7C3AED] text-white font-semibold shadow-[0_6px_18px_-4px_rgba(99,91,219,0.55)] border border-white/15'
        : 'text-slate-300/90 font-medium hover:text-white hover:bg-white/[0.07] border border-transparent'
    }`;

  const ActiveBar = () => (
    <span
      aria-hidden="true"
      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#20B8C5] shadow-[0_0_8px_#20B8C5]"
    />
  );

  return (
    <div
      data-shell-variant={variant}
      className="min-h-screen bg-[#F5F6FA] text-[#172033] flex flex-col lg:flex-row"
    >
      {/* Signature CloudForms Midnight Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-gradient-to-b from-[#0E172B] via-[#14213D] to-[#0B1222] border-r border-white/10 text-slate-100 flex flex-col justify-between transition-all duration-200 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 shrink-0 shadow-xl ${
          sidebarCollapsed ? 'w-64 lg:w-[76px]' : 'w-64'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex-1 min-h-0 overflow-y-auto cf-sidebar-scroll p-4 space-y-5">
          {/* Brand Header + Collapse Toggle */}
          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'lg:justify-center justify-between' : 'justify-between'
            } gap-2 pb-3.5 border-b border-white/10`}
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
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#635BDB]/30 to-[#20B8C5]/20 border border-white/15 flex items-center justify-center p-1.5 shrink-0 shadow-inner">
                <img src="/logo.png" alt="CloudForms" className="h-full w-full object-contain" />
              </div>
              <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <span className="text-[15px] font-bold tracking-tight text-white block leading-tight">
                  CloudForms
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#20B8C5] block leading-tight mt-0.5">
                  Creator Studio
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20B8C5]"
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? (
                <ChevronsRight className="h-4 w-4" />
              ) : (
                <ChevronsLeft className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Primary Navigation Groups */}
          <nav aria-label="Workspace navigation" className="space-y-5">
            {/* Group 1: Workspace */}
            <div className="space-y-1">
              <p
                className={`px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400/80 mb-2 ${
                  sidebarCollapsed ? 'lg:hidden' : ''
                }`}
              >
                Workspace
              </p>

              {(() => {
                const active = isDashboard && activeSection === 'overview';
                return (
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
                    className={`${navItemClass(active)} cursor-pointer`}
                  >
                    {active && <ActiveBar />}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <LayoutDashboard
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          active ? 'text-white' : 'text-slate-400 group-hover:text-white'
                        }`}
                      />
                      <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Dashboard</span>
                    </span>
                  </button>
                );
              })()}

              {(() => {
                const active = isMyFormsPage || (isDashboard && activeSection === 'forms');
                return (
                  <Link
                    to="/forms"
                    onClick={() => setSidebarOpen(false)}
                    title="My Forms"
                    className={navItemClass(active)}
                  >
                    {active && <ActiveBar />}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <FolderOpen
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          active ? 'text-white' : 'text-slate-400 group-hover:text-white'
                        }`}
                      />
                      <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>My Forms</span>
                    </span>
                    {typeof totalFormsCount === 'number' && (
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-white/10 text-slate-300'
                        } ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                      >
                        {totalFormsCount}
                      </span>
                    )}
                  </Link>
                );
              })()}

              {(() => {
                const active = isResponsesOverview || (isDashboard && activeSection === 'responses');
                return (
                  <Link
                    to="/responses"
                    onClick={() => setSidebarOpen(false)}
                    title="Responses"
                    className={navItemClass(active)}
                  >
                    {active && <ActiveBar />}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <BarChart3
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          active ? 'text-white' : 'text-slate-400 group-hover:text-white'
                        }`}
                      />
                      <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Responses</span>
                    </span>
                    {typeof totalResponsesCount === 'number' && (
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-[#20B8C5]/15 text-[#20B8C5]'
                        } ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                      >
                        {totalResponsesCount.toLocaleString()}
                      </span>
                    )}
                  </Link>
                );
              })()}

              {(() => {
                const active = isNewForm;
                return (
                  <Link
                    to={canCreateForm ? '/forms/new' : '/pricing'}
                    onClick={() => setSidebarOpen(false)}
                    title={canCreateForm ? 'Create Form' : 'Upgrade to Create'}
                    className={navItemClass(active)}
                  >
                    {active && <ActiveBar />}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Plus
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          active ? 'text-white' : 'text-slate-400 group-hover:text-white'
                        }`}
                      />
                      <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                        {canCreateForm ? 'Create Form' : 'Upgrade to Create'}
                      </span>
                    </span>
                  </Link>
                );
              })()}
            </div>

            {/* Group 2: Active Form Studio Context Links */}
            {activeFormId && (
              <div className="space-y-1 pt-4 border-t border-white/[0.08]">
                {!sidebarCollapsed && (
                  <div className="px-3 mb-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#20B8C5]">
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
                )}

                <Link
                  to={`/forms/${activeFormId}/builder`}
                  onClick={() => setSidebarOpen(false)}
                  title="Form Builder"
                  className={navItemClass(isBuilder)}
                >
                  {isBuilder && <ActiveBar />}
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Sliders
                      className={`h-4 w-4 shrink-0 ${
                        isBuilder ? 'text-white' : 'text-slate-400 group-hover:text-white'
                      }`}
                    />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Form Builder</span>
                  </span>
                </Link>

                <Link
                  to={`/forms/${activeFormId}/preview`}
                  onClick={() => setSidebarOpen(false)}
                  title="Preview & Theme"
                  className={navItemClass(false)}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Palette className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-white" />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                      Preview &amp; Theme
                    </span>
                  </span>
                </Link>

                <Link
                  to={`/forms/${activeFormId}/responses`}
                  onClick={() => setSidebarOpen(false)}
                  title="Responses"
                  className={navItemClass(isResponses)}
                >
                  {isResponses && <ActiveBar />}
                  <span className="flex items-center gap-2.5 min-w-0">
                    <BarChart3
                      className={`h-4 w-4 shrink-0 ${
                        isResponses ? 'text-white' : 'text-slate-400 group-hover:text-white'
                      }`}
                    />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Responses</span>
                  </span>
                </Link>

                <Link
                  to={`/forms/${activeFormId}/edit`}
                  onClick={() => setSidebarOpen(false)}
                  title="Form Settings"
                  className={navItemClass(isEditInfo)}
                >
                  {isEditInfo && <ActiveBar />}
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Edit
                      className={`h-4 w-4 shrink-0 ${
                        isEditInfo ? 'text-white' : 'text-slate-400 group-hover:text-white'
                      }`}
                    />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                      Form Settings
                    </span>
                  </span>
                </Link>
              </div>
            )}

            {/* Group 3: Billing & Administration */}
            <div className="space-y-1 pt-4 border-t border-white/[0.08]">
              <p
                className={`px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400/80 mb-2 ${
                  sidebarCollapsed ? 'lg:hidden' : ''
                }`}
              >
                Account &amp; Plans
              </p>

              <Link
                to="/pricing"
                onClick={() => setSidebarOpen(false)}
                title="Pricing & Subscriptions"
                className={navItemClass(isPricing)}
              >
                {isPricing && <ActiveBar />}
                <span className="flex items-center gap-2.5 min-w-0">
                  <CreditCard
                    className={`h-4 w-4 shrink-0 ${
                      isPricing ? 'text-white' : 'text-slate-400 group-hover:text-white'
                    }`}
                  />
                  <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                    Subscriptions
                  </span>
                </span>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    isPro
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : 'bg-white/10 text-slate-300 border border-white/15'
                  } ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                >
                  {isPro ? 'Pro' : 'Free'}
                </span>
              </Link>

              {dashboardNav?.onOpenPaymentHistory && (() => {
                const active = activeSection === 'payments';
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarOpen(false);
                      dashboardNav.onOpenPaymentHistory();
                    }}
                    title="Payment Invoices"
                    className={`${navItemClass(active)} cursor-pointer`}
                  >
                    {active && <ActiveBar />}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Receipt
                        className={`h-4 w-4 shrink-0 ${
                          active ? 'text-white' : 'text-slate-400 group-hover:text-white'
                        }`}
                      />
                      <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Payments</span>
                    </span>
                  </button>
                );
              })()}

              {user?.role === 'superadmin' && (() => {
                const active = location.pathname.startsWith('/admin');
                return (
                  <Link
                    to="/admin"
                    onClick={() => setSidebarOpen(false)}
                    title="Super Admin"
                    className={navItemClass(active)}
                  >
                    {active && <ActiveBar />}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <ShieldCheck
                        className={`h-4 w-4 shrink-0 ${
                          active ? 'text-white' : 'text-[#20B8C5]'
                        }`}
                      />
                      <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                        Super Admin
                      </span>
                    </span>
                  </Link>
                );
              })()}
            </div>
          </nav>

          {sidebarExtra && !sidebarCollapsed && (
            <div className="pt-4 border-t border-white/[0.08]">{sidebarExtra}</div>
          )}
        </div>

        {/* Bottom Area: Pro Promo + Account Profile + Log Out */}
        <div className="p-3.5 space-y-2.5 border-t border-white/10 bg-black/20">
          {!sidebarCollapsed ? (
            !isPro ? (
              <div className="rounded-xl p-3 bg-gradient-to-br from-white/[0.08] to-[#635BDB]/15 border border-white/15 space-y-2.5 relative overflow-hidden">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-[#635BDB]/30 border border-[#635BDB]/50 text-[#20B8C5] flex items-center justify-center shrink-0">
                    <Crown className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white leading-tight">Upgrade to Pro</p>
                    <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                      Unlimited forms &amp; responses
                    </p>
                  </div>
                </div>
                <Link to="/pricing" onClick={() => setSidebarOpen(false)} className="block">
                  <Button size="sm" className="w-full h-8 text-xs font-semibold">
                    <span>Upgrade to Pro</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            ) : (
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
                className="w-full rounded-xl px-3 py-2 bg-white/[0.06] border border-white/10 flex items-center justify-between hover:border-[#20B8C5]/40 transition-colors cursor-pointer"
              >
                <div className="flex items-center space-x-2">
                  <Crown className="h-4 w-4 text-[#20B8C5] shrink-0" />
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
              className="flex items-center justify-center p-2.5 rounded-xl bg-white/[0.08] border border-white/15 text-[#20B8C5] hover:bg-[#635BDB]/30 transition-colors"
            >
              <Crown className="h-4 w-4" />
            </Link>
          )}

          {/* Account Summary + Logout */}
          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'lg:flex-col lg:gap-2' : 'justify-between gap-2'
            } pt-2 border-t border-white/[0.08]`}
          >
            <div className={`flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? 'lg:justify-center' : ''}`}>
              <div
                title={`${user?.name || 'Creator'} (${user?.email || ''})`}
                className="h-8 w-8 rounded-full bg-gradient-to-br from-[#635BDB] to-[#20B8C5] text-white font-bold text-xs flex items-center justify-center shrink-0 ring-2 ring-white/10"
              >
                {userInitials}
              </div>
              <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <p className="text-xs font-semibold text-white truncate max-w-[125px]">
                  {user?.name || 'Creator'}
                </p>
                <p className="text-[10px] text-slate-400 truncate max-w-[125px]">
                  {user?.email || ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Log out"
              aria-label="Log out"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#14213D]/45 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Right Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-[#E3E7F0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 shrink-0 shadow-2xs">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#172033] hover:bg-[#EEEAFE] transition-colors shrink-0"
              aria-label="Open sidebar menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <h2 className="hidden sm:block text-base sm:text-lg font-bold tracking-tight text-[#14213D] shrink-0 mr-2">
              {resolvedTitle}
            </h2>

            <form onSubmit={handleSearchSubmit} className="relative w-full max-w-md lg:mx-auto">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#68738A] pointer-events-none" />
              <input
                type="text"
                value={onSearchChange ? searchQuery : localSearch}
                onChange={handleSearchInput}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="w-full h-10 pl-10 pr-4 rounded-lg border border-[#E3E7F0] bg-[#F5F6FA] text-xs sm:text-sm text-[#172033] placeholder:text-[#94A0B8] focus:outline-none focus:bg-white focus:border-[#635BDB] focus:ring-2 focus:ring-[#635BDB]/15 transition-all"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {headerActions}

            {!isNewForm && !dashboardNav && canCreateForm && (
              <Link to="/forms/new" className="hidden sm:inline-flex">
                <Button size="sm" className="h-9 px-3.5 text-xs font-semibold">
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create Form</span>
                </Button>
              </Link>
            )}

            <Link to="/pricing" className="hidden md:inline-flex">
              <span
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                  isPro
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-[#EEEAFE] text-[#4B42B8] border-[#DDD5FA] hover:bg-[#E3DCFD]'
                }`}
              >
                <Crown className={`h-3.5 w-3.5 ${isPro ? 'text-emerald-600' : 'text-[#635BDB]'}`} />
                <span>{isPro ? 'Pro Plan' : 'Free Plan'}</span>
              </span>
            </Link>

            {user?.role === 'superadmin' && (
              <Link to="/admin" className="hidden xl:inline-flex">
                <Button variant="secondary" size="sm" className="h-8 text-xs">
                  <ShieldCheck className="h-3.5 w-3.5 mr-1 text-[#635BDB]" />
                  Super Admin
                </Button>
              </Link>
            )}

            {/* User Account Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger>
                <button
                  type="button"
                  aria-label="Open account menu"
                  className="flex items-center gap-2.5 rounded-full p-1 pr-2.5 hover:bg-[#F5F6FA] transition-colors focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20 cursor-pointer"
                >
                  <div className="h-8 w-8 rounded-full bg-[#14213D] text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {userInitials}
                  </div>
                  <div className="hidden md:block text-left leading-tight">
                    <p className="text-xs font-semibold text-[#172033] max-w-[120px] truncate">
                      {user?.name || 'Creator'}
                    </p>
                    <p className="text-[10px] text-[#68738A] capitalize">
                      {user?.role === 'superadmin' ? 'Super Admin' : 'Creator'}
                    </p>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-[#68738A] hidden sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="right" className="w-56 border-[#E3E7F0]">
                <div className="px-3 py-2 bg-[#F5F6FA] rounded-lg mb-1.5 border border-[#E3E7F0]">
                  <p className="text-xs font-bold text-[#172033] truncate">{user?.name}</p>
                  <p className="text-[11px] text-[#68738A] truncate">{user?.email}</p>
                </div>
                <DropdownMenuItem
                  onClick={() => navigate('/dashboard')}
                  className="text-[#172033] hover:bg-[#EEEAFE]/70 hover:text-[#4B42B8]"
                >
                  <LayoutDashboard className="h-3.5 w-3.5 mr-2 text-[#635BDB]" />
                  Dashboard
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => navigate('/forms')}
                  className="text-[#172033] hover:bg-[#EEEAFE]/70 hover:text-[#4B42B8]"
                >
                  <FolderOpen className="h-3.5 w-3.5 mr-2 text-[#635BDB]" />
                  My Forms
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => navigate(canCreateForm ? '/forms/new' : '/pricing')}
                  className="text-[#172033] hover:bg-[#EEEAFE]/70 hover:text-[#4B42B8]"
                >
                  <FileText className="h-3.5 w-3.5 mr-2 text-[#635BDB]" />
                  Create New Form
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => navigate('/pricing')}
                  className="text-[#172033] hover:bg-[#EEEAFE]/70 hover:text-[#4B42B8]"
                >
                  <Sparkles className="h-3.5 w-3.5 mr-2 text-[#635BDB]" />
                  Pricing &amp; Subscriptions
                </DropdownMenuItem>
                {user?.role === 'superadmin' && (
                  <DropdownMenuItem
                    onClick={() => navigate('/admin')}
                    className="text-[#172033] hover:bg-[#EEEAFE]/70 hover:text-[#4B42B8]"
                  >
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
          </div>
        </header>

        {/* Warm Canvas Workspace Body */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
};

export default WorkspaceShell;
