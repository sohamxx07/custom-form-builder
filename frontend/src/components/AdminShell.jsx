import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  Repeat,
  CreditCard,
  TrendingUp,
  Webhook,
  LogOut,
  Menu,
  X,
  ArrowLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';

const ADMIN_NAV_ITEMS = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, exact: true },
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'Subscriptions', to: '/admin/subscriptions', icon: Repeat },
  { label: 'Payments', to: '/admin/payments', icon: CreditCard },
  { label: 'Revenue', to: '/admin/revenue', icon: TrendingUp },
  { label: 'Webhook Events', to: '/admin/webhooks', icon: Webhook },
];

const AdminShell = ({ title, subtitle, actions = null, children }) => {
  const { user, logout } = useAuth();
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
    <div className="min-h-screen bg-[#F1EEFF] flex flex-col lg:flex-row">
      {/* Dedicated Super Admin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#191247] text-white flex flex-col justify-between transition-transform duration-200 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 shrink-0 shadow-2xl shadow-[#191247]/35 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto">
          <div className="flex items-center justify-between">
            <Link to="/admin" className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#5428D8] to-[#3978E8] flex items-center justify-center shadow-md border border-white/15">
                <ShieldCheck className="h-5 w-5 text-white" />
              </div>
              <div>
                <span className="text-base font-extrabold tracking-tight block leading-none">
                  CloudForms
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300 block mt-1">
                  Super Admin
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-indigo-200 hover:bg-white/10"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="space-y-1.5" aria-label="Super Admin Navigation">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? 'bg-gradient-to-r from-[#5428D8] to-[#3978E8] text-white font-semibold shadow-lg shadow-[#5428D8]/30'
                      : 'text-indigo-100/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {active && <ChevronRight className="h-3.5 w-3.5 opacity-80" />}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-2.5 bg-[#140E3B]">
          <Link
            to="/dashboard"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-indigo-100 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Creator Workspace</span>
          </Link>

          <div className="flex items-center justify-between gap-2 px-1 pt-1">
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{user?.name || 'Super Admin'}</p>
              <p className="text-[10px] text-indigo-300 truncate">{user?.email || ''}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-lg text-indigo-200 hover:text-white hover:bg-white/10 transition shrink-0 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E3DCFF] px-4 sm:px-6 lg:px-8 py-3.5">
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
                <h1 className="text-lg sm:text-xl font-extrabold text-[#19164B] tracking-tight">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-[#5E5B85] mt-0.5">{subtitle}</p>
                )}
              </div>
            </div>
            {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-[1440px] mx-auto space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
};

export default AdminShell;
