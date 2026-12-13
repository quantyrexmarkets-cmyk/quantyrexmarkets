import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import {
  Users,
  ShieldCheck,
  ArrowDownLeft,
  ArrowUpRight,
  Search,
  RefreshCw,
  Sliders,
  DollarSign,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  XCircle,
  ExternalLink,
  ChevronRight,
  Filter,
  Sparkles,
  Award,
  Wallet
} from 'lucide-react';
import AdminUserModal from '../components/admin/AdminUserModal';
import {
  AdminKYCView,
  AdminDepositsView,
  AdminWithdrawalsView,
  getDisplayName
} from '../components/admin/AdminActionViews';

const API_BASE = import.meta.env.VITE_API_URL || 'https://quantyrexmarkets-backend.vercel.app/api';

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'kyc' | 'deposits' | 'withdrawals'
  const [users, setUsers] = useState([]);
  const [kycQueue, setKycQueue] = useState([]);
  const [depositsQueue, setDepositsQueue] = useState([]);
  const [withdrawalsQueue, setWithdrawalsQueue] = useState([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalBalance: 0,
    totalDeposited: 0,
    pendingKYC: 0,
    pendingDeposits: 0,
    pendingWithdrawals: 0
  });

  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [kycFilter, setKycFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [alertMsg, setAlertMsg] = useState(null);

  const getAuthHeader = () => {
    const token = localStorage.getItem('token') || localStorage.getItem('adminToken');
    return {
      headers: {
        Authorization: `Bearer ${token}`
      }
    };
  };

  const showAlert = (message, type = 'success') => {
    setAlertMsg({ message, type });
    setTimeout(() => setAlertMsg(null), 4500);
  };

  // Fetch all Admin Data
  const fetchAllData = async () => {
    setLoading(true);
    try {
      const config = getAuthHeader();

      // 1. Fetch Users
      const usersRes = await axios.get(`${API_BASE}/admin/users`, config).catch(() => ({ data: [] }));
      const userList = Array.isArray(usersRes.data)
        ? usersRes.data
        : (usersRes.data.users || []);
      setUsers(userList);

      // 2. Fetch KYC Submissions
      const kycRes = await axios.get(`${API_BASE}/admin/kyc-pending`, config).catch(() => ({ data: [] }));
      const kycData = Array.isArray(kycRes.data) ? kycRes.data : (kycRes.data.submissions || []);
      setKycQueue(kycData);

      // 3. Fetch Pending Deposits
      const depRes = await axios.get(`${API_BASE}/admin/deposits/pending`, config).catch(() => ({ data: [] }));
      const depData = Array.isArray(depRes.data) ? depRes.data : (depRes.data.deposits || []);
      setDepositsQueue(depData);

      // 4. Fetch Pending Withdrawals
      const withRes = await axios.get(`${API_BASE}/admin/withdrawals/pending`, config).catch(() => ({ data: [] }));
      const withData = Array.isArray(withRes.data) ? withRes.data : (withRes.data.withdrawals || []);
      setWithdrawalsQueue(withData);

      // Calculate Stats
      const totalBal = userList.reduce((acc, u) => acc + Number(u.balance || 0), 0);
      const totalDep = userList.reduce((acc, u) => acc + Number(u.totalDeposited || 0), 0);

      setStats({
        totalUsers: userList.length,
        totalBalance: totalBal,
        totalDeposited: totalDep,
        pendingKYC: kycData.length,
        pendingDeposits: depData.length,
        pendingWithdrawals: withData.length
      });
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const name = getDisplayName(u).toLowerCase();
      const email = (u.email || '').toLowerCase();
      const term = searchTerm.toLowerCase();
      const matchesSearch = name.includes(term) || email.includes(term);

      if (kycFilter === 'all') return matchesSearch;
      if (kycFilter === 'approved') return matchesSearch && u.kycStatus === 'approved';
      if (kycFilter === 'submitted' || kycFilter === 'pending') {
        return matchesSearch && (u.kycStatus === 'submitted' || u.kycStatus === 'pending');
      }
      if (kycFilter === 'rejected') return matchesSearch && u.kycStatus === 'rejected';
      return matchesSearch;
    });
  }, [users, searchTerm, kycFilter]);

  // Handlers for KYC
  const handleApproveKYC = async (userId) => {
    setLoading(true);
    try {
      await axios.post(`${API_BASE}/admin/kyc/${userId}/approve`, {}, getAuthHeader());
      showAlert('KYC approved successfully! Trader account is now verified.');
      await fetchAllData();
    } catch (err) {
      showAlert(err.response?.data?.message || 'Failed to approve KYC', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRejectKYC = async (userId, reason) => {
    setLoading(true);
    try {
      await axios.post(`${API_BASE}/admin/kyc/${userId}/reject`, { reason }, getAuthHeader());
      showAlert('KYC rejected and notification recorded.');
      await fetchAllData();
    } catch (err) {
      showAlert(err.response?.data?.message || 'Failed to reject KYC', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Handlers for Deposits
  const handleApproveDeposit = async (id) => {
    setLoading(true);
    try {
      await axios.post(`${API_BASE}/admin/deposits/${id}/approve`, {}, getAuthHeader());
      showAlert('Deposit approved and credited to trader wallet.');
      await fetchAllData();
    } catch (err) {
      showAlert(err.response?.data?.message || 'Failed to approve deposit', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRejectDeposit = async (id) => {
    setLoading(true);
    try {
      await axios.post(`${API_BASE}/admin/deposits/${id}/reject`, {}, getAuthHeader());
      showAlert('Deposit request rejected.');
      await fetchAllData();
    } catch (err) {
      showAlert(err.response?.data?.message || 'Failed to reject deposit', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Handlers for Withdrawals
  const handleApproveWithdrawal = async (id) => {
    setLoading(true);
    try {
      await axios.post(`${API_BASE}/admin/withdrawals/${id}/approve`, {}, getAuthHeader());
      showAlert('Withdrawal approved and marked as dispatched.');
      await fetchAllData();
    } catch (err) {
      showAlert(err.response?.data?.message || 'Failed to approve withdrawal', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRejectWithdrawal = async (id) => {
    setLoading(true);
    try {
      await axios.post(`${API_BASE}/admin/withdrawals/${id}/reject`, {}, getAuthHeader());
      showAlert('Withdrawal request rejected.');
      await fetchAllData();
    } catch (err) {
      showAlert(err.response?.data?.message || 'Failed to reject withdrawal', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 font-sans pb-16">
      {/* Toast Alert Notification */}
      {alertMsg && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-3 rounded-xl border shadow-2xl backdrop-blur-xl animate-fadeIn ${
            alertMsg.type === 'error'
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
          }`}
        >
          {alertMsg.type === 'error' ? (
            <XCircle className="w-5 h-5 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          )}
          <span className="text-sm font-medium">{alertMsg.message}</span>
        </div>
      )}

      {/* Top Banner / Navigation */}
      <header className="sticky top-0 z-30 bg-[#0a0f1d]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-600/30">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Quantyrex Executive Control
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  Master
                </span>
              </h1>
              <p className="text-xs text-slate-400">Institutional Platform Administration & Risk Management</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchAllData}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
              Refresh Data
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-8 space-y-8">
        {/* KPI Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-lg relative overflow-hidden group hover:border-slate-700 transition">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Traders</span>
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-white">{stats.totalUsers}</div>
            <p className="text-xs text-slate-500 mt-1">Active client portfolio accounts</p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-lg relative overflow-hidden group hover:border-slate-700 transition">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Portfolio Balance</span>
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-emerald-400">
              ${stats.totalBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-slate-500 mt-1">Current assets under management</p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-lg relative overflow-hidden group hover:border-slate-700 transition">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Deposited</span>
              <div className="p-2 rounded-xl bg-violet-500/10 text-violet-400">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-white">
              ${stats.totalDeposited.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-slate-500 mt-1">Lifetime capital deposited</p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-lg relative overflow-hidden group hover:border-slate-700 transition">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Action Queue</span>
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                <AlertCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-amber-400">
              {stats.pendingKYC + stats.pendingDeposits + stats.pendingWithdrawals}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {stats.pendingKYC} KYC &bull; {stats.pendingDeposits} Dep &bull; {stats.pendingWithdrawals} Wd
            </p>
          </div>
        </div>

        {/* Tab Navigation Navigation Bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-xs tracking-wide transition ${
              activeTab === 'users'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/80'
            }`}
          >
            <Users className="w-4 h-4" />
            Traders Directory ({users.length})
          </button>

          <button
            onClick={() => setActiveTab('kyc')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-xs tracking-wide transition relative ${
              activeTab === 'kyc'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/80'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            KYC Queue
            {kycQueue.length > 0 && (
              <span className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950">
                {kycQueue.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('deposits')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-xs tracking-wide transition relative ${
              activeTab === 'deposits'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/80'
            }`}
          >
            <ArrowDownLeft className="w-4 h-4" />
            Deposits
            {depositsQueue.length > 0 && (
              <span className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-slate-950">
                {depositsQueue.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('withdrawals')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-xs tracking-wide transition relative ${
              activeTab === 'withdrawals'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/80'
            }`}
          >
            <ArrowUpRight className="w-4 h-4" />
            Withdrawals
            {withdrawalsQueue.length > 0 && (
              <span className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                {withdrawalsQueue.length}
              </span>
            )}
          </button>
        </div>

        {/* Tab View: 1. TRADERS DIRECTORY */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            {/* Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 border border-slate-800/80 p-3 rounded-2xl">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search trader by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Filter className="w-4 h-4 text-slate-400" />
                <select
                  value={kycFilter}
                  onChange={(e) => setKycFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-xs rounded-xl px-3 py-2 text-slate-300 focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All KYC Statuses</option>
                  <option value="approved">Approved Only</option>
                  <option value="submitted">Pending / Submitted</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>

            {/* Users Table */}
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4">Trader Name</th>
                      <th className="py-3.5 px-4">Balance</th>
                      <th className="py-3.5 px-4">Deposited</th>
                      <th className="py-3.5 px-4">KYC Status</th>
                      <th className="py-3.5 px-4">Plan / Tier</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="text-center py-12 text-slate-500">
                          No traders found matching your criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => {
                        const fullName = getDisplayName(u);
                        const isPro = u.subscription?.plan === 'pro' || u.isPro;

                        return (
                          <tr
                            key={u._id}
                            className="hover:bg-slate-800/30 transition group"
                          >
                            {/* Trader Info */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white font-bold text-xs shrink-0 overflow-hidden shadow">
                                  {u.avatar ? (
                                    <img src={u.avatar} alt={fullName} className="w-full h-full object-cover" />
                                  ) : (
                                    fullName.charAt(0).toUpperCase()
                                  )}
                                </div>
                                <div>
                                  <div className="font-semibold text-white group-hover:text-indigo-300 transition flex items-center gap-1.5">
                                    {fullName}
                                    {isPro && (
                                      <span className="p-0.5 rounded bg-indigo-500/20 text-indigo-400 text-[10px]" title="Quantyrex Pro">
                                        <Award className="w-3 h-3" />
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-400">{u.email}</div>
                                </div>
                              </div>
                            </td>

                            {/* Balance */}
                            <td className="py-3.5 px-4 font-semibold text-emerald-400 font-mono">
                              ${Number(u.balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>

                            {/* Total Deposited */}
                            <td className="py-3.5 px-4 text-slate-300 font-mono">
                              ${Number(u.totalDeposited || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>

                            {/* KYC Status Badge */}
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                                  u.kycStatus === 'approved'
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : u.kycStatus === 'rejected'
                                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                    : u.kycStatus === 'submitted' || u.kycStatus === 'pending'
                                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                                }`}
                              >
                                {u.kycStatus || 'unverified'}
                              </span>
                            </td>

                            {/* Plan / Tier */}
                            <td className="py-3.5 px-4">
                              {isPro ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-400">
                                  <Sparkles className="w-3 h-3" /> Pro Active
                                </span>
                              ) : (
                                <span className="text-[11px] text-slate-400">Standard</span>
                              )}
                            </td>

                            {/* Actions */}
                            <td className="py-3.5 px-4 text-right">
                              <button
                                onClick={() => {
                                  setSelectedUser(u);
                                  setModalOpen(true);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white text-xs font-semibold transition border border-slate-700/80 hover:border-indigo-500"
                              >
                                Manage
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab View: 2. KYC QUEUE */}
        {activeTab === 'kyc' && (
          <AdminKYCView
            kycList={kycQueue}
            onApprove={handleApproveKYC}
            onReject={handleRejectKYC}
            loading={loading}
          />
        )}

        {/* Tab View: 3. DEPOSITS QUEUE */}
        {activeTab === 'deposits' && (
          <AdminDepositsView
            deposits={depositsQueue}
            onApprove={handleApproveDeposit}
            onReject={handleRejectDeposit}
            loading={loading}
          />
        )}

        {/* Tab View: 4. WITHDRAWALS QUEUE */}
        {activeTab === 'withdrawals' && (
          <AdminWithdrawalsView
            withdrawals={withdrawalsQueue}
            onApprove={handleApproveWithdrawal}
            onReject={handleRejectWithdrawal}
            loading={loading}
          />
        )}
      </main>

      {/* Comprehensive Trader Management Modal */}
      {modalOpen && selectedUser && (
        <AdminUserModal
          isOpen={modalOpen}
          user={selectedUser}
          onClose={() => {
            setModalOpen(false);
            setSelectedUser(null);
          }}
          onUserUpdated={fetchAllData}
        />
      )}
    </div>
  );
};

export default AdminPanel;
