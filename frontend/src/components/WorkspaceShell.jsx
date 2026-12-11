import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import api from '../api/axios';
import { Button } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() =>
    location.pathname.includes('/builder')
  );
  const prevIsBuilderRef = useRef(location.pathname.includes('/builder'));
  const [localSearch, setLocalSearch] = useState('');
  const [fetchedSub, setFetchedSub] = useState(null);

  useBodyScrollLock(sidebarOpen);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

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
  const isPreview = location.pathname.includes('/preview');
  const isResponsesOverview = location.pathname === '/responses';
  const isResponses = location.pathname.includes('/responses') && !isResponsesOverview;
  const isEditInfo = location.pathname.endsWith('/edit');

  // Auto-collapse main sidebar when entering Form Studio, and restore when leaving it
  useEffect(() => {
    if (prevIsBuilderRef.current !== isBuilder) {
      prevIsBuilderRef.current = isBuilder;
      setSidebarCollapsed(isBuilder);
    }
  }, [isBuilder]);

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
      ? 'Form Studio'
      : isPreview
      ? 'Form Preview'
      : isResponsesOverview
      ? 'Responses'
      : isResponses
      ? 'Form Responses'
      : isEditInfo
      ? 'Form Settings'
      : isPricing
      ? 'Pricing & Billing'
      : 'Workspace');

  const navItemClass = (active) =>
    `group relative w-full flex items-center ${
      sidebarCollapsed ? 'lg:justify-center lg:px-2.5' : 'justify-between px-3'
    } py-2 rounded-lg text-[13px] transition-all duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/60 ${
      active
        ? 'bg-[#4F46E5] text-white font-semibold shadow-sm'
        : 'text-slate-300 font-medium hover:text-white hover:bg-white/8'
    }`;

  const ActiveBar = () => (
    <span
      aria-hidden="true"
      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#EEF2FF]"
    />
  );

  const wrapCollapsedTooltip = (label, node) => {
    if (!sidebarCollapsed) return node;
    return (
      <Tooltip content={label} side="right" className="hidden lg:block">
        {node}
      </Tooltip>
    );
  };

  return (
    <div
      data-shell-variant={variant}
      className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col lg:flex-row"
    >
      {/* Creator Workspace Sidebar */}
      <aside
        aria-label="Creator sidebar"
        className={`fixed inset-y-0 left-0 z-50 bg-[#0F172A] border-r border-slate-800/90 text-slate-100 flex flex-col justify-between transition-all duration-panel lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 shrink-0 ${
          sidebarCollapsed ? 'w-[240px] lg:w-[72px]' : 'w-[240px]'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex-1 min-h-0 overflow-y-auto cf-sidebar-scroll px-3 py-3.5 space-y-4">
          {/* Compact Brand Header */}
          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'lg:justify-center justify-between' : 'justify-between'
            } gap-2 pb-3 border-b border-slate-800/80`}
          >
            <Link
              to="/dashboard"
              onClick={() => {
                setSidebarOpen(false);
                dashboardNav?.onScrollTop?.();
              }}
              className={`flex items-center gap-2.5 min-w-0 ${
                sidebarCollapsed ? 'lg:justify-center' : ''
              }`}
            >
              <div className="h-8 w-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center p-1.5 shrink-0">
                <img src="/logo.png" alt="CloudForms" className="h-full w-full object-contain" />
              </div>
              <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <span className="font-display text-[15px] font-bold tracking-tight text-white block leading-none">
                  CloudForms
                </span>
                <span className="text-[10px] font-medium text-indigo-300 block leading-none mt-1">
                  Creator Workspace
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors duration-micro cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/60"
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

          {/* Primary Navigation */}
          <nav aria-label="Workspace navigation" className="space-y-1">
            {!sidebarCollapsed && (
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Workspace
              </p>
            )}
            {(() => {
              const active = isDashboard && activeSection === 'overview';
              return wrapCollapsedTooltip(
                'Dashboard',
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
                  className={`${navItemClass(active)} cursor-pointer`}
                >
                  {active && <ActiveBar />}
                  <span className="flex items-center gap-2.5 min-w-0">
                    <LayoutDashboard
                      className={`h-4 w-4 shrink-0 transition-colors duration-micro ${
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
              return wrapCollapsedTooltip(
                'My Forms',
                <Link
                  to="/forms"
                  onClick={() => setSidebarOpen(false)}
                  className={navItemClass(active)}
                >
                  {active && <ActiveBar />}
                  <span className="flex items-center gap-2.5 min-w-0">
                    <FolderOpen
                      className={`h-4 w-4 shrink-0 transition-colors duration-micro ${
                        active ? 'text-white' : 'text-slate-400 group-hover:text-white'
                      }`}
                    />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>My Forms</span>
                  </span>
                  {typeof totalFormsCount === 'number' && (
                    <span
                      className={`text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded ${
                        active ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-300'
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
              return wrapCollapsedTooltip(
                'Responses',
                <Link
                  to="/responses"
                  onClick={() => setSidebarOpen(false)}
                  className={navItemClass(active)}
                >
                  {active && <ActiveBar />}
                  <span className="flex items-center gap-2.5 min-w-0">
                    <BarChart3
                      className={`h-4 w-4 shrink-0 transition-colors duration-micro ${
                        active ? 'text-white' : 'text-slate-400 group-hover:text-white'
                      }`}
                    />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Responses</span>
                  </span>
                  {typeof totalResponsesCount === 'number' && (
                    <span
                      className={`text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded ${
                        active ? 'bg-white/20 text-white' : 'bg-[#4F46E5]/25 text-indigo-200'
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
              const label = canCreateForm ? 'Create New Form' : 'Upgrade to Create';
              return wrapCollapsedTooltip(
                label,
                <Link
                  to={canCreateForm ? '/forms/new' : '/pricing'}
                  onClick={() => setSidebarOpen(false)}
                  className={`group relative w-full flex items-center ${
                    sidebarCollapsed ? 'lg:justify-center lg:px-2.5' : 'justify-between px-3'
                  } py-2 rounded-lg text-[13px] font-semibold transition-all duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/60 ${
                    active
                      ? 'bg-[#4F46E5] text-white shadow-sm'
                      : canCreateForm
                      ? 'bg-white/10 text-white hover:bg-[#4F46E5] border border-white/10'
                      : 'bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 border border-amber-400/25'
                  }`}
                >
                  {active && <ActiveBar />}
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Plus
                      className={`h-4 w-4 shrink-0 transition-colors duration-micro ${
                        active || canCreateForm ? 'text-indigo-300 group-hover:text-white' : 'text-amber-300'
                      }`}
                    />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{label}</span>
                  </span>
                </Link>
              );
            })()}

            <div className="pt-2.5 mt-2.5 border-t border-slate-800/80 space-y-1">
              {!sidebarCollapsed && (
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Account
                </p>
              )}

              {wrapCollapsedTooltip(
                'Pricing & Billing',
                <Link
                  to="/pricing"
                  onClick={() => setSidebarOpen(false)}
                  className={navItemClass(isPricing)}
                >
                  {isPricing && <ActiveBar />}
                  <span className="flex items-center gap-2.5 min-w-0">
                    <CreditCard
                      className={`h-4 w-4 shrink-0 transition-colors duration-micro ${
                        isPricing ? 'text-white' : 'text-slate-400 group-hover:text-white'
                      }`}
                    />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                      Pricing &amp; Billing
                    </span>
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                      isPro
                        ? 'bg-[#10B981]/20 text-emerald-300'
                        : 'bg-white/10 text-slate-300'
                    } ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                  >
                    {isPro ? 'Pro' : 'Free'}
                  </span>
                </Link>
              )}

              {dashboardNav?.onOpenPaymentHistory &&
                wrapCollapsedTooltip(
                  'Payments',
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarOpen(false);
                      dashboardNav.onOpenPaymentHistory();
                    }}
                    className={`${navItemClass(activeSection === 'payments')} cursor-pointer`}
                  >
                    {activeSection === 'payments' && <ActiveBar />}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Receipt
                        className={`h-4 w-4 shrink-0 transition-colors duration-micro ${
                          activeSection === 'payments'
                            ? 'text-white'
                            : 'text-slate-400 group-hover:text-white'
                        }`}
                      />
                      <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Payments</span>
                    </span>
                  </button>
                )}

              {user?.role === 'superadmin' && (() => {
                const active = location.pathname.startsWith('/admin');
                return wrapCollapsedTooltip(
                  'Super Admin',
                  <Link
                    to="/admin"
                    onClick={() => setSidebarOpen(false)}
                    className={navItemClass(active)}
                  >
                    {active && <ActiveBar />}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <ShieldCheck
                        className={`h-4 w-4 shrink-0 transition-colors duration-micro ${
                          active ? 'text-white' : 'text-emerald-400 group-hover:text-emerald-300'
                        }`}
                      />
                      <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Super Admin</span>
                    </span>
                  </Link>
                );
              })()}
            </div>

            {/* Active Form Studio Context Links */}
            {activeFormId && (
              <div className="space-y-1 pt-3 mt-3 border-t border-slate-800/80">
                {!sidebarCollapsed && activeFormTitle && (
                  <p
                    title={activeFormTitle}
                    className="px-3 pb-1 text-[11px] font-semibold text-indigo-300 truncate"
                  >
                    {activeFormTitle}
                  </p>
                )}

                {wrapCollapsedTooltip(
                  'Form Builder',
                  <Link
                    to={`/forms/${activeFormId}/builder`}
                    onClick={() => setSidebarOpen(false)}
                    className={navItemClass(isBuilder)}
                  >
                    {isBuilder && <ActiveBar />}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Sliders
                        className={`h-4 w-4 shrink-0 ${
                          isBuilder ? 'text-white' : 'text-slate-400 group-hover:text-white'
                        }`}
                      />
                      <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                        Form Builder
                      </span>
                    </span>
                  </Link>
                )}

                {wrapCollapsedTooltip(
                  'Preview & Theme',
                  <Link
                    to={`/forms/${activeFormId}/preview`}
                    onClick={() => setSidebarOpen(false)}
                    className={navItemClass(isPreview)}
                  >
                    {isPreview && <ActiveBar />}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Palette
                        className={`h-4 w-4 shrink-0 ${
                          isPreview ? 'text-white' : 'text-slate-400 group-hover:text-white'
                        }`}
                      />
                      <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                        Preview &amp; Theme
                      </span>
                    </span>
                  </Link>
                )}

                {wrapCollapsedTooltip(
                  'Form Responses',
                  <Link
                    to={`/forms/${activeFormId}/responses`}
                    onClick={() => setSidebarOpen(false)}
                    className={navItemClass(isResponses)}
                  >
                    {isResponses && <ActiveBar />}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <BarChart3
                        className={`h-4 w-4 shrink-0 ${
                          isResponses ? 'text-white' : 'text-slate-400 group-hover:text-white'
                        }`}
                      />
                      <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                        Form Responses
                      </span>
                    </span>
                  </Link>
                )}

                {wrapCollapsedTooltip(
                  'Form Settings',
                  <Link
                    to={`/forms/${activeFormId}/edit`}
                    onClick={() => setSidebarOpen(false)}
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
                )}
              </div>
            )}
          </nav>

          {sidebarExtra && !sidebarCollapsed && (
            <div className="pt-3 border-t border-slate-800/80">{sidebarExtra}</div>
          )}
        </div>

        {/* Minimal Footer: Plan Status + Account */}
        <div className="p-3 space-y-2.5 border-t border-slate-800/80 bg-slate-950/40">
          {!sidebarCollapsed ? (
            !isPro ? (
              <Link
                to="/pricing"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-[#4F46E5]/25 to-indigo-500/10 border border-[#4F46E5]/35 hover:border-[#4F46E5]/60 transition-colors duration-micro group"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Crown className="h-4 w-4 text-indigo-300 shrink-0" />
                  <span className="min-w-0">
                    <span className="text-xs font-semibold text-white block truncate">
                      Upgrade to Pro
                    </span>
                    <span className="text-[10px] text-indigo-200/80 block truncate">
                      Unlimited forms &amp; exports
                    </span>
                  </span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-indigo-300 group-hover:text-white shrink-0 transition-colors duration-micro" />
              </Link>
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
                className="w-full rounded-xl px-3 py-2 bg-white/5 border border-white/10 flex items-center justify-between hover:border-emerald-400/40 transition-colors duration-micro cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Crown className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span className="text-xs font-semibold text-white">Pro Active</span>
                </span>
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              </button>
            )
          ) : (
            wrapCollapsedTooltip(
              isPro ? 'Pro Workspace Active' : 'Upgrade to Pro',
              <Link
                to="/pricing"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center justify-center p-2 rounded-lg bg-white/8 border border-white/12 text-indigo-300 hover:border-[#4F46E5]/60 hover:text-white transition-colors duration-micro"
              >
                <Crown className="h-4 w-4" />
              </Link>
            )
          )}

          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'lg:flex-col lg:gap-2' : 'justify-between gap-2'
            } pt-2 border-t border-slate-800/80`}
          >
            <div className={`flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? 'lg:justify-center' : ''}`}>
              <div
                title={`${user?.name || 'Creator'} (${user?.email || ''})`}
                className="h-8 w-8 rounded-full bg-[#4F46E5]/25 border border-[#4F46E5]/40 text-indigo-200 font-bold text-xs flex items-center justify-center shrink-0"
              >
                {userInitials}
              </div>
              <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <p className="text-xs font-semibold text-white truncate max-w-[120px]">
                  {user?.name || 'Creator'}
                </p>
                <p className="text-[10px] text-slate-400 truncate max-w-[120px]">
                  {user?.email || ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Log out"
              aria-label="Log out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-[#EF4444] hover:bg-[#EF4444]/15 transition-colors duration-micro cursor-pointer shrink-0"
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
          className="fixed inset-0 z-40 bg-[#0F172A]/45 backdrop-blur-xs lg:hidden transition-opacity duration-panel"
        />
      )}

      {/* Right Workspace Column */}
      <div
        className={`flex-1 flex flex-col min-w-0 ${
          variant === 'studio' ? 'min-h-screen lg:h-dvh lg:overflow-hidden' : 'min-h-screen'
        }`}
      >
        {/* Premium White Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-4 shrink-0">
          {/* Left: Mobile Menu + Clean Breadcrumb & Page Title */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden inline-flex items-center justify-center h-9 w-9 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:bg-[#F1F5F9] hover:border-[#CBD5E1] transition-colors duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/30"
              aria-label="Open sidebar menu"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 min-w-0">
              <Link
                to="/dashboard"
                className="hidden sm:inline-flex items-center text-xs font-medium text-[#64748B] hover:text-[#0F172A] transition-colors duration-150 shrink-0"
              >
                CloudForms
              </Link>
              <span aria-hidden="true" className="hidden sm:inline text-[#CBD5E1] text-xs select-none">
                /
              </span>
              <h1
                className={`font-display text-sm sm:text-base font-semibold tracking-tight text-[#0F172A] truncate max-w-[140px] sm:max-w-[220px] ${
                  onSearchChange ? 'hidden sm:block' : 'block'
                }`}
              >
                {resolvedTitle}
              </h1>
            </nav>
          </div>

          {/* Center: Intentional Search Bar (only when supported by the current page) */}
          {onSearchChange && (
            <form
              onSubmit={handleSearchSubmit}
              className="group relative flex-1 max-w-[200px] sm:max-w-sm md:max-w-md mx-auto min-w-0"
            >
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B] group-focus-within:text-[#4F46E5] transition-colors duration-150 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchInput}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="w-full h-9 sm:h-10 pl-10 pr-8 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs sm:text-[13px] text-[#0F172A] placeholder:text-[#64748B]/75 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#CBD5E1] focus:outline-none focus:bg-white focus:border-[#4F46E5] focus:ring-4 focus:ring-[#4F46E5]/10 transition-all duration-150"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 transition-colors duration-150 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </form>
          )}

          {/* Right: Primary Action + Compact Plan Indicator + Approved Account Dropdown */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {headerActions}

            {!isNewForm && !dashboardNav && canCreateForm && (
              <Link to="/forms/new" className="inline-flex">
                <Button
                  size="sm"
                  className="h-9 px-2.5 sm:px-3.5 text-xs font-semibold rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white shadow-xs transition-all duration-150"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                  <span className="sm:hidden">New</span>
                  <span className="hidden sm:inline">Create New Form</span>
                </Button>
              </Link>
            )}

            <Link to="/pricing" className="hidden md:inline-flex">
              <span
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-xs font-semibold border transition-colors duration-150 ${
                  isPro
                    ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] hover:bg-[#D1FAE5]'
                    : 'bg-[#EEF2FF]/70 text-[#4F46E5] border-[#C7D2FE] hover:bg-[#EEF2FF]'
                }`}
              >
                <Crown className={`h-3.5 w-3.5 ${isPro ? 'text-[#10B981]' : 'text-[#4F46E5]'}`} />
                <span>{isPro ? 'Pro' : 'Free'}</span>
              </span>
            </Link>

            <span aria-hidden="true" className="hidden sm:block h-5 w-px bg-[#E2E8F0]" />

            {/* User Account Dropdown (Portal-rendered via DropdownMenu) */}
            <DropdownMenu>
              <DropdownMenuTrigger>
                <button
                  type="button"
                  aria-label="Open account menu"
                  className="flex items-center gap-2 rounded-lg p-1 pr-2 hover:bg-[#F1F5F9] transition-colors duration-micro focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/25 cursor-pointer"
                >
                  <div className="h-7 w-7 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] text-[#4F46E5] font-bold text-[11px] flex items-center justify-center shrink-0">
                    {userInitials}
                  </div>
                  <span className="hidden md:block text-xs font-semibold text-[#0F172A] max-w-[110px] truncate">
                    {user?.name || 'Creator'}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#64748B] hidden sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="right" className="w-56">
                <div className="px-3 py-2 bg-[#F8FAFC] rounded-lg mb-1.5 border border-[#E2E8F0]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#0F172A] truncate">{user?.name}</p>
                    <span className="text-[10px] font-semibold text-[#4F46E5] shrink-0">
                      {user?.role === 'superadmin' ? 'Super Admin' : 'Creator'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] truncate">{user?.email}</p>
                </div>
                <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                  <LayoutDashboard className="h-3.5 w-3.5 text-[#4F46E5]" />
                  <span>Dashboard</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/forms')}>
                  <FolderOpen className="h-3.5 w-3.5 text-[#4F46E5]" />
                  <span>My Forms</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate(canCreateForm ? '/forms/new' : '/pricing')}>
                  <FileText className="h-3.5 w-3.5 text-[#4F46E5]" />
                  <span>Create New Form</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/pricing')}>
                  <Sparkles className="h-3.5 w-3.5 text-[#4F46E5]" />
                  <span>Pricing &amp; Billing</span>
                </DropdownMenuItem>
                {user?.role === 'superadmin' && (
                  <DropdownMenuItem onClick={() => navigate('/admin')}>
                    <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
                    <span>Super Admin</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-[#EF4444] hover:bg-[#FEF2F2] hover:text-[#DC2626] focus-visible:bg-[#FEF2F2] focus-visible:text-[#DC2626] font-semibold"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Logout</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Workspace Body */}
        <main
          className={
            variant === 'studio'
              ? 'flex-1 min-w-0 min-h-0 flex flex-col p-0 lg:overflow-hidden'
              : 'flex-1 min-w-0 p-4 sm:p-6 lg:p-8'
          }
        >
          {children}
        </main>
      </div>
    </div>
  );
};

export default WorkspaceShell;
