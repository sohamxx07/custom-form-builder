import React, { useEffect, useState } from 'react';
import { Search, Eye, Users, Loader2, Shield, RefreshCw } from 'lucide-react';
import AdminShell from '../../components/AdminShell';
import {
  AdminStatusBadge,
  AdminPagination,
  AdminLoadingState,
  AdminErrorState,
} from '../../components/admin/AdminShared';
import { adminService } from '../../services/adminService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

const AdminUsers = () => {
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

  const fetchUsers = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getUsers({
        page: targetPage,
        limit: 15,
        search: search.trim() || undefined,
        plan: planFilter,
        role: roleFilter,
      });
      setUsers(data?.users || []);
      setPagination(data?.pagination || { total: 0, page: targetPage, limit: 15, totalPages: 1 });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load user directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers(1);
    setPage(1);
  }, [planFilter, roleFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchUsers(1);
  };

  const openUserDetails = async (userId) => {
    setSelectedUserId(userId);
    setDetailData(null);
    setDetailError('');
    setDetailLoading(true);
    try {
      const data = await adminService.getUserDetails(userId);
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
      subtitle="Search accounts, review plan entitlements and usage, without exposing sensitive respondent data or credentials."
      actions={
        <Button variant="outline" size="sm" onClick={() => fetchUsers(page)} disabled={loading} className="h-9 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      }
    >
      {/* Filters & Search */}
      <Card className="border-[#E3DCFF] bg-white shadow-card">
        <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#8E8AB0] absolute left-3 top-1/2 -translate-y-1/2" />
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
              className="h-9 rounded-xl border border-[#DDD6FE] bg-white px-3 text-xs font-medium text-[#19164B]"
              aria-label="Filter by plan"
            >
              <option value="all">All Plans</option>
              <option value="free">Free Plan</option>
              <option value="pro">Pro Subscribers</option>
            </select>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-xl border border-[#DDD6FE] bg-white px-3 text-xs font-medium text-[#19164B]"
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
        <Card className="border-[#E3DCFF] bg-white shadow-card">
          <CardContent className="p-10 text-center space-y-2">
            <Users className="h-8 w-8 text-[#8E8AB0] mx-auto" />
            <p className="text-sm font-bold text-[#19164B]">No matching users found</p>
            <p className="text-xs text-[#5E5B85]">Try adjusting your search query or filters.</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-[#E3DCFF] bg-white shadow-card">
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="overflow-x-auto rounded-xl border border-[#E3DCFF]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9FF] text-[#5E5B85] border-b border-[#E3DCFF]">
                  <tr>
                    <th className="py-3 px-3 font-semibold">User</th>
                    <th className="py-3 px-3 font-semibold">Registered</th>
                    <th className="py-3 px-3 font-semibold">Current Plan</th>
                    <th className="py-3 px-3 font-semibold">Account Status</th>
                    <th className="py-3 px-3 font-semibold">Subscription</th>
                    <th className="py-3 px-3 font-semibold">Forms (Lifetime / Active)</th>
                    <th className="py-3 px-3 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EEFF]">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-[#FAF9FF]/70">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5 font-semibold text-[#19164B]">
                          <span>{u.name}</span>
                          {u.role === 'superadmin' && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#5428D8] text-white">
                              <Shield className="h-2.5 w-2.5" />
                              Super Admin
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#5E5B85]">{u.email}</div>
                      </td>
                      <td className="py-3 px-3 text-[#5E5B85]">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-3 font-semibold text-[#19164B]">
                        {u.currentPlanName}
                      </td>
                      <td className="py-3 px-3">
                        <AdminStatusBadge status={u.accountStatus} />
                      </td>
                      <td className="py-3 px-3">
                        <AdminStatusBadge status={u.subscriptionStatus} />
                      </td>
                      <td className="py-3 px-3 font-medium text-[#19164B]">
                        {u.lifetimeFormsCreated} / {u.activeFormsCount}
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
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-extrabold text-[#19164B]">
              User Account Details
            </DialogTitle>
            <DialogDescription className="text-xs text-[#5E5B85]">
              Read-only account overview, workspace usage, and billing summary. Sensitive respondent fields and credentials are excluded.
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#5E5B85]">
              <Loader2 className="h-4 w-4 animate-spin text-[#5428D8]" />
              <span>Loading user details...</span>
            </div>
          ) : detailError ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {detailError}
            </div>
          ) : detailData ? (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#FAF9FF] border border-[#E3DCFF]">
                <div>
                  <p className="text-[10px] font-bold uppercase text-[#5E5B85]">Name &amp; Email</p>
                  <p className="font-bold text-[#19164B] mt-0.5">{detailData.user.name}</p>
                  <p className="text-[#5E5B85]">{detailData.user.email}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-[#5E5B85]">Effective Plan &amp; Auth</p>
                  <p className="font-bold text-[#19164B] mt-0.5">
                    {detailData.effectivePlan.planName} ({detailData.user.role})
                  </p>
                  <p className="text-[#5E5B85]">
                    Provider: {detailData.user.authProvider} · Joined{' '}
                    {new Date(detailData.user.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-[#5E5B85]">Workspace Forms Usage</p>
                  <p className="font-semibold text-[#19164B] mt-0.5">
                    {detailData.usage.lifetimeFormsCreated} lifetime created · {detailData.usage.currentFormsInDb} active
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-[#5E5B85]">Subscription Status</p>
                  <div className="mt-1 flex items-center gap-2">
                    <AdminStatusBadge status={detailData.effectivePlan.subscriptionStatus} />
                    <AdminStatusBadge status={detailData.effectivePlan.billingMethod} />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-bold text-[#19164B]">Subscriptions ({detailData.subscriptions.length})</h3>
                {detailData.subscriptions.length === 0 ? (
                  <p className="text-[#5E5B85]">No subscription records.</p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[#E3DCFF]">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-[#FAF9FF] text-[#5E5B85] border-b border-[#E3DCFF]">
                        <tr>
                          <th className="py-2 px-3 font-semibold">Plan</th>
                          <th className="py-2 px-3 font-semibold">Method</th>
                          <th className="py-2 px-3 font-semibold">Effective Status</th>
                          <th className="py-2 px-3 font-semibold">Period End</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1EEFF]">
                        {detailData.subscriptions.map((sub) => (
                          <tr key={sub.id}>
                            <td className="py-2 px-3 font-semibold text-[#19164B]">{sub.planName}</td>
                            <td className="py-2 px-3"><AdminStatusBadge status={sub.billingMethod} /></td>
                            <td className="py-2 px-3"><AdminStatusBadge status={sub.effectiveStatus} /></td>
                            <td className="py-2 px-3 text-[#5E5B85]">
                              {sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString() : 'Lifetime'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="font-bold text-[#19164B]">Payments ({detailData.payments.length})</h3>
                {detailData.payments.length === 0 ? (
                  <p className="text-[#5E5B85]">No payment records.</p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[#E3DCFF]">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-[#FAF9FF] text-[#5E5B85] border-b border-[#E3DCFF]">
                        <tr>
                          <th className="py-2 px-3 font-semibold">Receipt</th>
                          <th className="py-2 px-3 font-semibold">Plan</th>
                          <th className="py-2 px-3 font-semibold">Amount</th>
                          <th className="py-2 px-3 font-semibold">Status</th>
                          <th className="py-2 px-3 font-semibold">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1EEFF]">
                        {detailData.payments.map((pay) => (
                          <tr key={pay.id}>
                            <td className="py-2 px-3 font-mono text-[#19164B]">{pay.receiptNumber}</td>
                            <td className="py-2 px-3 text-[#19164B]">{pay.planName}</td>
                            <td className="py-2 px-3 font-bold text-[#19164B]">{pay.formattedAmount}</td>
                            <td className="py-2 px-3"><AdminStatusBadge status={pay.status} /></td>
                            <td className="py-2 px-3 text-[#5E5B85]">
                              {new Date(pay.createdAt).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
};

export default AdminUsers;
