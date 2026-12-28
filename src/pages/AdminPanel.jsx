import React, { useState, useEffect } from 'react';
import {
  Users,
  DollarSign,
  ArrowDownRight,
  ArrowUpRight,
  ShieldCheck,
  Mail,
  Search,
  RefreshCw,
  Award,
  Sparkles,
  Lock,
  Ban,
  Trash2
} from 'lucide-react';
import { formatCurrency } from '../utils/currency';
import AdminSidebar from '../components/admin/AdminSidebar';
import AdminUserModal from '../components/admin/AdminUserModal';
import {
  KYCQueueView,
  DepositsQueueView,
  WithdrawalsQueueView
} from '../components/admin/AdminActionViews';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://quantyrexmarkets-backend.vercel.app/api';

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState('users');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const [kycQueue, setKycQueue] = useState([]);
  const [depositQueue, setDepositQueue] = useState([]);
  const [withdrawalQueue, setWithdrawalQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);

  // Email broadcast states
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailSending, setEmailSending] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState(null);

  const getHeaders = () => {
    const token = localStorage.getItem('token') || localStorage.getItem('quantyrex_admin_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  };

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const headers = getHeaders();
      const [uRes, kRes, dRes, wRes] = await Promise.all([
        fetch(`${API_BASE_URL}/admin/users`, { headers }).catch(() => ({ ok: false })),
        fetch(`${API_BASE_URL}/admin/kyc`, { headers }).catch(() => ({ ok: false })),
        fetch(`${API_BASE_URL}/admin/deposits`, { headers }).catch(() => ({ ok: false })),
        fetch(`${API_BASE_URL}/admin/withdrawals`, { headers }).catch(() => ({ ok: false }))
      ]);

      if (uRes.ok) {
        const data = await uRes.json();
        setUsers(data.users || data || []);
      }
      if (kRes.ok) {
        const data = await kRes.json();
        setKycQueue(data.requests || data || []);
      }
      if (dRes.ok) {
        const data = await dRes.json();
        setDepositQueue(data.deposits || data || []);
      }
      if (wRes.ok) {
        const data = await wRes.json();
        setWithdrawalQueue(data.withdrawals || data || []);
      }
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const refreshCurrentUser = async () => {
    if (!selectedUser) return;
    try {
      const res = await fetch(`${API_BASE_URL}/admin/users`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        const list = data.users || data || [];
        setUsers(list);
        const updated = list.find((u) => u._id === selectedUser._id);
        if (updated) setSelectedUser(updated);
      }
    } catch (err) {
      console.error('Error refreshing current user:', err);
    }
  };

  // Broadcast email
  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    if (!emailSubject || !emailBody) return;
    setEmailSending(true);
    setEmailFeedback(null);
    try {
      const res = await fetch(`${API_BASE_URL}/admin/broadcast`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ subject: emailSubject, message: emailBody })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Broadcast failed');
      setEmailFeedback({ type: 'success', message: 'Broadcast email dispatched successfully to all clients!' });
      setEmailSubject('');
      setEmailBody('');
    } catch (err) {
      setEmailFeedback({ type: 'error', message: err.message });
    } finally {
      setEmailSending(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = searchTerm.toLowerCase();
    const fullName = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
    const email = (u.email || '').toLowerCase();
    return fullName.includes(q) || email.includes(q);
  });

  const totalBalanceUSD = users.reduce((sum, u) => sum + (parseFloat(u.balance) || 0), 0);
  const totalDepositsUSD = users.reduce((sum, u) => {
    const d = u.totalDeposits ?? u.totalDeposit ?? u.totalDeposited ?? 0;
    return sum + (parseFloat(d) || 0);
  }, 0);

  return (
    <div className="min-h-screen bg-[#070a10] text-slate-100 flex">
      {/* Sidebar Navigation */}
      <AdminSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} stats={{ pendingKyc: kycQueue.filter(u => u.kycStatus === 'submitted').length, pendingDeposits: depositQueue.filter(d => (d.status || 'pending') === 'pending').length, pendingWithdrawals: withdrawalQueue.filter(w => (w.status || 'pending') === 'pending').length, totalUsers: users.length }}
        
        
      />

      {/* Main Administrative Viewport */}
      <main className="flex-1 min-w-0 lg:ml-72 p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div>
            <div className="flex items-center gap-3"><button onClick={() => setMobileOpen(true)} className="lg:hidden p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200" aria-label="Open menu"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" /></svg></button><h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Executive Management</h1></div>
            <p className="text-xs text-slate-400 mt-1">Quantyrex Global Liquidity & Trader Administration</p>
          </div>
          <button
            onClick={fetchAdminData}
            disabled={loading}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold border border-slate-700 transition self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync System
          </button>
        </div>

        {/* TAB 1: USER DIRECTORY */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            {/* Global Statistics Cards - Compact Premium Glass */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
              {/* Traders */}
              <div className="relative overflow-hidden bg-gradient-to-b from-slate-900/90 to-[#0b101b]/90 border border-slate-800/80 hover:border-blue-500/30 rounded-xl p-3 sm:p-3.5 transition-all duration-200 group shadow-sm">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Traders</span>
                  <div className="w-6 h-6 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm sm:text-base font-bold text-white tracking-tight tabular-nums truncate">{users.length}</span>
                  <span className="text-[10px] text-blue-400/80 font-medium bg-blue-500/10 px-1.5 py-0.5 rounded border border-blue-500/20">Accounts</span>
                </div>
              </div>

              {/* Total Balance */}
              <div className="relative overflow-hidden bg-gradient-to-b from-slate-900/90 to-[#0b101b]/90 border border-slate-800/80 hover:border-emerald-500/30 rounded-xl p-3 sm:p-3.5 transition-all duration-200 group shadow-sm">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Total Balance</span>
                  <div className="w-6 h-6 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                    <DollarSign className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm sm:text-base font-bold text-emerald-400 tracking-tight tabular-nums truncate">{formatCurrency(totalBalanceUSD, 'USD')}</span>
                  <span className="text-[10px] text-emerald-400/80 font-medium bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">Live</span>
                </div>
              </div>

              {/* Total Deposits */}
              <div className="relative overflow-hidden bg-gradient-to-b from-slate-900/90 to-[#0b101b]/90 border border-slate-800/80 hover:border-cyan-500/30 rounded-xl p-3 sm:p-3.5 transition-all duration-200 group shadow-sm">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Total Deposits</span>
                  <div className="w-6 h-6 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition-transform">
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm sm:text-base font-bold text-cyan-300 tracking-tight tabular-nums truncate">{formatCurrency(totalDepositsUSD, 'USD')}</span>
                  <span className="text-[10px] text-cyan-400/80 font-medium bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/20">Settled</span>
                </div>
              </div>

              {/* Pending Verifications */}
              <div className="relative overflow-hidden bg-gradient-to-b from-slate-900/90 to-[#0b101b]/90 border border-slate-800/80 hover:border-amber-500/30 rounded-xl p-3 sm:p-3.5 transition-all duration-200 group shadow-sm">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">KYC Queue</span>
                  <div className="w-6 h-6 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform">
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm sm:text-base font-bold text-amber-400 tracking-tight tabular-nums truncate">{kycQueue.filter(u => u.kycStatus === 'submitted').length}</span>
                  <span className="text-[10px] text-amber-400/80 font-medium bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">Pending</span>
                </div>
              </div>
            </div>

            {/* Search Filter Header */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#0d121f] border border-slate-800 p-3.5 rounded-xl">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search trader by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-[#080b12] border border-slate-700/80 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <span className="text-xs text-slate-400 self-start sm:self-center font-medium">
                Showing {filteredUsers.length} of {users.length} traders
              </span>
            </div>

            {/* Desktop User Table - Fixed 100% width, NO horizontal scroll */}
            <div className="hidden md:block bg-[#0c101a] border border-slate-800 rounded-xl overflow-hidden shadow-lg">
              <table className="w-full text-left text-xs border-collapse table-fixed">
                <thead className="bg-[#080c14] border-b border-slate-800 text-slate-400 font-semibold uppercase text-[11px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4 w-[28%]">Trader</th>
                    <th className="py-3 px-3 w-[18%]">Balance & Profit</th>
                    <th className="py-3 px-3 w-[16%]">Deposits</th>
                    <th className="py-3 px-3 w-[18%]">Tier / Status</th>
                    <th className="py-3 px-3 w-[10%]">Joined</th>
                    <th className="py-3 px-4 w-[10%] text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        No traders match your search criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const userCurr = u.currency || 'USD';
                      const uName = (u.firstName || u.lastName)
                        ? `${u.firstName || ''} ${u.lastName || ''}`.trim()
                        : (u.name || 'Trader');
                      const totalDep = u.totalDeposits ?? u.totalDeposit ?? u.totalDeposited ?? 0;

                      return (
                        <tr key={u._id} className="hover:bg-slate-800/40 transition">
                          {/* Trader Profile */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3 min-w-0">
                              {u.avatar ? (
                                <img
                                  src={u.avatar}
                                  alt={uName}
                                  className="w-8 h-8 rounded-full object-cover border border-slate-700 shrink-0"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200 font-bold text-xs shrink-0">
                                  {uName.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="font-semibold text-white truncate">{uName}</div>
                                <div className="text-[11px] text-slate-400 truncate">{u.email}</div>
                              </div>
                            </div>
                          </td>

                          {/* Balance & Profit */}
                          <td className="py-3 px-3">
                            <div className="font-semibold text-white truncate">
                              {formatCurrency(u.balance || 0, userCurr)}
                            </div>
                            <div className="text-[11px] font-medium text-emerald-400 truncate">
                              P&L: {formatCurrency(u.totalProfit || 0, userCurr)}
                            </div>
                          </td>

                          {/* Cumulative Deposits */}
                          <td className="py-3 px-3">
                            <div className="font-medium text-slate-200 truncate">
                              {formatCurrency(totalDep, userCurr)}
                            </div>
                            <span className="text-[10px] text-slate-500">{userCurr}</span>
                          </td>

                          {/* Tier & Security Status */}
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-1 flex-wrap">
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                                {u.plan || 'BRONZE'}
                              </span>
                              {u.isPro && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                  PRO
                                </span>
                              )}
                              {u.isBlocked ? (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                                  Blocked
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                  Active
                                </span>
                              )}
                              {u.withdrawalBlocked && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                  Frozen
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Joined Date */}
                          <td className="py-3 px-3 text-slate-400 text-[11px] truncate">
                            {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}
                          </td>

                          {/* Action Button */}
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => setSelectedUser(u)}
                              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium text-xs transition"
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

            {/* Mobile Cards (Zero Horizontal Scroll) */}
            <div className="md:hidden space-y-2.5">
              {filteredUsers.length === 0 ? (
                <div className="p-6 text-center text-slate-500 bg-[#0c101a] border border-slate-800 rounded-xl text-xs">
                  No traders match your search criteria.
                </div>
              ) : (
                filteredUsers.map((u) => {
                  const userCurr = u.currency || 'USD';
                  const uName = (u.firstName || u.lastName)
                    ? `${u.firstName || ''} ${u.lastName || ''}`.trim()
                    : (u.name || 'Trader');
                  const totalDep = u.totalDeposits ?? u.totalDeposit ?? u.totalDeposited ?? 0;

                  return (
                    <div key={u._id} className="p-3.5 bg-[#0c101a] border border-slate-800 rounded-xl space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {u.avatar ? (
                            <img src={u.avatar} alt={uName} className="w-8 h-8 rounded-full object-cover border border-slate-700 shrink-0" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200 font-bold text-xs shrink-0">
                              {uName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-white truncate">{uName}</h4>
                            <p className="text-[11px] text-slate-400 truncate">{u.email}</p>
                          </div>
                        </div>

                        <button
                          onClick={() => setSelectedUser(u)}
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-medium shrink-0"
                        >
                          Manage
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-800/80">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Balance</span>
                          <span className="font-bold text-white">{formatCurrency(u.balance || 0, userCurr)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Deposits</span>
                          <span className="font-semibold text-slate-200">{formatCurrency(totalDep, userCurr)}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                            {u.plan || 'BRONZE'}
                          </span>
                          {u.isPro && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                              PRO
                            </span>
                          )}
                          {u.isBlocked ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                              Suspended
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              Active
                            </span>
                          )}
                          {u.withdrawalBlocked && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                              Frozen
                            </span>
                          )}
                        </div>

                        {/* Quick Action Buttons */}
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={(e) => handleToggleBlock(e, u)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 transition ${
                              u.isBlocked
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                            }`}
                          >
                            {u.isBlocked ? 'Unblock' : 'Suspend'}
                          </button>
                          <button
                            onClick={(e) => handleDeleteUser(e, u._id, uName)}
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 hover:text-rose-300 transition"
                            title="Delete user"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

          </div>
        )}

        {/* TAB 2: KYC QUEUE */}
        {activeTab === 'kyc' && (
          <KYCQueueView requests={kycQueue} onRefresh={fetchAdminData} />
        )}

        {/* TAB 3: DEPOSITS QUEUE */}
        {activeTab === 'deposits' && (
          <DepositsQueueView deposits={depositQueue} onRefresh={fetchAdminData} />
        )}

        {/* TAB 4: WITHDRAWALS QUEUE */}
        {activeTab === 'withdrawals' && (
          <WithdrawalsQueueView withdrawals={withdrawalQueue} onRefresh={fetchAdminData} />
        )}

        {/* TAB 5: BROADCAST EMAIL */}
        {activeTab === 'broadcast' && (
          <div className="max-w-2xl bg-[#0c101a] border border-slate-800 rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Mail className="w-4 h-4 text-blue-400" /> Platform Email Broadcast
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Dispatches a verified email notification to all registered Quantyrex traders.
              </p>
            </div>

            {emailFeedback && (
              <div className={`p-3 rounded-lg text-xs font-medium border ${
                emailFeedback.type === 'success'
                  ? 'bg-emerald-950/40 text-emerald-300 border-emerald-900/50'
                  : 'bg-rose-950/40 text-rose-300 border-rose-900/50'
              }`}>
                {emailFeedback.message}
              </div>
            )}

            <form onSubmit={handleSendBroadcast} className="space-y-3">
              <div>
                <label className="text-xs text-slate-300 block mb-1 font-medium">Subject Line</label>
                <input
                  type="text"
                  placeholder="e.g. Scheduled System Upgrade Notification"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full bg-[#080b12] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 block mb-1 font-medium">Message Body</label>
                <textarea
                  rows={6}
                  placeholder="Write official broadcast notice..."
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full bg-[#080b12] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={emailSending || !emailSubject || !emailBody}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg text-xs transition disabled:opacity-50"
              >
                {emailSending ? 'Dispatching Broadcast...' : 'Broadcast to All Traders'}
              </button>
            </form>
          </div>
        )}

      </main>

      {/* User Management Modal */}
      {selectedUser && (
        <AdminUserModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onUpdate={fetchAdminData}
          onRefreshUser={refreshCurrentUser}
        />
      )}
    </div>
  );
}
