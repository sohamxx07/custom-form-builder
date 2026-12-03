import React, { useState } from 'react';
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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAdminScope } from '../context/AdminScopeContext';
import { Button } from '@/components/ui/button';

const ADMIN_NAV_ITEMS = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, exact: true },
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'All Forms', to: '/admin/forms', icon: FileText },
  { label: 'All Responses', to: '/admin/responses', icon: Inbox },
  { label: 'Subscriptions', to: '/admin/subscriptions', icon: Repeat },
  { label: 'Payments', to: '/admin/payments', icon: CreditCard },
  { label: 'Revenue', to: '/admin/revenue', icon: TrendingUp },
  { label: 'Webhook Events', to: '/admin/webhooks', icon: Webhook },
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

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isNavActive = (item) =>
    item.exact ? location.pathname === item.to : location.pathname.startsWith(item.to);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Unified Light SaaS Super Admin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 text-slate-900 flex flex-col justify-between transition-transform duration-200 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 shrink-0 shadow-sm ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto">
          <div className="flex items-center justify-between">
            <Link to="/admin" className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-[#2563EB] flex items-center justify-center shadow-sm">
                <ShieldCheck className="h-5 w-5 text-white" />
              </div>
              <div>
                <span className="text-base font-bold tracking-tight text-slate-900 block leading-none">
                  CloudForms
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-600 block mt-1">
                  Super Admin
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="space-y-1" aria-label="Super Admin Navigation">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    active
                      ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-200/80'
                      : 'text-slate-600 font-medium hover:text-slate-900 hover:bg-slate-100 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </span>
                  {active && <ChevronRight className="h-3.5 w-3.5 text-blue-600" />}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200 space-y-3 bg-slate-50/70">
          <Link
            to="/dashboard"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition shadow-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-slate-500" />
            <span>Creator Workspace</span>
          </Link>

          <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">{user?.name || 'Super Admin'}</p>
              <p className="text-[11px] text-slate-500 truncate">{user?.email || ''}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition shrink-0 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3.5">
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
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <div
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-1 gap-1"
                role="group"
                aria-label="Analytics Environment Scope"
              >
                {SCOPE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = scope === opt.value;
                  let activeClass = 'bg-blue-600 text-white shadow-xs';
                  if (active && opt.value === 'live') {
                    activeClass = 'bg-emerald-600 text-white shadow-xs';
                  } else if (active && opt.value === 'test') {
                    activeClass = 'bg-amber-600 text-white shadow-xs';
                  } else if (active && opt.value === 'all') {
                    activeClass = 'bg-slate-900 text-white shadow-xs';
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
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white'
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
              <div className="rounded-xl border border-slate-300 bg-slate-100 px-4 py-3 text-xs text-slate-800 flex items-start gap-2.5 shadow-xs">
                <AlertTriangle className="h-4 w-4 text-slate-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Audit Mode: All Data Combined (Live + Test + Synthetic + Unclassified)</p>
                  <p className="mt-0.5 text-slate-600">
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
