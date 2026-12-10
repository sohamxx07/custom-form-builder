import React, { useState, useEffect } from 'react';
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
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
    } py-2 rounded-lg text-[13px] transition-all duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#45CDBB]/50 ${
      active
        ? 'bg-[#1B293B] text-[#F4F7FB] font-semibold'
        : 'text-[#9AA9BC] font-medium hover:text-[#F4F7FB] hover:bg-[#151F30]'
    }`;

  const ActiveBar = () => (
    <span
      aria-hidden="true"
      className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r-full bg-[#45CDBB]"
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
      className="min-h-screen bg-[#0B1220] text-[#F4F7FB] flex flex-col lg:flex-row"
    >
      {/* Creator Workspace Sidebar */}
      <aside
        aria-label="Creator sidebar"
        className={`fixed inset-y-0 left-0 z-50 bg-[#101A2B] border-r border-[#29374A] text-[#F4F7FB] flex flex-col justify-between transition-all duration-panel lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 shrink-0 ${
          sidebarCollapsed ? 'w-[240px] lg:w-[72px]' : 'w-[240px]'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex-1 min-h-0 overflow-y-auto cf-sidebar-scroll px-3 py-3.5 space-y-4">
          {/* Compact Brand Header */}
          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'lg:justify-center justify-between' : 'justify-between'
            } gap-2 pb-3 border-b border-[#29374A]/80`}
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
              <div className="h-8 w-8 rounded-lg bg-[#151F30] border border-[#29374A] flex items-center justify-center p-1.5 shrink-0">
                <img src="/logo.png" alt="CloudForms" className="h-full w-full object-contain" />
              </div>
              <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <span className="font-display text-[15px] font-bold tracking-tight text-[#F4F7FB] block leading-none">
                  CloudForms
                </span>
                <span className="text-[10px] font-medium text-[#45CDBB] block leading-none mt-1">
                  Workspace
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#151F30] transition-colors duration-micro cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#45CDBB]/50"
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
              className="lg:hidden p-1.5 rounded-lg text-[#9AA9BC] hover:text-[#F4F7FB] hover:bg-[#151F30]"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Workspace navigation" className="space-y-1">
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
                        active ? 'text-[#45CDBB]' : 'text-[#9AA9BC] group-hover:text-[#F4F7FB]'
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
                        active ? 'text-[#45CDBB]' : 'text-[#9AA9BC] group-hover:text-[#F4F7FB]'
                      }`}
                    />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>My Forms</span>
                  </span>
                  {typeof totalFormsCount === 'number' && (
                    <span
                      className={`text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#151F30] text-[#9AA9BC] ${
                        sidebarCollapsed ? 'lg:hidden' : ''
                      }`}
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
                        active ? 'text-[#45CDBB]' : 'text-[#9AA9BC] group-hover:text-[#F4F7FB]'
                      }`}
                    />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Responses</span>
                  </span>
                  {typeof totalResponsesCount === 'number' && (
                    <span
                      className={`text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#45CDBB]/12 text-[#45CDBB] ${
                        sidebarCollapsed ? 'lg:hidden' : ''
                      }`}
                    >
                      {totalResponsesCount.toLocaleString()}
                    </span>
                  )}
                </Link>
              );
            })()}

            {(() => {
              const active = isNewForm;
              const label = canCreateForm ? 'Create Form' : 'Upgrade to Create';
              return wrapCollapsedTooltip(
                label,
                <Link
                  to={canCreateForm ? '/forms/new' : '/pricing'}
                  onClick={() => setSidebarOpen(false)}
                  className={navItemClass(active)}
                >
                  {active && <ActiveBar />}
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Plus
                      className={`h-4 w-4 shrink-0 transition-colors duration-micro ${
                        active ? 'text-[#45CDBB]' : 'text-[#9AA9BC] group-hover:text-[#F4F7FB]'
                      }`}
                    />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{label}</span>
                  </span>
                </Link>
              );
            })()}

            {(() => {
              return wrapCollapsedTooltip(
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
                        isPricing ? 'text-[#45CDBB]' : 'text-[#9AA9BC] group-hover:text-[#F4F7FB]'
                      }`}
                    />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Pricing</span>
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                      isPro
                        ? 'bg-[#35C98A]/15 text-[#35C98A]'
                        : 'bg-[#151F30] text-[#9AA9BC]'
                    } ${sidebarCollapsed ? 'lg:hidden' : ''}`}
                  >
                    {isPro ? 'Pro' : 'Free'}
                  </span>
                </Link>
              );
            })()}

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
                          ? 'text-[#45CDBB]'
                          : 'text-[#9AA9BC] group-hover:text-[#F4F7FB]'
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
                        active ? 'text-[#45CDBB]' : 'text-[#6D9EFF] group-hover:text-[#45CDBB]'
                      }`}
                    />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>Super Admin</span>
                  </span>
                </Link>
              );
            })()}

            {/* Active Form Studio Context Links */}
            {activeFormId && (
              <div className="space-y-1 pt-3 mt-3 border-t border-[#29374A]/80">
                {!sidebarCollapsed && activeFormTitle && (
                  <p
                    title={activeFormTitle}
                    className="px-3 pb-1 text-[11px] font-semibold text-[#45CDBB] truncate"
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
                          isBuilder ? 'text-[#45CDBB]' : 'text-[#9AA9BC] group-hover:text-[#F4F7FB]'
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
                          isPreview ? 'text-[#45CDBB]' : 'text-[#9AA9BC] group-hover:text-[#F4F7FB]'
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
                          isResponses ? 'text-[#45CDBB]' : 'text-[#9AA9BC] group-hover:text-[#F4F7FB]'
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
                          isEditInfo ? 'text-[#45CDBB]' : 'text-[#9AA9BC] group-hover:text-[#F4F7FB]'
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
            <div className="pt-3 border-t border-[#29374A]/80">{sidebarExtra}</div>
          )}
        </div>

        {/* Minimal Footer: Plan Status + Account */}
        <div className="p-3 space-y-2.5 border-t border-[#29374A]/80 bg-[#0B1220]/45">
          {!sidebarCollapsed ? (
            !isPro ? (
              <Link
                to="/pricing"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#151F30] border border-[#29374A] hover:border-[#45CDBB]/50 transition-colors duration-micro group"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Crown className="h-3.5 w-3.5 text-[#45CDBB] shrink-0" />
                  <span className="text-xs font-semibold text-[#F4F7FB] truncate">
                    Upgrade to Pro
                  </span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#9AA9BC] group-hover:text-[#45CDBB] shrink-0 transition-colors duration-micro" />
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
                className="w-full rounded-lg px-3 py-2 bg-[#151F30] border border-[#29374A] flex items-center justify-between hover:border-[#45CDBB]/40 transition-colors duration-micro cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Crown className="h-3.5 w-3.5 text-[#45CDBB] shrink-0" />
                  <span className="text-xs font-semibold text-[#F4F7FB]">Pro Active</span>
                </span>
                <span className="h-2 w-2 rounded-full bg-[#35C98A]" />
              </button>
            )
          ) : (
            wrapCollapsedTooltip(
              isPro ? 'Pro Workspace Active' : 'Upgrade to Pro',
              <Link
                to="/pricing"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center justify-center p-2 rounded-lg bg-[#151F30] border border-[#29374A] text-[#45CDBB] hover:border-[#45CDBB]/50 transition-colors duration-micro"
              >
                <Crown className="h-4 w-4" />
              </Link>
            )
          )}

          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'lg:flex-col lg:gap-2' : 'justify-between gap-2'
            } pt-2 border-t border-[#29374A]/70`}
          >
            <div className={`flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? 'lg:justify-center' : ''}`}>
              <div
                title={`${user?.name || 'Creator'} (${user?.email || ''})`}
                className="h-8 w-8 rounded-full bg-[#1B293B] border border-[#29374A] text-[#45CDBB] font-bold text-xs flex items-center justify-center shrink-0"
              >
                {userInitials}
              </div>
              <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <p className="text-xs font-semibold text-[#F4F7FB] truncate max-w-[120px]">
                  {user?.name || 'Creator'}
                </p>
                <p className="text-[10px] text-[#9AA9BC] truncate max-w-[120px]">
                  {user?.email || ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Log out"
              aria-label="Log out"
              className="p-1.5 rounded-lg text-[#9AA9BC] hover:text-[#EF747B] hover:bg-[#EF747B]/10 transition-colors duration-micro cursor-pointer shrink-0"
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
          className="fixed inset-0 z-40 bg-[#0B1220]/70 backdrop-blur-xs lg:hidden transition-opacity duration-panel"
        />
      )}

      {/* Right Workspace Column */}
      <div
        className={`flex-1 flex flex-col min-w-0 ${
          variant === 'studio' ? 'min-h-screen lg:h-dvh lg:overflow-hidden' : 'min-h-screen'
        }`}
      >
        {/* Minimal Translucent Topbar */}
        <header className="sticky top-0 z-30 h-14 bg-[#0B1220]/90 backdrop-blur-md border-b border-[#29374A] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#F4F7FB] hover:bg-[#151F30] transition-colors duration-micro shrink-0"
              aria-label="Open sidebar menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="hidden sm:flex items-center gap-2 text-xs min-w-0 mr-2">
              <Link
                to="/dashboard"
                className="text-[#9AA9BC] hover:text-[#F4F7FB] transition-colors duration-micro font-medium"
              >
                CloudForms
              </Link>
              <span className="text-[#29374A]">/</span>
              <h2 className="font-display text-sm sm:text-[15px] font-bold tracking-tight text-[#F4F7FB] truncate">
                {resolvedTitle}
              </h2>
            </div>

            {onSearchChange && (
              <form onSubmit={handleSearchSubmit} className="relative w-full max-w-sm lg:mx-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#9AA9BC] pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={handleSearchInput}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#29374A] bg-[#151F30] text-xs text-[#F4F7FB] placeholder:text-[#9AA9BC]/65 focus:outline-none focus:bg-[#1B293B] focus:border-[#45CDBB] focus:ring-2 focus:ring-[#45CDBB]/20 transition-all duration-micro"
                />
              </form>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {headerActions}

            {!isNewForm && !dashboardNav && canCreateForm && (
              <Link to="/forms/new" className="hidden sm:inline-flex">
                <Button size="sm" className="h-8 px-3 text-xs font-semibold">
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create Form</span>
                </Button>
              </Link>
            )}

            <Link to="/pricing" className="hidden md:inline-flex">
              <span
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold border transition-colors duration-micro ${
                  isPro
                    ? 'bg-[#35C98A]/12 text-[#35C98A] border-[#35C98A]/30 hover:bg-[#35C98A]/20'
                    : 'bg-[#151F30] text-[#9AA9BC] border-[#29374A] hover:text-[#F4F7FB]'
                }`}
              >
                <Crown className={`h-3.5 w-3.5 ${isPro ? 'text-[#35C98A]' : 'text-[#45CDBB]'}`} />
                <span>{isPro ? 'Pro' : 'Free'}</span>
              </span>
            </Link>

            {user?.role === 'superadmin' && (
              <Link to="/admin" className="hidden xl:inline-flex">
                <Button variant="outline" size="sm" className="h-8 text-xs">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#6D9EFF]" />
                  <span>Admin</span>
                </Button>
              </Link>
            )}

            {/* User Account Dropdown (Portal-rendered via DropdownMenu) */}
            <DropdownMenu>
              <DropdownMenuTrigger>
                <button
                  type="button"
                  aria-label="Open account menu"
                  className="flex items-center gap-2 rounded-lg p-1 pr-2 hover:bg-[#151F30] transition-colors duration-micro focus:outline-none focus:ring-2 focus:ring-[#45CDBB]/30 cursor-pointer"
                >
                  <div className="h-7 w-7 rounded-full bg-[#1B293B] border border-[#29374A] text-[#45CDBB] font-bold text-[11px] flex items-center justify-center shrink-0">
                    {userInitials}
                  </div>
                  <span className="hidden md:block text-xs font-semibold text-[#F4F7FB] max-w-[110px] truncate">
                    {user?.name || 'Creator'}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#9AA9BC] hidden sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="right" className="w-56">
                <div className="px-3 py-2 bg-[#151F30] rounded-lg mb-1.5 border border-[#29374A]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#F4F7FB] truncate">{user?.name}</p>
                    <span className="text-[10px] font-semibold text-[#45CDBB] shrink-0">
                      {user?.role === 'superadmin' ? 'Super Admin' : 'Creator'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9AA9BC] truncate">{user?.email}</p>
                </div>
                <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                  <LayoutDashboard className="h-3.5 w-3.5 text-[#45CDBB]" />
                  <span>Dashboard</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/forms')}>
                  <FolderOpen className="h-3.5 w-3.5 text-[#45CDBB]" />
                  <span>My Forms</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate(canCreateForm ? '/forms/new' : '/pricing')}>
                  <FileText className="h-3.5 w-3.5 text-[#45CDBB]" />
                  <span>Create New Form</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/pricing')}>
                  <Sparkles className="h-3.5 w-3.5 text-[#45CDBB]" />
                  <span>Pricing &amp; Billing</span>
                </DropdownMenuItem>
                {user?.role === 'superadmin' && (
                  <DropdownMenuItem onClick={() => navigate('/admin')}>
                    <ShieldCheck className="h-3.5 w-3.5 text-[#6D9EFF]" />
                    <span>Super Admin</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-[#EF747B] hover:bg-[#EF747B]/10 hover:text-[#EF747B] font-semibold"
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
