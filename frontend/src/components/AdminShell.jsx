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
  ChevronRight,
  AlertTriangle,
  FlaskConical,
  Radio,
  Layers,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAdminScope } from '../context/AdminScopeContext';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { Button } from '@/components/ui/button';

const ADMIN_NAV_GROUPS = [
  {
    label: 'Intelligence',
    items: [
      { label: 'Overview', to: '/admin', icon: LayoutDashboard, exact: true },
    ],
  },
  {
    label: 'Platform Operations',
    items: [
      { label: 'Users', to: '/admin/users', icon: Users },
      { label: 'All Forms', to: '/admin/forms', icon: FileText },
      { label: 'All Responses', to: '/admin/responses', icon: Inbox },
    ],
  },
  {
    label: 'Finance & Gateway',
    items: [
      { label: 'Subscriptions', to: '/admin/subscriptions', icon: Repeat },
      { label: 'Payments', to: '/admin/payments', icon: CreditCard },
      { label: 'Revenue', to: '/admin/revenue', icon: TrendingUp },
      { label: 'Webhook Events', to: '/admin/webhooks', icon: Webhook },
    ],
  },
];

// Preserved flat export pattern for route verification
const ADMIN_NAV_ITEMS = ADMIN_NAV_GROUPS.flatMap((g) => g.items);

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

  return (
    <div className="min-h-screen bg-[#F5F6FA] flex flex-col lg:flex-row">
      {/* Deep Midnight Navy Enterprise Super Admin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-gradient-to-b from-[#0E172B] via-[#14213D] to-[#0B1222] border-r border-white/10 text-slate-100 flex flex-col justify-between transition-all duration-200 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 shrink-0 shadow-xl ${
          sidebarCollapsed ? 'w-64 lg:w-[76px]' : 'w-64'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex-1 min-h-0 overflow-y-auto cf-sidebar-scroll p-4 space-y-5">
          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'lg:justify-center justify-between' : 'justify-between'
            } gap-2 pb-3.5 border-b border-white/10`}
          >
            <Link
              to="/admin"
              className={`flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? 'lg:justify-center' : ''}`}
            >
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#635BDB]/30 to-[#20B8C5]/25 flex items-center justify-center shadow-inner border border-white/15 shrink-0">
                <ShieldCheck className="h-5 w-5 text-[#20B8C5]" />
              </div>
              <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <span className="text-[15px] font-bold tracking-tight text-white block leading-tight">
                  CloudForms
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#20B8C5] block mt-0.5">
                  Super Admin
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
              {sidebarCollapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="space-y-4" aria-label="Super Admin Navigation">
            {ADMIN_NAV_GROUPS.map((group, gIdx) => (
              <div
                key={group.label}
                className={gIdx > 0 ? 'pt-3 border-t border-white/[0.08] space-y-1' : 'space-y-1'}
              >
                <p
                  className={`px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400/80 mb-1.5 ${
                    sidebarCollapsed ? 'lg:hidden' : ''
                  }`}
                >
                  {group.label}
                </p>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isNavActive(item);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      title={item.label}
                      onClick={() => setSidebarOpen(false)}
                      className={`group relative flex items-center ${
                        sidebarCollapsed ? 'lg:justify-center lg:px-2.5' : 'justify-between px-3.5'
                      } py-2.5 rounded-xl text-[13px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20B8C5] ${
                        active
                          ? 'bg-gradient-to-r from-[#635BDB] to-[#7C3AED] text-white font-semibold shadow-[0_6px_18px_-4px_rgba(99,91,219,0.55)] border border-white/15'
                          : 'text-slate-300/90 font-medium hover:text-white hover:bg-white/[0.07] border border-transparent'
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#20B8C5] shadow-[0_0_8px_#20B8C5]"
                        />
                      )}
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 transition-colors ${
                            active ? 'text-white' : 'text-slate-400 group-hover:text-white'
                          }`}
                        />
                        <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                          {item.label}
                        </span>
                      </span>
                      {active && !sidebarCollapsed && (
                        <ChevronRight className="h-3.5 w-3.5 text-white/85 shrink-0" />
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="p-3.5 border-t border-white/10 space-y-2.5 bg-black/20">
          <Link
            to="/dashboard"
            title="Creator Workspace"
            className={`w-full flex items-center justify-center gap-2 ${
              sidebarCollapsed ? 'lg:px-2 py-2.5' : 'px-3 py-2'
            } rounded-xl border border-white/15 bg-white/[0.07] hover:bg-white/[0.14] text-xs font-semibold text-white transition`}
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#20B8C5] shrink-0" />
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Creator Workspace</span>
          </Link>

          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'lg:flex-col lg:gap-2' : 'justify-between gap-2'
            } pt-2 border-t border-white/[0.08]`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                title={`${user?.name || 'Super Admin'} (${user?.email || ''})`}
                className="h-8 w-8 rounded-full bg-gradient-to-br from-[#635BDB] to-[#20B8C5] text-white font-bold text-xs flex items-center justify-center shrink-0 ring-2 ring-white/10"
              >
                {userInitials}
              </div>
              <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <p className="text-xs font-semibold text-white truncate max-w-[125px]">
                  {user?.name || 'Super Admin'}
                </p>
                <p className="text-[10px] text-slate-400 truncate max-w-[125px]">
                  {user?.email || ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition shrink-0 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#14213D]/40 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E3E7F0] px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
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
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-[#172033] tracking-tight">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-[#68738A] mt-0.5">{subtitle}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <div
                className="inline-flex items-center rounded-lg border border-[#E3E7F0] bg-[#F5F6FA] p-1 gap-1"
                role="group"
                aria-label="Analytics Environment Scope"
              >
                {SCOPE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = scope === opt.value;
                  let activeClass = 'bg-[#635BDB] text-white shadow-xs';
                  if (active && opt.value === 'live') {
                    activeClass = 'bg-emerald-600 text-white shadow-xs';
                  } else if (active && opt.value === 'test') {
                    activeClass = 'bg-amber-600 text-white shadow-xs';
                  } else if (active && opt.value === 'all') {
                    activeClass = 'bg-[#14213D] text-white shadow-xs';
                  }
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setScope(opt.value)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                        active
                          ? activeClass
                          : 'text-[#68738A] hover:text-[#172033] hover:bg-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-[1440px] mx-auto space-y-6">
            {scope === 'live' && analyticsMeta && analyticsMeta.liveGatewayConfigured === false && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5 shadow-xs">
                <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Live-Mode Razorpay Configuration Unavailable</p>
                  <p className="mt-0.5 text-amber-800">
                    Active gateway mode is <span className="font-mono font-semibold">{analyticsMeta.currentGatewayMode || 'test/unconfigured'}</span> (no <span className="font-mono">rzp_live_*</span> key active). Test, synthetic, and unclassified records remain strictly excluded from Live Production Analytics. Switch scope to{' '}
                    <button type="button" onClick={() => setScope('test')} className="underline font-semibold cursor-pointer">
                      Test / Synthetic
                    </button>{' '}
                    to inspect sandbox records.
                  </p>
                </div>
              </div>
            )}

            {scope === 'test' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5 shadow-xs">
                <FlaskConical className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Viewing Test &amp; Synthetic Sandbox Data</p>
                  <p className="mt-0.5 text-amber-800">
                    Metrics below include Razorpay Test Mode (<span className="font-mono">rzp_test_*</span>) and synthetic test/audit fixtures only. None of these figures represent live production revenue.
                  </p>
                </div>
              </div>
            )}

            {scope === 'all' && (
              <div className="rounded-xl border border-[#DDD5FA] bg-[#EEEAFE] px-4 py-3 text-xs text-[#172033] flex items-start gap-2.5 shadow-xs">
                <AlertTriangle className="h-4 w-4 text-[#635BDB] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Audit Mode: All Data Combined (Live + Test + Synthetic + Unclassified)</p>
                  <p className="mt-0.5 text-[#4B42B8]">
                    Combined audit view for forensic inspection only. Do NOT use combined totals for production financial reporting.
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
