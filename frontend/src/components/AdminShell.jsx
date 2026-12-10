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
    label: 'Platform',
    items: [
      { label: 'Users', to: '/admin/users', icon: Users },
      { label: 'All Forms', to: '/admin/forms', icon: FileText },
      { label: 'All Responses', to: '/admin/responses', icon: Inbox },
    ],
  },
  {
    label: 'Billing',
    items: [
      { label: 'Subscriptions', to: '/admin/subscriptions', icon: Repeat },
      { label: 'Payments', to: '/admin/payments', icon: CreditCard },
      { label: 'Revenue', to: '/admin/revenue', icon: TrendingUp },
      { label: 'Webhook Events', to: '/admin/webhooks', icon: Webhook },
    ],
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

  const wrapCollapsedTooltip = (label, node) => {
    if (!sidebarCollapsed) return node;
    return (
      <Tooltip content={label} side="right" className="hidden lg:block">
        {node}
      </Tooltip>
    );
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#292720] flex flex-col lg:flex-row">
      {/* Distinct Enterprise Admin Console Sidebar */}
      <aside
        aria-label="Super Admin sidebar"
        className={`fixed inset-y-0 left-0 z-50 bg-[#F1EFE9] border-r border-[#E7E3DA] text-[#292720] flex flex-col justify-between transition-all duration-panel lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 shrink-0 ${
          sidebarCollapsed ? 'w-[240px] lg:w-[72px]' : 'w-[240px]'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex-1 min-h-0 overflow-y-auto cf-sidebar-scroll px-3 py-3.5 space-y-4">
          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'lg:justify-center justify-between' : 'justify-between'
            } gap-2 pb-3 border-b border-[#E7E3DA]/80`}
          >
            <Link
              to="/admin"
              className={`flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? 'lg:justify-center' : ''}`}
            >
              <div className="h-8 w-8 rounded-lg bg-[#4D766B]/15 border border-[#4D766B]/35 flex items-center justify-center shrink-0">
                <ShieldCheck className="h-4 w-4 text-[#4D766B]" />
              </div>
              <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <span className="font-display text-[15px] font-bold tracking-tight text-[#292720] block leading-none">
                  CloudForms
                </span>
                <span className="text-[10px] font-semibold text-[#4D766B] block leading-none mt-1">
                  Admin Console
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-[#68665F] hover:text-[#292720] hover:bg-[#FFFFFF] transition-colors duration-micro cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97757]/50"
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
              className="lg:hidden p-1.5 rounded-lg text-[#68665F] hover:text-[#292720] hover:bg-[#FFFFFF]"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="space-y-3" aria-label="Super Admin Navigation">
            {ADMIN_NAV_GROUPS.map((group, gIdx) => (
              <div
                key={group.label}
                className={gIdx > 0 ? 'pt-2.5 border-t border-[#E7E3DA]/70 space-y-1' : 'space-y-1'}
              >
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
                      } py-2 rounded-lg text-[13px] transition-all duration-micro focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97757]/50 ${
                        active
                          ? 'bg-[#F1EFE9] text-[#292720] font-semibold'
                          : 'text-[#68665F] font-medium hover:text-[#292720] hover:bg-[#FFFFFF]'
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r-full bg-[#4D766B]"
                        />
                      )}
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 transition-colors duration-micro ${
                            active ? 'text-[#4D766B]' : 'text-[#68665F] group-hover:text-[#292720]'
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

        {/* Footer: Return to Creator Workspace + Admin Account */}
        <div className="p-3 border-t border-[#E7E3DA]/80 space-y-2.5 bg-[#F7F5F0]/45">
          {wrapCollapsedTooltip(
            'Creator Workspace',
            <Link
              to="/dashboard"
              className={`w-full flex items-center justify-center gap-2 ${
                sidebarCollapsed ? 'lg:px-2 py-2' : 'px-3 py-2'
              } rounded-lg border border-[#E7E3DA] bg-[#FFFFFF] hover:border-[#D97757]/50 text-xs font-semibold text-[#292720] transition-colors duration-micro`}
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#D97757] shrink-0" />
              <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Creator Workspace</span>
            </Link>
          )}

          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'lg:flex-col lg:gap-2' : 'justify-between gap-2'
            } pt-2 border-t border-[#E7E3DA]/70`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                title={`${user?.name || 'Super Admin'} (${user?.email || ''})`}
                className="h-8 w-8 rounded-full bg-[#F1EFE9] border border-[#E7E3DA] text-[#4D766B] font-bold text-xs flex items-center justify-center shrink-0"
              >
                {userInitials}
              </div>
              <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <p className="text-xs font-semibold text-[#292720] truncate max-w-[120px]">
                  {user?.name || 'Super Admin'}
                </p>
                <p className="text-[10px] text-[#68665F] truncate max-w-[120px]">
                  {user?.email || ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="p-1.5 rounded-lg text-[#68665F] hover:text-[#C45C55] hover:bg-[#C45C55]/10 transition-colors duration-micro shrink-0 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#F7F5F0]/70 backdrop-blur-xs lg:hidden transition-opacity duration-panel"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-[#F7F5F0]/90 backdrop-blur-md border-b border-[#E7E3DA] px-4 sm:px-6 lg:px-8 py-3">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="lg:hidden h-9 w-9 shrink-0"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open admin menu"
              >
                <Menu className="h-4 w-4" />
              </Button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#4D766B] font-semibold">Admin Console</span>
                  <span className="text-[#E7E3DA]">/</span>
                  <h1 className="font-display text-base sm:text-lg font-bold text-[#292720] tracking-tight truncate">
                    {title}
                  </h1>
                </div>
                {subtitle && (
                  <p className="text-xs text-[#68665F] mt-0.5 truncate">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <div
                className="inline-flex items-center rounded-lg border border-[#E7E3DA] bg-[#FFFFFF] p-1 gap-1"
                role="group"
                aria-label="Analytics Environment Scope"
              >
                {SCOPE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = scope === opt.value;
                  let activeClass = 'bg-[#D97757] text-[#07131A]';
                  if (active && opt.value === 'live') {
                    activeClass = 'bg-[#368467] text-[#07130E]';
                  } else if (active && opt.value === 'test') {
                    activeClass = 'bg-[#B98137] text-[#1A1002]';
                  } else if (active && opt.value === 'all') {
                    activeClass = 'bg-[#292720] text-white';
                  }
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setScope(opt.value)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors duration-micro cursor-pointer ${
                        active
                          ? activeClass
                          : 'text-[#68665F] hover:text-[#292720] hover:bg-[#F1EFE9]'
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
                    className="hidden md:flex items-center gap-2 rounded-lg p-1 pr-2 hover:bg-[#FFFFFF] transition-colors duration-micro cursor-pointer"
                  >
                    <div className="h-7 w-7 rounded-full bg-[#F1EFE9] border border-[#E7E3DA] text-[#4D766B] font-bold text-[11px] flex items-center justify-center shrink-0">
                      {userInitials}
                    </div>
                    <ChevronDown className="h-3.5 w-3.5 text-[#68665F]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="right" className="w-52">
                  <div className="px-3 py-2 bg-[#FFFFFF] rounded-lg mb-1.5 border border-[#E7E3DA]">
                    <p className="text-xs font-bold text-[#292720] truncate">{user?.name || 'Super Admin'}</p>
                    <p className="text-[11px] text-[#68665F] truncate">{user?.email || ''}</p>
                  </div>
                  <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                    <ArrowLeft className="h-3.5 w-3.5 text-[#D97757]" />
                    <span>Creator Workspace</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="text-[#C45C55] hover:bg-[#C45C55]/10 hover:text-[#C45C55] font-semibold"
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
              <div className="rounded-xl border border-[#B98137]/35 bg-[#B98137]/10 px-4 py-3 text-xs text-[#292720] flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-[#B98137] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Live-Mode Razorpay Configuration Unavailable</p>
                  <p className="mt-0.5 text-[#68665F]">
                    Active gateway mode is{' '}
                    <span className="font-mono font-semibold text-[#292720]">
                      {analyticsMeta.currentGatewayMode || 'test/unconfigured'}
                    </span>{' '}
                    (no <span className="font-mono">rzp_live_*</span> key active). Test, synthetic, and unclassified records remain strictly excluded from Live Production Analytics. Switch scope to{' '}
                    <button
                      type="button"
                      onClick={() => setScope('test')}
                      className="underline font-semibold cursor-pointer text-[#D97757]"
                    >
                      Test / Synthetic
                    </button>{' '}
                    to inspect sandbox records.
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
