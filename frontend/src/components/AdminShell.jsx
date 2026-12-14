import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  FileText,
  Inbox,
  Repeat,
  CreditCard,
  TrendingUp,
  Webhook,
  LogOut,
  Menu,
  X,
  ArrowLeft,
  AlertTriangle,
  FlaskConical,
  Radio,
  Layers,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAdminScope } from '../context/AdminScopeContext';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { Button } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

const ADMIN_NAV_GROUPS = [
  {
    label: 'Overview',
    items: [{ label: 'Overview', to: '/admin', icon: LayoutDashboard, exact: true }],
  },
  {
    label: 'Platform Management',
    items: [
      { label: 'Users', to: '/admin/users', icon: Users },
      { label: 'All Forms', to: '/admin/forms', icon: FileText },
      { label: 'All Responses', to: '/admin/responses', icon: Inbox },
    ],
  },
  {
    label: 'Billing & Revenue',
    items: [
      { label: 'Subscriptions', to: '/admin/subscriptions', icon: Repeat },
      { label: 'Payments', to: '/admin/payments', icon: CreditCard },
      { label: 'Revenue', to: '/admin/revenue', icon: TrendingUp },
    ],
  },
  {
    label: 'System Monitoring',
    items: [{ label: 'Webhook Events', to: '/admin/webhooks', icon: Webhook }],
  },
];

const SCOPE_OPTIONS = [
  { value: 'live', label: 'Live (Production)', icon: Radio },
  { value: 'test', label: 'Test / Synthetic', icon: FlaskConical },
  { value: 'all', label: 'All Data (Audit)', icon: Layers },
];

