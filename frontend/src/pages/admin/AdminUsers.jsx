import React, { useEffect, useState } from 'react';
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
  AdminStatusBadge,
  AdminEnvironmentBadge,
  AdminPagination,
  AdminLoadingState,
  AdminErrorState,
  AdminEmptyState,
} from '../../components/admin/AdminShared';
import { adminService } from '../../services/adminService';
import { useAdminScope } from '../../context/AdminScopeContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

const AdminUsers = () => {
  const { scope, setAnalyticsMeta } = useAdminScope();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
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
      {/* Filters & Search */}
      <Card className="border-white/[0.08] bg-[#141D33] shadow-[0_1px_3px_rgba(16,24,40,0.04)] rounded-2xl">
        <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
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
              className="h-9 rounded-lg border border-white/[0.08] bg-[#141D33] px-3 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20"
              aria-label="Filter by plan"
            >
              <option value="all">All Plans</option>
              <option value="free">Free Plan</option>
              <option value="pro">Pro Subscribers</option>
            </select>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-lg border border-white/[0.08] bg-[#141D33] px-3 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20"
              aria-label="Filter by role"
            >
              <option value="all">All Roles</option>
              <option value="user">Standard Users</option>
              <option value="superadmin">Super Admins</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {loading && users.length === 0 ? (
        <AdminLoadingState label="Loading users..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => fetchUsers(page)} />
      ) : users.length === 0 ? (
        <AdminEmptyState
          icon={Users}
          title="No matching users found"
          description="Try adjusting your search query, plan/role filter, or analytics scope."
        />
      ) : (
        <Card className="border-white/[0.08] bg-[#141D33] shadow-[0_1px_3px_rgba(16,24,40,0.04)] rounded-2xl">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B1120] text-[#94A3B8] border-b border-white/[0.08]">
                  <tr>
                    <th className="py-3 px-3 font-semibold">User</th>
                    <th className="py-3 px-3 font-semibold">Environment</th>
                    <th className="py-3 px-3 font-semibold">Registered</th>
                    <th className="py-3 px-3 font-semibold">Current Plan</th>
                    <th className="py-3 px-3 font-semibold">Account / Sub</th>
                    <th className="py-3 px-3 font-semibold">Forms / Responses</th>
                    <th className="py-3 px-3 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.08]/70">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-[#0B1120]/80">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5 font-semibold text-white">
                          <span>{u.name}</span>
                          {u.role === 'superadmin' && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#14213D] text-[#20B8C5] border border-[#14213D]">
                              <Shield className="h-2.5 w-2.5" />
                              Super Admin
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#94A3B8]">{u.email}</div>
                      </td>
                      <td className="py-3 px-3">
                        <AdminEnvironmentBadge gatewayMode={u.gatewayMode} />
                      </td>
                      <td className="py-3 px-3 text-[#94A3B8]">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-3 font-semibold text-white">
                        {u.currentPlanName}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <AdminStatusBadge status={u.accountStatus} />
                          <AdminStatusBadge status={u.subscriptionStatus} />
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-white">
                          {u.formsCount ?? u.activeFormsCount ?? 0} forms ({u.publishedFormsCount ?? 0} pub)
                        </div>
                        <div className="text-[11px] text-[#94A3B8]">
                          {u.totalResponsesReceived ?? 0} responses Ã‚Â· {u.lifetimeFormsCreated ?? 0} lifetime
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right">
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

            <AdminPagination
              pagination={pagination}
              loading={loading}
              onPageChange={(nextPage) => {
                setPage(nextPage);
                fetchUsers(nextPage);
              }}
            />
          </CardContent>
        </Card>
      )}

      {/* User Detail Modal (Sanitized - Zero Passwords / Zero PAN / Zero Aadhaar) */}
      <Dialog open={Boolean(selectedUserId)} onOpenChange={() => setSelectedUserId(null)}>
        <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto rounded-xl p-6 bg-[#141D33] border-white/[0.08]">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white">
              User Account Details
            </DialogTitle>
            <DialogDescription className="text-xs text-[#94A3B8]">
              Read-only account overview, forms, response metadata, and scoped billing summary. Sensitive respondent answers and credentials are excluded.
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#94A3B8]">
              <Loader2 className="h-4 w-4 animate-spin text-[#635BDB]" />
              <span>Loading user details...</span>
            </div>
          ) : detailError ? (
            <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {detailError}
            </div>
          ) : detailData ? (
            <div className="space-y-4 text-xs">
              {detailData.scopeNotice && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>{detailData.scopeNotice}</span>
                </div>
              )}

              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="w-full justify-start overflow-x-auto bg-[#0B1120] border border-white/[0.08] p-1 rounded-xl">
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#0B1120] border border-white/[0.08]">
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-[#94A3B8]">Name &amp; Email</p>
                      <p className="font-bold text-white mt-0.5">{detailData.user.name}</p>
                      <p className="text-[#94A3B8]">{detailData.user.email}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-[#94A3B8]">Effective Plan &amp; Auth</p>
                      <p className="font-bold text-white mt-0.5">
                        {detailData.effectivePlan.planName} ({detailData.user.role})
                      </p>
                      <p className="text-[#94A3B8]">
                        Provider: {detailData.user.authProvider} Ã‚Â· Joined{' '}
                        {new Date(detailData.user.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-[#94A3B8]">Workspace Forms &amp; Responses</p>
                      <p className="font-semibold text-white mt-0.5 tabular-nums">
                        {detailData.usage.currentFormsInDb} active ({detailData.usage.publishedFormsCount ?? 0} published Ã‚Â· {detailData.usage.draftFormsCount ?? 0} draft)
                      </p>
                      <p className="text-[#94A3B8] mt-0.5 tabular-nums">
                        {detailData.usage.lifetimeFormsCreated} lifetime created Ã‚Â· {detailData.usage.totalResponsesReceived ?? 0} total responses
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-[#94A3B8]">Subscription Status</p>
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
                    <div className="py-8 text-center text-[#94A3B8] border border-white/[0.08] rounded-xl bg-[#0B1120]">
                      <FileText className="h-6 w-6 text-[#635BDB] mx-auto mb-1.5" />
                      <p>No forms recorded for this user in the current scope.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-[#0B1120] text-[#94A3B8] border-b border-white/[0.08]">
                          <tr>
                            <th className="py-2 px-3 font-semibold">Form Title</th>
                            <th className="py-2 px-3 font-semibold">Status</th>
                            <th className="py-2 px-3 font-semibold">Responses</th>
                            <th className="py-2 px-3 font-semibold">Created</th>
                            <th className="py-2 px-3 font-semibold text-right">Explorer</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.08]/70">
                          {detailData.forms.map((frm) => (
                            <tr key={frm.id} className="hover:bg-[#0B1120] transition-colors">
                              <td className="py-2 px-3 font-semibold text-white">{frm.title}</td>
                              <td className="py-2 px-3"><AdminStatusBadge status={frm.status} /></td>
                              <td className="py-2 px-3 font-semibold text-white tabular-nums">{frm.responseCount}</td>
                              <td className="py-2 px-3 text-[#94A3B8]">
                                {new Date(frm.createdAt).toLocaleDateString()}
                              </td>
                              <td className="py-2 px-3 text-right">
                                <Link
                                  to={`/admin/responses?formId=${frm.id}`}
                                  onClick={() => setSelectedUserId(null)}
                                  className="inline-flex items-center gap-1 text-[#635BDB] hover:text-[#4B42B8] font-semibold"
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
                    <div className="py-8 text-center text-[#94A3B8] border border-white/[0.08] rounded-xl bg-[#0B1120]">
                      <Inbox className="h-6 w-6 text-[#20B8C5] mx-auto mb-1.5" />
                      <p>No submissions received for this user&apos;s scoped forms yet.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-[#0B1120] text-[#94A3B8] border-b border-white/[0.08]">
                          <tr>
                            <th className="py-2 px-3 font-semibold">Response ID</th>
                            <th className="py-2 px-3 font-semibold">Form</th>
                            <th className="py-2 px-3 font-semibold">Submitted At</th>
                            <th className="py-2 px-3 font-semibold text-right">Inspect</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.08]/70">
                          {detailData.recentResponses.map((resp) => (
                            <tr key={resp.id} className="hover:bg-[#0B1120] transition-colors">
                              <td className="py-2 px-3 font-mono font-semibold text-white">#{resp.id}</td>
                              <td className="py-2 px-3 font-medium text-white">{resp.formTitle}</td>
                              <td className="py-2 px-3 text-[#94A3B8]">
                                {new Date(resp.submittedAt).toLocaleString()}
                              </td>
                              <td className="py-2 px-3 text-right">
                                <Link
                                  to={`/admin/responses?formId=${resp.formId}`}
                                  onClick={() => setSelectedUserId(null)}
                                  className="inline-flex items-center gap-1 text-[#635BDB] hover:text-[#4B42B8] font-semibold"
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
                    <p className="py-6 text-center text-[#94A3B8] border border-white/[0.08] rounded-xl bg-[#0B1120]">
                      No subscription records in this scope.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-[#0B1120] text-[#94A3B8] border-b border-white/[0.08]">
                          <tr>
                            <th className="py-2 px-3 font-semibold">Plan</th>
                            <th className="py-2 px-3 font-semibold">Method</th>
                            <th className="py-2 px-3 font-semibold">Effective Status</th>
                            <th className="py-2 px-3 font-semibold">Period End</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.08]/70">
                          {detailData.subscriptions.map((sub) => (
                            <tr key={sub.id} className="hover:bg-[#0B1120] transition-colors">
                              <td className="py-2 px-3 font-semibold text-white">{sub.planName}</td>
                              <td className="py-2 px-3"><AdminStatusBadge status={sub.billingMethod} /></td>
                              <td className="py-2 px-3"><AdminStatusBadge status={sub.effectiveStatus} /></td>
                              <td className="py-2 px-3 text-[#94A3B8]">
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
                    <p className="py-6 text-center text-[#94A3B8] border border-white/[0.08] rounded-xl bg-[#0B1120]">
                      No payment records in this scope.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-[#0B1120] text-[#94A3B8] border-b border-white/[0.08]">
                          <tr>
                            <th className="py-2 px-3 font-semibold">Receipt</th>
                            <th className="py-2 px-3 font-semibold">Plan</th>
                            <th className="py-2 px-3 font-semibold">Amount</th>
                            <th className="py-2 px-3 font-semibold">Status</th>
                            <th className="py-2 px-3 font-semibold">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.08]/70">
                          {detailData.payments.map((pay) => (
                            <tr key={pay.id} className="hover:bg-[#0B1120] transition-colors">
                              <td className="py-2 px-3 font-mono text-white">{pay.receiptNumber}</td>
                              <td className="py-2 px-3 text-white">{pay.planName}</td>
                              <td className="py-2 px-3 font-bold text-white tabular-nums">{pay.formattedAmount}</td>
                              <td className="py-2 px-3"><AdminStatusBadge status={pay.status} /></td>
                              <td className="py-2 px-3 text-[#94A3B8]">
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
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
};

export default AdminUsers;
