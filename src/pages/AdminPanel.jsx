import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import {
  Users,
  ShieldCheck,
  ArrowDownLeft,
  ArrowUpRight,
  Search,
  RefreshCw,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Filter,
  Sparkles,
  Award,
  Wallet,
  Menu,
  Receipt,
  Mail,
  LayoutDashboard
} from 'lucide-react';
import AdminSidebar from '../components/admin/AdminSidebar';
import AdminUserModal from '../components/admin/AdminUserModal';
import {
  AdminKYCView,
  AdminDepositsView,
  AdminWithdrawalsView,
  getDisplayName
} from '../components/admin/AdminActionViews';

const API_BASE = import.meta.env.VITE_API_URL || 'https://quantyrexmarkets-backend.vercel.app/api';

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'users' | 'deposits' | 'withdrawals' | 'kyc' | 'trades' | 'fees' | 'broadcast'
  const [mobileOpen, setMobileOpen] = useState(false);

  const [users, setUsers] = useState([]);
  const [kycList, setKycList] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);

  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [kycFilter, setKycFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [alertMsg, setAlertMsg] = useState(null);

  // Broadcast Email state
  const [broadcastSubject, setBroadcastSubject] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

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

  // Fetch all Admin Data from exact backend endpoints
  const fetchAllData = async () => {
    setLoading(true);
    try {
      const config = getAuthHeader();

      const [usersRes, kycRes, depRes, withRes] = await Promise.allSettled([
        axios.get(`${API_BASE}/admin/users`, config),
        axios.get(`${API_BASE}/admin/kyc`, config),
        axios.get(`${API_BASE}/admin/deposits`, config),
        axios.get(`${API_BASE}/admin/withdrawals`, config)
      ]);

      const userList = usersRes.status === 'fulfilled' && Array.isArray(usersRes.value.data)
        ? usersRes.value.data
        : (usersRes.status === 'fulfilled' && usersRes.value.data?.users ? usersRes.value.data.users : []);
      setUsers(userList);

      const kycData = kycRes.status === 'fulfilled' && Array.isArray(kycRes.value.data)
        ? kycRes.value.data
        : [];
      setKycList(kycData);

      const depData = depRes.status === 'fulfilled' && Array.isArray(depRes.value.data)
        ? depRes.value.data
        : [];
      setDeposits(depData);

      const withData = withRes.status === 'fulfilled' && Array.isArray(withRes.value.data)
        ? withRes.value.data
        : [];
      setWithdrawals(withData);

    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Compute live statistics and queue badges
  const stats = useMemo(() => {
    const totalUsers = users.length;
    const totalBalance = users.reduce((acc, u) => acc + Number(u.balance || 0), 0);
    const totalDeposited = users.reduce((acc, u) => {
      const dep = Number(u.totalDeposits ?? u.totalDeposit ?? u.totalDeposited ?? 0);
      return acc + dep;
    }, 0);

    const pendingKyc = kycList.filter(
      (u) => u.kycStatus === 'submitted' || u.kycStatus === 'pending'
    ).length;

    const pendingDeposits = deposits.filter((d) => d.status === 'pending').length;
    const pendingWithdrawals = withdrawals.filter((w) => w.status === 'pending').length;

    return {
      totalUsers,
      totalBalance,
      totalDeposited,
      pendingKyc,
      pendingDeposits,
      pendingWithdrawals
    };
  }, [users, kycList, deposits, withdrawals]);

  // Filtered Users for directory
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

  // KYC pending / full list
  const pendingKycList = useMemo(() => {
    return kycList.filter((k) => k.kycStatus === 'submitted' || k.kycStatus === 'pending' || k.kycData?.idFront);
  }, [kycList]);

  // Pending deposits list
  const pendingDepositsList = useMemo(() => {
    return deposits.filter((d) => d.status === 'pending');
  }, [deposits]);

  // Pending withdrawals list
  const pendingWithdrawalsList = useMemo(() => {
    return withdrawals.filter((w) => w.status === 'pending');
  }, [withdrawals]);

  // Handlers for KYC (PUT /admin/kyc/:id)
  const handleApproveKYC = async (userId) => {
    setLoading(true);
    try {
      await axios.put(`${API_BASE}/admin/kyc/${userId}`, { status: 'approved' }, getAuthHeader());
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
      await axios.put(`${API_BASE}/admin/kyc/${userId}`, { status: 'rejected', reason }, getAuthHeader());
      showAlert('KYC rejected and trader notification sent.');
      await fetchAllData();
    } catch (err) {
      showAlert(err.response?.data?.message || 'Failed to reject KYC', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Handlers for Deposits (PUT /admin/deposits/:id)
  const handleApproveDeposit = async (id) => {
    setLoading(true);
    try {
      await axios.put(`${API_BASE}/admin/deposits/${id}`, { status: 'approved' }, getAuthHeader());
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
      await axios.put(`${API_BASE}/admin/deposits/${id}`, { status: 'rejected' }, getAuthHeader());
      showAlert('Deposit request rejected.');
      await fetchAllData();
    } catch (err) {
      showAlert(err.response?.data?.message || 'Failed to reject deposit', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Handlers for Withdrawals (PUT /admin/withdrawals/:id)
  const handleApproveWithdrawal = async (id) => {
    setLoading(true);
    try {
      await axios.put(`${API_BASE}/admin/withdrawals/${id}`, { status: 'approved' }, getAuthHeader());
      showAlert('Withdrawal approved and marked as settled.');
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
      await axios.put(`${API_BASE}/admin/withdrawals/${id}`, { status: 'rejected' }, getAuthHeader());
      showAlert('Withdrawal request rejected.');
      await fetchAllData();
    } catch (err) {
      showAlert(err.response?.data?.message || 'Failed to reject withdrawal', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Send Bulk Email Broadcast
  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastSubject || !broadcastMessage) {
      return showAlert('Please enter both subject and message body.', 'error');
    }
    setSendingBroadcast(true);
    try {
      await axios.post(
        `${API_BASE}/admin/email/bulk`,
        { subject: broadcastSubject, message: broadcastMessage },
        getAuthHeader()
      );
      showAlert('Broadcast dispatched to all registered traders.');
      setBroadcastSubject('');
      setBroadcastMessage('');
    } catch (err) {
      showAlert(err.response?.data?.message || 'Failed to send email broadcast', 'error');
    } finally {
      setSendingBroadcast(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 font-sans flex">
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

      {/* Sidebar: Desktop Persistent & Mobile Drawer */}
      <AdminSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        stats={stats}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 bg-[#0a0f1d]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Quantyrex Executive Control
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  Master
                </span>
              </h1>
              <p className="text-xs text-slate-400 hidden sm:block">Institutional Platform Administration & Risk Management</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchAllData}
              disabled={loading}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
              <span className="hidden sm:inline">Refresh Data</span>
            </button>
          </div>
        </header>

        {/* Content Body */}
        <main className="p-4 sm:p-8 space-y-8 flex-1 max-w-7xl w-full mx-auto">
          {/* Top KPI Cards (shown on overview and users tabs) */}
          {(activeTab === 'overview' || activeTab === 'users') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div
                onClick={() => setActiveTab('users')}
                className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-lg relative overflow-hidden group hover:border-slate-700 transition cursor-pointer"
              >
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
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Portfolio Assets</span>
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
                  {stats.pendingKyc + stats.pendingDeposits + stats.pendingWithdrawals}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {stats.pendingKyc} KYC &bull; {stats.pendingDeposits} Dep &bull; {stats.pendingWithdrawals} Wd
                </p>
              </div>
            </div>
          )}

          {/* TAB 1: EXECUTIVE DASHBOARD (OVERVIEW) */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Pending KYC Action Card */}
                <div
                  onClick={() => setActiveTab('kyc')}
                  className="bg-slate-900/80 border border-slate-800 hover:border-amber-500/40 p-6 rounded-2xl transition cursor-pointer shadow-lg space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <span className="text-2xl font-bold text-amber-400">{stats.pendingKyc}</span>
                  </div>
                  <h3 className="font-bold text-white text-base">KYC Verification Queue</h3>
                  <p className="text-xs text-slate-400">Identity documents and selfies waiting for institutional approval.</p>
                </div>

                {/* Pending Deposits Action Card */}
                <div
                  onClick={() => setActiveTab('deposits')}
                  className="bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 p-6 rounded-2xl transition cursor-pointer shadow-lg space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
                      <ArrowDownLeft className="w-6 h-6" />
                    </div>
                    <span className="text-2xl font-bold text-emerald-400">{stats.pendingDeposits}</span>
                  </div>
                  <h3 className="font-bold text-white text-base">Pending Deposits</h3>
                  <p className="text-xs text-slate-400">Incoming wire and cryptocurrency deposits awaiting verification.</p>
                </div>

                {/* Pending Withdrawals Action Card */}
                <div
                  onClick={() => setActiveTab('withdrawals')}
                  className="bg-slate-900/80 border border-slate-800 hover:border-rose-500/40 p-6 rounded-2xl transition cursor-pointer shadow-lg space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="p-3 rounded-xl bg-rose-500/10 text-rose-400">
                      <ArrowUpRight className="w-6 h-6" />
                    </div>
                    <span className="text-2xl font-bold text-rose-400">{stats.pendingWithdrawals}</span>
                  </div>
                  <h3 className="font-bold text-white text-base">Withdrawal Approvals</h3>
                  <p className="text-xs text-slate-400">Client payout requests to external crypto wallets or bank accounts.</p>
                </div>
              </div>

              {/* Quick Jump to Users */}
              <div className="p-6 rounded-2xl bg-gradient-to-r from-indigo-950/60 to-slate-900 border border-indigo-500/20 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-white">Full Client Directory</h3>
                  <p className="text-xs text-slate-400">Search, credit, adjust balances, manage fees, and upgrade accounts to Quantyrex Pro.</p>
                </div>
                <button
                  onClick={() => setActiveTab('users')}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition shadow-lg shadow-indigo-600/30 whitespace-nowrap"
                >
                  Open Trader Directory ({users.length})
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: TRADER DIRECTORY */}
          {(activeTab === 'users' || activeTab === 'overview') && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-400" />
                  Client Portfolio Directory
                </h2>
              </div>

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
                          const userDep = Number(u.totalDeposits ?? u.totalDeposit ?? u.totalDeposited ?? 0);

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
                                ${userDep.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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

          {/* TAB 3: KYC QUEUE */}
          {activeTab === 'kyc' && (
            <AdminKYCView
              kycList={pendingKycList}
              onApprove={handleApproveKYC}
              onReject={handleRejectKYC}
              loading={loading}
            />
          )}

          {/* TAB 4: DEPOSITS QUEUE */}
          {activeTab === 'deposits' && (
            <AdminDepositsView
              deposits={pendingDepositsList}
              onApprove={handleApproveDeposit}
              onReject={handleRejectDeposit}
              loading={loading}
            />
          )}

          {/* TAB 5: WITHDRAWALS QUEUE */}
          {activeTab === 'withdrawals' && (
            <AdminWithdrawalsView
              withdrawals={pendingWithdrawalsList}
              onApprove={handleApproveWithdrawal}
              onReject={handleRejectWithdrawal}
              loading={loading}
            />
          )}

          {/* TAB 6: FEES MANAGEMENT HELPER */}
          {activeTab === 'fees' && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-8 text-center space-y-4">
              <Receipt className="w-12 h-12 text-indigo-400 mx-auto" />
              <h2 className="text-xl font-bold text-white">Fee Management Center</h2>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                To issue or mark fees as paid for a specific client, open their profile from the <strong>User Directory</strong> and navigate to the <strong>Fees</strong> tab.
              </p>
              <button
                onClick={() => setActiveTab('users')}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition shadow-lg"
              >
                Go to User Directory
              </button>
            </div>
          )}

          {/* TAB 7: EMAIL BROADCAST */}
          {activeTab === 'broadcast' && (
            <div className="max-w-2xl mx-auto bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
                <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400">
                  <Mail className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Institutional Email Broadcast</h2>
                  <p className="text-xs text-slate-400">Send an official platform announcement to all registered traders.</p>
                </div>
              </div>

              <form onSubmit={handleSendBroadcast} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Subject Line</label>
                  <input
                    type="text"
                    required
                    value={broadcastSubject}
                    onChange={(e) => setBroadcastSubject(e.target.value)}
                    placeholder="e.g. Important Update: Platform Liquidity Enhancements"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Message Body</label>
                  <textarea
                    required
                    rows={6}
                    value={broadcastMessage}
                    onChange={(e) => setBroadcastMessage(e.target.value)}
                    placeholder="Type your official announcement here..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-indigo-500 resize-none"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={sendingBroadcast}
                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition shadow-lg shadow-indigo-600/30 disabled:opacity-50"
                  >
                    {sendingBroadcast ? 'Dispatching Broadcast...' : 'Dispatch Broadcast'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>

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