const AdminShell = ({ title, subtitle, actions = null, children }) => {
  const { user, logout } = useAuth();
  const { scope, setScope, analyticsMeta } = useAdminScope();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'SA';

  const isNavActive = (item) =>
    item.exact ? location.pathname === item.to : location.pathname.startsWith(item.to);

  const activeNavMeta = React.useMemo(() => {
    for (const group of ADMIN_NAV_GROUPS) {
      for (const item of group.items) {
        if (isNavActive(item)) {
          return { group: group.label, item: item.label };
        }
      }
    }
    return { group: 'Overview', item: title || 'Platform Overview' };
  }, [location.pathname, title]);

  const wrapCollapsedTooltip = (label, node) => {
    if (!sidebarCollapsed) return node;
    return (
      <Tooltip content={label} side="right" className="hidden lg:block">
        {node}
      </Tooltip>
    );
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-[#0F172A] flex flex-col lg:flex-row">
      {/* Enterprise Dark Navy Admin Sidebar */}
      <aside
        aria-label="Super Admin sidebar"
        className={`fixed inset-y-0 left-0 z-50 bg-[#101A2B] border-r border-[#1E293B] text-white flex flex-col justify-between transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 shrink-0 ${
          sidebarCollapsed ? 'w-[252px] lg:w-[74px]' : 'w-[252px]'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex-1 min-h-0 overflow-y-auto cf-sidebar-scroll px-3 py-4 space-y-5">
          {/* Brand Area */}
          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'lg:justify-center justify-between' : 'justify-between'
            } gap-2 pb-3.5 border-b border-[#1E293B]`}
          >
            <Link
              to="/admin"
              className={`flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? 'lg:justify-center' : ''}`}
            >
              <div className="h-9 w-9 rounded-xl bg-[#4F46E5]/20 border border-[#818CF8]/35 flex items-center justify-center shrink-0">
                <ShieldCheck className="h-4 w-4 text-[#818CF8]" />
              </div>
              <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <span className="font-display text-[15px] font-bold tracking-tight text-white block leading-none">
                  CloudForms
                </span>
                <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#818CF8] block leading-none mt-1">
                  Admin Console
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#151F30] transition-colors duration-200 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]"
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
              className="lg:hidden p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#151F30]"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation Groups */}
          <nav className="space-y-4" aria-label="Super Admin Navigation">
            {ADMIN_NAV_GROUPS.map((group, gIdx) => (
              <div
                key={group.label}
                className={gIdx > 0 ? 'pt-3 border-t border-[#1E293B] space-y-1' : 'space-y-1'}
              >
                <p
                  className={`px-3 pb-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-[#64748B] ${
                    sidebarCollapsed ? 'lg:hidden' : ''
                  }`}
                >
                  {group.label}
                </p>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isNavActive(item);
                  return wrapCollapsedTooltip(
                    item.label,
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={`group relative flex items-center ${
                        sidebarCollapsed ? 'lg:justify-center lg:px-2.5' : 'justify-between px-3'
                      } py-2 rounded-lg text-[13px] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] ${
                        active
                          ? 'bg-[#151F30] text-white font-semibold shadow-[inset_0_0_0_1px_rgba(129,140,248,0.22)]'
                          : 'text-[#94A3B8] font-medium hover:text-white hover:bg-[#151F30]/75'
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#4F46E5]"
                        />
                      )}
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 transition-all duration-200 ${
                            active
                              ? 'text-[#818CF8]'
                              : 'text-[#64748B] group-hover:text-[#CBD5E1] group-hover:translate-x-0.5'
                          }`}
                        />
                        <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                          {item.label}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Footer: Admin Profile & Sign Out */}
        <div className="p-3 border-t border-[#1E293B] bg-[#0B1220]/80">
          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'lg:flex-col lg:gap-2' : 'justify-between gap-2'
            }`}
          >
            <DropdownMenu>
              <DropdownMenuTrigger>
                <button
                  type="button"
                  title={`${user?.name || 'Administrator'} (${user?.email || ''})`}
                  className={`group flex items-center gap-2.5 min-w-0 rounded-xl p-1.5 text-left transition-colors duration-200 hover:bg-[#151F30] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] ${
                    sidebarCollapsed ? 'lg:justify-center' : 'flex-1'
                  }`}
                >
                  <div className="h-8 w-8 rounded-full bg-[#4F46E5]/25 border border-[#818CF8]/40 text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {userInitials}
                  </div>
                  <div className={`min-w-0 flex-1 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                    <p className="text-xs font-semibold text-[#F8FAFC] truncate">
                      {user?.name || 'Administrator'}
                    </p>
                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#818CF8] truncate">
                      Super Admin
                    </p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="left" side="top" className="w-56">
                <div className="px-3 py-2 bg-[#F8FAFC] rounded-lg mb-1.5 border border-[#E2E8F0]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#0F172A] truncate">
                      {user?.name || 'Administrator'}
                    </p>
                    <span className="text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded bg-[#EEF2FF] text-[#4F46E5]">
                      Admin
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] truncate mt-0.5">{user?.email || ''}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-[#EF4444] hover:bg-[#EF4444]/10 hover:text-[#EF4444] font-semibold"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="p-2 rounded-lg text-[#94A3B8] hover:text-[#F87171] hover:bg-[#EF4444]/15 transition-colors duration-200 shrink-0 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444]/50"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0F172A]/60 backdrop-blur-xs lg:hidden transition-opacity duration-200"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Crisp Enterprise Topbar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#CBD5E1] px-4 sm:px-6 lg:px-8 py-3">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="lg:hidden h-9 w-9 shrink-0 border-[#CBD5E1]"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open admin menu"
              >
                <Menu className="h-4 w-4" />
              </Button>
              <div className="min-w-0">
                <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs flex-wrap">
                  <span className="text-[#4F46E5] font-semibold">Admin Console</span>
                  <span className="text-[#CBD5E1]">/</span>
                  <span className="hidden sm:inline text-[#64748B] font-medium">
                    {activeNavMeta.group}
                  </span>
                  <span className="hidden sm:inline text-[#CBD5E1]">/</span>
                  <h1 className="font-display text-sm sm:text-base font-bold text-[#0F172A] tracking-tight truncate">
                    {title || activeNavMeta.item}
                  </h1>
                </nav>
                {subtitle && (
                  <p className="text-xs text-[#64748B] mt-0.5 truncate">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {/* Live / Test / All Data Scope Selector */}
              <div
                className="inline-flex items-center rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-1 gap-1"
                role="group"
                aria-label="Analytics Environment Scope"
              >
                {SCOPE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = scope === opt.value;
                  let activeClass = 'bg-[#4F46E5] text-white shadow-2xs';
                  if (active && opt.value === 'live') {
                    activeClass = 'bg-[#10B981] text-white shadow-2xs';
                  } else if (active && opt.value === 'test') {
                    activeClass = 'bg-[#F59E0B] text-[#0F172A] shadow-2xs';
                  } else if (active && opt.value === 'all') {
                    activeClass = 'bg-[#0F172A] text-white shadow-2xs';
                  }
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setScope(opt.value)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] ${
                        active
                          ? activeClass
                          : 'text-[#64748B] hover:text-[#0F172A] hover:bg-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="hidden sm:inline">{opt.label}</span>
                      <span className="sm:hidden">{opt.value.toUpperCase()}</span>
                    </button>
                  );
                })}
              </div>

              {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}

              <DropdownMenu>
                <DropdownMenuTrigger>
                  <button
                    type="button"
                    aria-label="Open admin account menu"
                    className="hidden md:flex items-center gap-2 rounded-lg border border-transparent hover:border-[#CBD5E1] p-1 pr-2 hover:bg-[#F8FAFC] transition-colors duration-200 cursor-pointer"
                  >
                    <div className="h-7 w-7 rounded-full bg-[#EEF2FF] border border-[#4F46E5]/30 text-[#4F46E5] font-bold text-[11px] flex items-center justify-center shrink-0">
                      {userInitials}
                    </div>
                    <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="right" className="w-60">
                  <div className="px-3 py-2.5 bg-[#F8FAFC] rounded-lg mb-1.5 border border-[#E2E8F0]">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#0F172A] truncate">
                        {user?.name || 'Administrator'}
                      </p>
                      <span className="text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded bg-[#EEF2FF] text-[#4F46E5]">
                        Super Admin
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B] truncate mt-0.5">{user?.email || ''}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="text-[#EF4444] hover:bg-[#EF4444]/10 hover:text-[#EF4444] font-semibold"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-[1440px] mx-auto space-y-6">
            {scope === 'live' && analyticsMeta && analyticsMeta.liveGatewayConfigured === false && (
              <div className="rounded-xl border border-[#F59E0B]/45 bg-[#FFFBEB] px-4 py-3.5 text-xs text-[#0F172A] flex items-start gap-3 shadow-2xs">
                <div className="h-8 w-8 rounded-lg bg-[#F59E0B]/15 border border-[#F59E0B]/30 text-[#D97706] flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div className="space-y-1">
                  <p className="font-semibold text-[#0F172A]">Live-Mode Razorpay Configuration Unavailable</p>
                  <p className="text-[#475569] leading-relaxed">
                    Active gateway mode is{' '}
                    <span className="font-mono font-semibold text-[#0F172A] bg-white border border-[#E2E8F0] px-1.5 py-0.5 rounded">
                      {analyticsMeta.currentGatewayMode || 'test/unconfigured'}
                    </span>{' '}
                    (no <span className="font-mono">rzp_live_*</span> key active). Test, synthetic, and unclassified records remain strictly excluded from Live Production Analytics.{' '}
                    <button
                      type="button"
                      onClick={() => setScope('test')}
                      className="font-semibold underline underline-offset-2 cursor-pointer text-[#4F46E5] hover:text-[#4338CA]"
                    >
                      Switch to Test / Synthetic
                    </button>
                  </p>
                </div>
              </div>
            )}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminShell;
