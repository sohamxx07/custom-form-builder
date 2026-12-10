import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Eye,
  Users,
  Loader2,
  Shield,
  RefreshCw,
  AlertTriangle,
  FileText,
  Inbox,
  ArrowUpRight,
} from 'lucide-react';
import AdminShell from '../../components/AdminShell';
import {
  AdminPageHeader,
  AdminPanel,
  AdminStatusBadge,
  AdminEnvironmentBadge,
  AdminPagination,
  AdminLoadingState,
  AdminErrorState,
  AdminEmptyState,
  AdminDetailPanel,
} from '../../components/admin/AdminShared';
import { adminService } from '../../services/adminService';
import { useAdminScope } from '../../context/AdminScopeContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

const AdminUsers = () => {
  const { scope, setAnalyticsMeta } = useAdminScope();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  const [selectedUserId, setSelectedUserId] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [activeTab, setActiveTab] = useState('profile');

  const fetchUsers = async (targetPage = page, targetScope = scope) => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getUsers({
        scope: targetScope,
        page: targetPage,
        limit: 15,
        search: search.trim() || undefined,
        plan: planFilter,
        role: roleFilter,
      });
      setUsers(data?.users || []);
      setPagination(data?.pagination || { total: 0, page: targetPage, limit: 15, totalPages: 1 });
      if (data?.analyticsMeta) {
        setAnalyticsMeta(data.analyticsMeta);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load user directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers(1, scope);
    setPage(1);
  }, [planFilter, roleFilter, scope]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchUsers(1, scope);
  };

  const sortedUsers = useMemo(() => {
    if (sortBy === 'name') {
      return [...users].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    }
    if (sortBy === 'forms') {
      return [...users].sort(
        (a, b) => Number(b.formsCount ?? b.activeFormsCount ?? 0) - Number(a.formsCount ?? a.activeFormsCount ?? 0)
      );
    }
    if (sortBy === 'responses') {
      return [...users].sort(
        (a, b) => Number(b.totalResponsesReceived ?? 0) - Number(a.totalResponsesReceived ?? 0)
      );
    }
    return users;
  }, [users, sortBy]);

  const openUserDetails = async (userId) => {
    setSelectedUserId(userId);
    setActiveTab('profile');
    setDetailData(null);
    setDetailError('');
    setDetailLoading(true);
    try {
      const data = await adminService.getUserDetails(userId, { scope });
      setDetailData(data);
    } catch (err) {
      setDetailError(err.response?.data?.message || 'Failed to load user details.');
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <AdminShell
      title="User Management"
      subtitle="Search accounts, review plan entitlements, forms, and billing history without exposing sensitive respondent data."
      actions={
        <Button variant="outline" size="sm" onClick={() => fetchUsers(page)} disabled={loading} className="h-9 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      }
    >
      <div className="space-y-5">
        <AdminPageHeader
          badge="Admin Console · Directory"
          title="Registered Users"
          description="Inspect user accounts, role assignments, plan entitlements, form activity, and scoped billing records."
          scopeNotice={
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#1B293B] border border-[#29374A] text-[11px] font-mono font-semibold text-[#F4F7FB]">
              {pagination.total} Total Accounts
            </span>
          }
        />

        {/* Search & Filters */}
        <div className="rounded-xl border border-[#29374A] bg-[#151F30] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#9AA9BC] absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by user name or email..."
                className="pl-9 h-9 text-xs"
              />
            </div>
            <Button type="submit" size="sm" className="h-9 text-xs">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
              className="h-9 rounded-lg border border-[#29374A] bg-[#0B1220] px-3 text-xs font-medium text-[#F4F7FB] focus:outline-none focus:border-[#6D9EFF]"
              aria-label="Filter by plan"
            >
              <option value="all">All Plans</option>
              <option value="free">Free Plan</option>
              <option value="pro">Pro Subscribers</option>
            </select>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-lg border border-[#29374A] bg-[#0B1220] px-3 text-xs font-medium text-[#F4F7FB] focus:outline-none focus:border-[#6D9EFF]"
              aria-label="Filter by role"
            >
              <option value="all">All Roles</option>
              <option value="user">Standard Users</option>
              <option value="superadmin">Super Admins</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-9 rounded-lg border border-[#29374A] bg-[#0B1220] px-3 text-xs font-medium text-[#F4F7FB] focus:outline-none focus:border-[#6D9EFF]"
              aria-label="Sort users"
            >
              <option value="newest">Sort: Server Order</option>
              <option value="name">Sort: Name (A–Z)</option>
              <option value="forms">Sort: Most Forms</option>
              <option value="responses">Sort: Most Responses</option>
            </select>
          </div>
        </div>

        {loading && users.length === 0 ? (
          <AdminLoadingState label="Loading users..." />
        ) : error ? (
          <AdminErrorState message={error} onRetry={() => fetchUsers(page)} />
        ) : sortedUsers.length === 0 ? (
          <AdminEmptyState
            icon={Users}
            title="No matching users found"
            description="Try adjusting your search query, plan/role filter, or analytics scope."
          />
        ) : (
          <AdminPanel contentClassName="p-4 sm:p-5 space-y-4">
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto rounded-xl border border-[#29374A]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B1220] text-[#9AA9BC] border-b border-[#29374A]">
                  <tr>
                    <th className="py-3 px-3.5 font-semibold">User</th>
                    <th className="py-3 px-3.5 font-semibold">Environment</th>
                    <th className="py-3 px-3.5 font-semibold">Registered</th>
                    <th className="py-3 px-3.5 font-semibold">Current Plan</th>
                    <th className="py-3 px-3.5 font-semibold">Account / Sub</th>
                    <th className="py-3 px-3.5 font-semibold">Forms / Responses</th>
                    <th className="py-3 px-3.5 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#29374A]">
                  {sortedUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-[#1B293B]/60 transition-colors duration-micro">
                      <td className="py-3 px-3.5">
                        <div className="flex items-center gap-1.5 font-semibold text-[#F4F7FB]">
                          <span>{u.name}</span>
                          {u.role === 'superadmin' && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#6D9EFF]/15 text-[#6D9EFF] border border-[#6D9EFF]/30">
                              <Shield className="h-2.5 w-2.5" />
                              Super Admin
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#9AA9BC]">{u.email}</div>
                      </td>
                      <td className="py-3 px-3.5">
                        <AdminEnvironmentBadge gatewayMode={u.gatewayMode} />
                      </td>
                      <td className="py-3 px-3.5 text-[#9AA9BC]">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-3.5 font-semibold text-[#F4F7FB]">
                        {u.currentPlanName}
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <AdminStatusBadge status={u.accountStatus} />
                          <AdminStatusBadge status={u.subscriptionStatus} />
                        </div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-mono font-semibold text-[#F4F7FB]">
                          {u.formsCount ?? u.activeFormsCount ?? 0} forms ({u.publishedFormsCount ?? 0} pub)
                        </div>
                        <div className="text-[11px] text-[#9AA9BC]">
                          {u.totalResponsesReceived ?? 0} responses · {u.lifetimeFormsCreated ?? 0} lifetime
                        </div>
                      </td>
                      <td className="py-3 px-3.5 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openUserDetails(u.id)}
                          className="h-7 px-2.5 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {sortedUsers.map((u) => (
                <div
                  key={u.id}
                  className="rounded-xl border border-[#29374A] bg-[#0B1220]/70 p-4 space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap font-semibold text-[#F4F7FB]">
                        <span className="truncate">{u.name}</span>
                        {u.role === 'superadmin' && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#6D9EFF]/15 text-[#6D9EFF] border border-[#6D9EFF]/30">
                            <Shield className="h-2.5 w-2.5" />
                            Super Admin
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#9AA9BC] truncate">{u.email}</p>
                    </div>
                    <AdminEnvironmentBadge gatewayMode={u.gatewayMode} />
                  </div>

                  <div className="flex items-center flex-wrap gap-1.5">
                    <span className="font-semibold text-[#F4F7FB] mr-1">{u.currentPlanName}</span>
                    <AdminStatusBadge status={u.accountStatus} />
                    <AdminStatusBadge status={u.subscriptionStatus} />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#29374A]">
                    <span className="text-[11px] text-[#9AA9BC]">
                      {u.formsCount ?? u.activeFormsCount ?? 0} forms · {u.totalResponsesReceived ?? 0} resps
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openUserDetails(u.id)}
                      className="h-7 px-2.5 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5 mr-1" />
                      View
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <AdminPagination
              pagination={pagination}
              loading={loading}
              onPageChange={(nextPage) => {
                setPage(nextPage);
                fetchUsers(nextPage);
              }}
            />
          </AdminPanel>
        )}
      </div>

      {/* User Detail Slide-Over Panel (Sanitized - Zero Passwords / Zero PAN / Zero Aadhaar) */}
      <AdminDetailPanel
        open={Boolean(selectedUserId)}
        onClose={() => setSelectedUserId(null)}
        title={detailData?.user?.name ? `${detailData.user.name} — Account Inspector` : 'User Account Details'}
        subtitle="Read-only account overview, forms, response metadata, and scoped billing summary. Sensitive respondent answers and credentials are excluded."
        badge={
          detailData?.user?.role === 'superadmin' ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#6D9EFF]/15 text-[#6D9EFF] border border-[#6D9EFF]/30">
              <Shield className="h-2.5 w-2.5" />
              Super Admin
            </span>
          ) : null
        }
      >
        {detailLoading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#9AA9BC]">
            <Loader2 className="h-4 w-4 animate-spin text-[#6D9EFF]" />
            <span>Loading user details...</span>
          </div>
        ) : detailError ? (
          <div className="p-4 rounded-xl bg-[#EF747B]/10 border border-[#EF747B]/30 text-xs text-[#EF747B]">
            {detailError}
          </div>
        ) : detailData ? (
          <div className="space-y-4 text-xs">
            {detailData.scopeNotice && (
              <div className="p-3 rounded-xl bg-[#E9B45B]/10 border border-[#E9B45B]/30 text-[#F4F7FB] flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-[#E9B45B] shrink-0 mt-0.5" />
                <span className="text-[#9AA9BC]">{detailData.scopeNotice}</span>
              </div>
            )}

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="w-full justify-start overflow-x-auto bg-[#0B1220] border border-[#29374A] p-1 rounded-xl">
                <TabsTrigger value="profile" className="text-xs">Profile</TabsTrigger>
                <TabsTrigger value="forms" className="text-xs">
                  Forms ({detailData.forms?.length ?? 0})
                </TabsTrigger>
                <TabsTrigger value="responses" className="text-xs">
                  Responses ({detailData.recentResponses?.length ?? 0})
                </TabsTrigger>
                <TabsTrigger value="subscriptions" className="text-xs">
                  Subscriptions ({detailData.subscriptions?.length ?? 0})
                </TabsTrigger>
                <TabsTrigger value="payments" className="text-xs">
                  Payments ({detailData.payments?.length ?? 0})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="profile" className="pt-3 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#0B1220] border border-[#29374A]">
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-[#9AA9BC]">Name &amp; Email</p>
                    <p className="font-bold text-[#F4F7FB] mt-0.5">{detailData.user.name}</p>
                    <p className="text-[#9AA9BC]">{detailData.user.email}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-[#9AA9BC]">Effective Plan &amp; Auth</p>
                    <p className="font-bold text-[#F4F7FB] mt-0.5">
                      {detailData.effectivePlan.planName} ({detailData.user.role})
                    </p>
                    <p className="text-[#9AA9BC]">
                      Provider: {detailData.user.authProvider} · Joined{' '}
                      {new Date(detailData.user.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-[#9AA9BC]">Workspace Forms &amp; Responses</p>
                    <p className="font-semibold text-[#F4F7FB] mt-0.5 tabular-nums">
                      {detailData.usage.currentFormsInDb} active ({detailData.usage.publishedFormsCount ?? 0} published · {detailData.usage.draftFormsCount ?? 0} draft)
                    </p>
                    <p className="text-[#9AA9BC] mt-0.5 tabular-nums">
                      {detailData.usage.lifetimeFormsCreated} lifetime created · {detailData.usage.totalResponsesReceived ?? 0} total responses
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-[#9AA9BC]">Subscription Status</p>
                    <div className="mt-1 flex items-center flex-wrap gap-2">
                      <AdminStatusBadge status={detailData.effectivePlan.subscriptionStatus} />
                      <AdminStatusBadge status={detailData.effectivePlan.billingMethod} />
                      <AdminEnvironmentBadge gatewayMode={detailData.user.gatewayMode} />
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="forms" className="pt-3">
                {(!detailData.forms || detailData.forms.length === 0) ? (
                  <div className="py-8 text-center text-[#9AA9BC] border border-[#29374A] rounded-xl bg-[#0B1220]">
                    <FileText className="h-6 w-6 text-[#6D9EFF] mx-auto mb-1.5" />
                    <p>No forms recorded for this user in the current scope.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[#29374A]">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-[#0B1220] text-[#9AA9BC] border-b border-[#29374A]">
                        <tr>
                          <th className="py-2 px-3 font-semibold">Form Title</th>
                          <th className="py-2 px-3 font-semibold">Status</th>
                          <th className="py-2 px-3 font-semibold">Responses</th>
                          <th className="py-2 px-3 font-semibold">Created</th>
                          <th className="py-2 px-3 font-semibold text-right">Explorer</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#29374A]">
                        {detailData.forms.map((frm) => (
                          <tr key={frm.id} className="hover:bg-[#1B293B]/60 transition-colors">
                            <td className="py-2 px-3 font-semibold text-[#F4F7FB]">{frm.title}</td>
                            <td className="py-2 px-3"><AdminStatusBadge status={frm.status} /></td>
                            <td className="py-2 px-3 font-mono font-semibold text-[#F4F7FB] tabular-nums">{frm.responseCount}</td>
                            <td className="py-2 px-3 text-[#9AA9BC]">
                              {new Date(frm.createdAt).toLocaleDateString()}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <Link
                                to={`/admin/responses?formId=${frm.id}`}
                                onClick={() => setSelectedUserId(null)}
                                className="inline-flex items-center gap-1 text-[#6D9EFF] hover:text-[#45CDBB] font-semibold"
                              >
                                <span>Responses</span>
                                <ArrowUpRight className="h-3 w-3" />
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="responses" className="pt-3">
                {(!detailData.recentResponses || detailData.recentResponses.length === 0) ? (
                  <div className="py-8 text-center text-[#9AA9BC] border border-[#29374A] rounded-xl bg-[#0B1220]">
                    <Inbox className="h-6 w-6 text-[#45CDBB] mx-auto mb-1.5" />
                    <p>No submissions received for this user&apos;s scoped forms yet.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[#29374A]">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-[#0B1220] text-[#9AA9BC] border-b border-[#29374A]">
                        <tr>
                          <th className="py-2 px-3 font-semibold">Response ID</th>
                          <th className="py-2 px-3 font-semibold">Form</th>
                          <th className="py-2 px-3 font-semibold">Submitted At</th>
                          <th className="py-2 px-3 font-semibold text-right">Inspect</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#29374A]">
                        {detailData.recentResponses.map((resp) => (
                          <tr key={resp.id} className="hover:bg-[#1B293B]/60 transition-colors">
                            <td className="py-2 px-3 font-mono font-semibold text-[#F4F7FB]">#{resp.id}</td>
                            <td className="py-2 px-3 font-medium text-[#F4F7FB]">{resp.formTitle}</td>
                            <td className="py-2 px-3 text-[#9AA9BC]">
                              {new Date(resp.submittedAt).toLocaleString()}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <Link
                                to={`/admin/responses?formId=${resp.formId}`}
                                onClick={() => setSelectedUserId(null)}
                                className="inline-flex items-center gap-1 text-[#6D9EFF] hover:text-[#45CDBB] font-semibold"
                              >
                                <span>Open</span>
                                <ArrowUpRight className="h-3 w-3" />
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="subscriptions" className="pt-3">
                {detailData.subscriptions.length === 0 ? (
                  <p className="py-6 text-center text-[#9AA9BC] border border-[#29374A] rounded-xl bg-[#0B1220]">
                    No subscription records in this scope.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[#29374A]">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-[#0B1220] text-[#9AA9BC] border-b border-[#29374A]">
                        <tr>
                          <th className="py-2 px-3 font-semibold">Plan</th>
                          <th className="py-2 px-3 font-semibold">Method</th>
                          <th className="py-2 px-3 font-semibold">Effective Status</th>
                          <th className="py-2 px-3 font-semibold">Period End</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#29374A]">
                        {detailData.subscriptions.map((sub) => (
                          <tr key={sub.id} className="hover:bg-[#1B293B]/60 transition-colors">
                            <td className="py-2 px-3 font-semibold text-[#F4F7FB]">{sub.planName}</td>
                            <td className="py-2 px-3"><AdminStatusBadge status={sub.billingMethod} /></td>
                            <td className="py-2 px-3"><AdminStatusBadge status={sub.effectiveStatus} /></td>
                            <td className="py-2 px-3 text-[#9AA9BC]">
                              {sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString() : 'Lifetime'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="payments" className="pt-3">
                {detailData.payments.length === 0 ? (
                  <p className="py-6 text-center text-[#9AA9BC] border border-[#29374A] rounded-xl bg-[#0B1220]">
                    No payment records in this scope.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[#29374A]">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-[#0B1220] text-[#9AA9BC] border-b border-[#29374A]">
                        <tr>
                          <th className="py-2 px-3 font-semibold">Receipt</th>
                          <th className="py-2 px-3 font-semibold">Plan</th>
                          <th className="py-2 px-3 font-semibold">Amount</th>
                          <th className="py-2 px-3 font-semibold">Status</th>
                          <th className="py-2 px-3 font-semibold">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#29374A]">
                        {detailData.payments.map((pay) => (
                          <tr key={pay.id} className="hover:bg-[#1B293B]/60 transition-colors">
                            <td className="py-2 px-3 font-mono text-[#F4F7FB]">{pay.receiptNumber}</td>
                            <td className="py-2 px-3 text-[#F4F7FB]">{pay.planName}</td>
                            <td className="py-2 px-3 font-mono font-bold text-[#F4F7FB] tabular-nums">{pay.formattedAmount}</td>
                            <td className="py-2 px-3"><AdminStatusBadge status={pay.status} /></td>
                            <td className="py-2 px-3 text-[#9AA9BC]">
                              {new Date(pay.createdAt).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        ) : null}
      </AdminDetailPanel>
    </AdminShell>
  );
};

export default AdminUsers;
