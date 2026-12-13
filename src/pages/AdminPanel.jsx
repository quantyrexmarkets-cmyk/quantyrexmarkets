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
  Award,
  Wallet,
  Menu,
  Receipt,
  Mail,
  Ban,
  Lock
} from 'lucide-react';
import AdminSidebar from '../components/admin/AdminSidebar';
import AdminUserModal from '../components/admin/AdminUserModal';
import { formatCurrency } from '../utils/currency';
import {
  AdminKYCView,
  AdminDepositsView,
  AdminWithdrawalsView,
  getDisplayName
} from '../components/admin/AdminActionViews';

const API_BASE = import.meta.env.VITE_API_URL || 'https://quantyrexmarkets-backend.vercel.app/api';

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState('overview');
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

  // Email broadcast state
  const [broadcastSubject, setBroadcastSubject] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  const getAuthHeader = () => {
    const token = localStorage.getItem('token') || localStorage.getItem('adminToken');
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  const showAlert = (message, type = 'success') => {
    setAlertMsg({ message, type });
    setTimeout(() => setAlertMsg(null), 4000);
  };

  // Fetch all collections
  const fetchAllData = async () => {
    setLoading(true);
    try {
      const config = getAuthHeader();
      const [uRes, kRes, dRes, wRes] = await Promise.allSettled([
        axios.get(`${API_BASE}/admin/users`, config),
        axios.get(`${API_BASE}/admin/kyc`, config),
        axios.get(`${API_BASE}/admin/deposits`, config),
        axios.get(`${API_BASE}/admin/withdrawals`, config)
      ]);

      const userList = uRes.status === 'fulfilled' && Array.isArray(uRes.value.data)
        ? uRes.value.data
        : (uRes.status === 'fulfilled' && uRes.value.data?.users ? uRes.value.data.users : []);
      setUsers(userList);

      setKycList(kRes.status === 'fulfilled' && Array.isArray(kRes.value.data) ? kRes.value.data : []);
      setDeposits(dRes.status === 'fulfilled' && Array.isArray(dRes.value.data) ? dRes.value.data : []);
      setWithdrawals(wRes.status === 'fulfilled' && Array.isArray(wRes.value.data) ? wRes.value.data : []);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Aggregated Stats
  const stats = useMemo(() => {
    const totalUsers = users.length;
    const totalBalance = users.reduce((acc, u) => acc + Number(u.balance || 0), 0);
    const totalDeposited = users.reduce((acc, u) => {
      return acc + Number(u.totalDeposits ?? u.totalDeposit ?? u.totalDeposited ?? 0);
    }, 0);

    const pendingKyc = kycList.filter((u) => u.kycStatus === 'submitted' || u.kycStatus === 'pending').length;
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

  // Filtered Users for Directory Table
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

  const pendingKycList = useMemo(() => {
    return kycList.filter((k) => k.kycStatus === 'submitted' || k.kycStatus === 'pending' || k.kycData?.idFront);
  }, [kycList]);

  const pendingDepositsList = useMemo(() => deposits.filter((d) => d.status === 'pending'), [deposits]);
  const pendingWithdrawalsList = useMemo(() => withdrawals.filter((w) => w.status === 'pending'), [withdrawals]);

  // KYC Actions
  const handleApproveKYC = async (id) => {
    setLoading(true);
    try {
      await axios.put(`${API_BASE}/admin/kyc/${id}`, { status: 'approved' }, getAuthHeader());
      showAlert('KYC verified and approved.');
      await fetchAllData();
    } catch (err) {
      showAlert('Failed to approve KYC', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRejectKYC = async (id, reason) => {
    setLoading(true);
    try {
      await axios.put(`${API_BASE}/admin/kyc/${id}`, { status: 'rejected', reason }, getAuthHeader());
      showAlert('KYC rejected.');
      await fetchAllData();
    } catch (err) {
      showAlert('Failed to reject KYC', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Deposit Actions
  const handleApproveDeposit = async (id) => {
    setLoading(true);
    try {
      await axios.put(`${API_BASE}/admin/deposits/${id}`, { status: 'approved' }, getAuthHeader());
      showAlert('Deposit approved and credited.');
      await fetchAllData();
    } catch (err) {
      showAlert('Failed to approve deposit', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRejectDeposit = async (id) => {
    setLoading(true);
    try {
      await axios.put(`${API_BASE}/admin/deposits/${id}`, { status: 'rejected' }, getAuthHeader());
      showAlert('Deposit marked rejected.');
      await fetchAllData();
    } catch (err) {
      showAlert('Failed to reject deposit', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Withdrawal Actions
  const handleApproveWithdrawal = async (id) => {
    setLoading(true);
    try {
      await axios.put(`${API_BASE}/admin/withdrawals/${id}`, { status: 'approved' }, getAuthHeader());
      showAlert('Withdrawal approved and settled.');
      await fetchAllData();
    } catch (err) {
      showAlert('Failed to approve withdrawal', 'error');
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
      showAlert('Failed to reject withdrawal', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Broadcast Email
  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastSubject || !broadcastMessage) return showAlert('Please fill out all fields.', 'error');
    setSendingBroadcast(true);
    try {
      await axios.post(`${API_BASE}/admin/email/bulk`, { subject: broadcastSubject, message: broadcastMessage }, getAuthHeader());
      showAlert('Announcement broadcast dispatched.');
      setBroadcastSubject('');
      setBroadcastMessage('');
    } catch (err) {
      showAlert('Failed to send broadcast', 'error');
    } finally {
      setSendingBroadcast(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 font-sans flex">
      {alertMsg && (
        <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-3 rounded-xl border shadow-2xl backdrop-blur-xl ${
          alertMsg.type === 'error' ? 'bg-rose-500/10 border-rose-500/30 text-rose-300' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
        }`}>
          {alertMsg.type === 'error' ? <XCircle className="w-5 h-5 shrink-0" /> : <CheckCircle2 className="w-5 h-5 shrink-0" />}
          <span className="text-sm font-medium">{alertMsg.message}</span>
        </div>
      )}

      {/* Sidebar Component */}
      <AdminSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        stats={stats}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Main View Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-[#0a0f1d]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="lg:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300">
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
              Quantyrex Executive Control
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Master
              </span>
            </h1>
          </div>
          <button onClick={fetchAllData} disabled={loading} className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
            <span className="hidden sm:inline">Refresh Data</span>
          </button>
        </header>

        {/* Content Body */}
        <main className="p-4 sm:p-8 space-y-8 flex-1 max-w-7xl w-full mx-auto">
          {/* Top KPI Cards */}
          {(activeTab === 'overview' || activeTab === 'users') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div onClick={() => setActiveTab('users')} className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-lg cursor-pointer hover:border-slate-700 transition">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase text-slate-400">Total Traders</span>
                  <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400"><Users className="w-4 h-4" /></div>
                </div>
                <div className="text-2xl font-black text-white">{stats.totalUsers}</div>
              </div>

              <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase text-slate-400">Platform AUM (USD)</span>
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400"><Wallet className="w-4 h-4" /></div>
                </div>
                <div className="text-2xl font-black text-emerald-400">${stats.totalBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              </div>

              <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase text-slate-400">Total Deposited (USD)</span>
                  <div className="p-2 rounded-xl bg-violet-500/10 text-violet-400"><TrendingUp className="w-4 h-4" /></div>
                </div>
                <div className="text-2xl font-black text-white">${stats.totalDeposited.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              </div>

              <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase text-slate-400">Action Queue</span>
                  <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400"><AlertCircle className="w-4 h-4" /></div>
                </div>
                <div className="text-2xl font-black text-amber-400">{stats.pendingKyc + stats.pendingDeposits + stats.pendingWithdrawals}</div>
              </div>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div onClick={() => setActiveTab('kyc')} className="bg-slate-900/80 border border-slate-800 hover:border-amber-500/40 p-6 rounded-2xl transition cursor-pointer shadow-lg space-y-2">
                <div className="flex items-center justify-between">
                  <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400"><ShieldCheck className="w-6 h-6" /></div>
                  <span className="text-2xl font-bold text-amber-400">{stats.pendingKyc}</span>
                </div>
                <h3 className="font-bold text-white text-base">KYC Queue</h3>
                <p className="text-xs text-slate-400">Unreviewed ID documents and trader verification selfies.</p>
              </div>

              <div onClick={() => setActiveTab('deposits')} className="bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 p-6 rounded-2xl transition cursor-pointer shadow-lg space-y-2">
                <div className="flex items-center justify-between">
                  <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400"><ArrowDownLeft className="w-6 h-6" /></div>
                  <span className="text-2xl font-bold text-emerald-400">{stats.pendingDeposits}</span>
                </div>
                <h3 className="font-bold text-white text-base">Pending Deposits</h3>
                <p className="text-xs text-slate-400">Incoming payments waiting for institutional credit approval.</p>
              </div>

              <div onClick={() => setActiveTab('withdrawals')} className="bg-slate-900/80 border border-slate-800 hover:border-rose-500/40 p-6 rounded-2xl transition cursor-pointer shadow-lg space-y-2">
                <div className="flex items-center justify-between">
                  <div className="p-3 rounded-xl bg-rose-500/10 text-rose-400"><ArrowUpRight className="w-6 h-6" /></div>
                  <span className="text-2xl font-bold text-rose-400">{stats.pendingWithdrawals}</span>
                </div>
                <h3 className="font-bold text-white text-base">Withdrawals Queue</h3>
                <p className="text-xs text-slate-400">Pending payouts to external client crypto wallets or banks.</p>
              </div>
            </div>
          )}

          {/* TRADER DIRECTORY */}
          {(activeTab === 'users' || activeTab === 'overview') && (
            <div className="space-y-4">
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
                        <th className="py-3.5 px-4">Account Status</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="text-center py-12 text-slate-500">No traders found.</td>
                        </tr>
                      ) : (
                        filteredUsers.map((u) => {
                          const fullName = getDisplayName(u);
                          const isPro = u.subscription?.plan === 'pro' || u.isPro;
                          const userDep = Number(u.totalDeposits ?? u.totalDeposit ?? u.totalDeposited ?? 0);

                          return (
                            <tr key={u._id} className={`hover:bg-slate-800/30 transition group ${u.isBlocked ? 'bg-rose-950/10' : ''}`}>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white font-bold text-xs shrink-0 overflow-hidden shadow">
                                    {u.avatar ? <img src={u.avatar} alt={fullName} className="w-full h-full object-cover" /> : fullName.charAt(0).toUpperCase()}
                                  </div>
                                  <div>
                                    <div className="font-semibold text-white group-hover:text-indigo-300 transition flex items-center gap-1.5">
                                      {fullName}
                                      {isPro && <span className="p-0.5 rounded bg-indigo-500/20 text-indigo-400 text-[10px]"><Award className="w-3 h-3" /></span>}
                                    </div>
                                    <div className="text-[11px] text-slate-400">{u.email}</div>
                                  </div>
                                </div>
                              </td>

                              {/* Balance (Converted to User Currency) */}
                              <td className="py-3.5 px-4 font-semibold text-emerald-400 font-mono">
                                {formatCurrency(u.balance, u.currency)}
                              </td>

                              {/* Total Deposited (Converted to User Currency) */}
                              <td className="py-3.5 px-4 text-slate-300 font-mono">
                                {formatCurrency(userDep, u.currency)}
                              </td>

                              {/* KYC Status */}
                              <td className="py-3.5 px-4">
                                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                                  u.kycStatus === 'approved' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                  u.kycStatus === 'rejected' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                                  u.kycStatus === 'submitted' || u.kycStatus === 'pending' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                                  'bg-slate-800 text-slate-400 border border-slate-700'
                                }`}>
                                  {u.kycStatus || 'unverified'}
                                </span>
                              </td>

                              {/* Account Controls Status */}
                              <td className="py-3.5 px-4">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {u.isBlocked ? (
                                    <span className="text-[10px] font-bold text-rose-400 flex items-center gap-1"><Ban className="w-3 h-3" /> Blocked</span>
                                  ) : (
                                    <span className="text-[10px] font-bold text-emerald-400">Active</span>
                                  )}
                                  {u.withdrawalBlocked && (
                                    <span className="text-[10px] font-bold text-amber-400 flex items-center gap-0.5">&bull; <Lock className="w-2.5 h-2.5" /> Frozen</span>
                                  )}
                                </div>
                              </td>

                              <td className="py-3.5 px-4 text-right">
                                <button
                                  onClick={() => { setSelectedUser(u); setModalOpen(true); }}
                                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white text-xs font-semibold transition border border-slate-700/80"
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

          {/* KYC QUEUE TAB */}
          {activeTab === 'kyc' && (
            <AdminKYCView kycList={pendingKycList} onApprove={handleApproveKYC} onReject={handleRejectKYC} loading={loading} />
          )}

          {/* DEPOSITS QUEUE TAB */}
          {activeTab === 'deposits' && (
            <AdminDepositsView deposits={pendingDepositsList} onApprove={handleApproveDeposit} onReject={handleRejectDeposit} loading={loading} />
          )}

          {/* WITHDRAWALS QUEUE TAB */}
          {activeTab === 'withdrawals' && (
            <AdminWithdrawalsView withdrawals={pendingWithdrawalsList} onApprove={handleApproveWithdrawal} onReject={handleRejectWithdrawal} loading={loading} />
          )}

          {/* FEES TAB */}
          {activeTab === 'fees' && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-8 text-center space-y-4">
              <Receipt className="w-12 h-12 text-indigo-400 mx-auto" />
              <h2 className="text-xl font-bold text-white">Fee Management Center</h2>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Open any trader from the User Directory and select the <strong>Fees</strong> tab to issue or mark fees as paid.
              </p>
              <button onClick={() => setActiveTab('users')} className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
                Go to User Directory
              </button>
            </div>
          )}

          {/* BROADCAST TAB */}
          {activeTab === 'broadcast' && (
            <div className="max-w-2xl mx-auto bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
                <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400"><Mail className="w-6 h-6" /></div>
                <div>
                  <h2 className="text-lg font-bold text-white">Institutional Email Broadcast</h2>
                  <p className="text-xs text-slate-400">Send an official platform announcement to all registered traders.</p>
                </div>
              </div>

              <form onSubmit={handleSendBroadcast} className="space-y-4">
                <input
                  type="text"
                  required
                  value={broadcastSubject}
                  onChange={(e) => setBroadcastSubject(e.target.value)}
                  placeholder="Subject Line"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <textarea
                  required
                  rows={6}
                  value={broadcastMessage}
                  onChange={(e) => setBroadcastMessage(e.target.value)}
                  placeholder="Official announcement body..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-indigo-500 resize-none"
                />
                <div className="pt-2 flex justify-end">
                  <button type="submit" disabled={sendingBroadcast} className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition">
                    {sendingBroadcast ? 'Sending...' : 'Dispatch Broadcast'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Modal */}
      {modalOpen && selectedUser && (
        <AdminUserModal
          isOpen={modalOpen}
          user={selectedUser}
          onClose={() => { setModalOpen(false); setSelectedUser(null); }}
          onUserUpdated={fetchAllData}
        />
      )}
    </div>
  );
}
