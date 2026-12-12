import React, { useState } from 'react';
import { 
  ArrowDownLeft, 
  ArrowUpRight, 
  ShieldCheck, 
  TrendingUp, 
  Mail, 
  CheckCircle2, 
  XCircle, 
  Trash2, 
  ExternalLink, 
  Send, 
  AlertCircle,
  Clock,
  Eye,
  RefreshCw,
  X
} from 'lucide-react';
import api from '../../services/api';

export default function AdminActionViews({ 
  activeTab, 
  deposits = [], 
  withdrawals = [], 
  kycList = [], 
  trades = [], 
  users = [],
  onRefresh, 
  loading 
}) {
  const [actionLoading, setActionLoading] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [broadcastSubject, setBroadcastSubject] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastAudience, setBroadcastAudience] = useState('all');
  const [feedback, setFeedback] = useState(null);

  const showToast = (message, type = 'success') => {
    setFeedback({ message, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Number(val) || 0);
  };

  const getUserLabel = (item) => {
    if (item.user && typeof item.user === 'object') {
      const u = item.user;
      const name = (u.firstName && u.lastName) ? `${u.firstName} ${u.lastName}` : (u.name || u.email);
      return { name, email: u.email || '' };
    }
    const matched = users.find(u => u._id === item.userId || u._id === item.user);
    if (matched) {
      const name = (matched.firstName && matched.lastName) ? `${matched.firstName} ${matched.lastName}` : (matched.name || matched.email);
      return { name, email: matched.email || '' };
    }
    return { name: item.userName || 'Trader', email: item.userEmail || '' };
  };

  // --- DEPOSIT ACTIONS ---
  const handleDepositStatus = async (id, status) => {
    setActionLoading(true);
    try {
      await api.put(`/admin/deposits/${id}`, { status });
      showToast(`Deposit marked as ${status}`);
      if (onRefresh) onRefresh();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update deposit', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteDeposit = async (id) => {
    if (!window.confirm('Delete this deposit record?')) return;
    setActionLoading(true);
    try {
      await api.delete(`/admin/deposits/${id}`);
      showToast('Deposit record deleted');
      if (onRefresh) onRefresh();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete deposit', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // --- WITHDRAWAL ACTIONS ---
  const handleWithdrawalStatus = async (id, status) => {
    setActionLoading(true);
    try {
      await api.put(`/admin/withdrawals/${id}`, { status });
      showToast(`Withdrawal marked as ${status}`);
      if (onRefresh) onRefresh();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update withdrawal', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteWithdrawal = async (id) => {
    if (!window.confirm('Delete this withdrawal record?')) return;
    setActionLoading(true);
    try {
      await api.delete(`/admin/withdrawals/${id}`);
      showToast('Withdrawal record deleted');
      if (onRefresh) onRefresh();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete withdrawal', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // --- KYC ACTIONS ---
  const handleKycStatus = async (id, status) => {
    setActionLoading(true);
    try {
      await api.put(`/admin/kyc/${id}`, { status });
      showToast(`KYC submission ${status}`);
      if (onRefresh) onRefresh();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update KYC status', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // --- BROADCAST EMAIL ---
  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastSubject || !broadcastMessage) {
      showToast('Please fill out both subject and message', 'error');
      return;
    }
    setActionLoading(true);
    try {
      await api.post('/admin/email/bulk', {
        subject: broadcastSubject,
        message: broadcastMessage,
        target: broadcastAudience
      });
      showToast('Broadcast email dispatched via Resend!');
      setBroadcastSubject('');
      setBroadcastMessage('');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to dispatch email broadcast', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Toast Notification */}
      {feedback && (
        <div className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between shadow-xl animate-in fade-in duration-200 ${
          feedback.type === 'error' ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
        }`}>
          <span>{feedback.message}</span>
          <button onClick={() => setFeedback(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Image Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
          <div className="relative max-w-2xl max-h-[85vh] bg-slate-900 border border-slate-800 rounded-3xl p-4 overflow-hidden">
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition"
            >
              <X className="w-5 h-5" />
            </button>
            <img src={previewImage} alt="Document Preview" className="max-h-[75vh] w-auto object-contain rounded-xl mt-6" />
          </div>
        </div>
      )}

      {/* ================= TAB 1: DEPOSITS ================= */}
      {activeTab === 'deposits' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl">
            <div>
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <ArrowDownLeft className="w-5 h-5 text-emerald-400" />
                <span>Deposit Inflow Requests</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">Review proofs of payment and approve liquidity credits.</p>
            </div>
            <button onClick={onRefresh} className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
            </button>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
            {deposits.length === 0 ? (
              <div className="text-center py-16 text-slate-500 text-xs">No deposit requests recorded.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[700px]">
                  <thead className="bg-slate-950/60 border-b border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4">Trader</th>
                      <th className="py-3.5 px-4 text-right">Amount</th>
                      <th className="py-3.5 px-4">Asset / Method</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-center">Proof</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {deposits.map((d) => {
                      const u = getUserLabel(d);
                      return (
                        <tr key={d._id} className="hover:bg-slate-800/30 transition">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-white">{u.name}</div>
                            <div className="text-[11px] text-slate-400 font-mono">{u.email}</div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400">
                            {formatCurrency(d.amount)}
                          </td>
                          <td className="py-3.5 px-4 text-slate-300 font-semibold">
                            {d.currency || d.method || 'Deposit'}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                              d.status === 'approved' || d.status === 'completed'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : d.status === 'rejected'
                                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            }`}>
                              {d.status || 'pending'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {d.proofImage || d.receipt ? (
                              <button
                                onClick={() => setPreviewImage(d.proofImage || d.receipt)}
                                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-400 text-[11px] font-bold inline-flex items-center gap-1 border border-slate-700"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>View</span>
                              </button>
                            ) : (
                              <span className="text-slate-500 text-[11px]">N/A</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {d.status === 'pending' && (
                                <>
                                  <button
                                    onClick={() => handleDepositStatus(d._id, 'approved')}
                                    disabled={actionLoading}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition shadow"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => handleDepositStatus(d._id, 'rejected')}
                                    disabled={actionLoading}
                                    className="px-2.5 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 font-bold text-[11px] transition"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => handleDeleteDeposit(d._id)}
                                disabled={actionLoading}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 2: WITHDRAWALS ================= */}
      {activeTab === 'withdrawals' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl">
            <div>
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <ArrowUpRight className="w-5 h-5 text-rose-400" />
                <span>Withdrawal Approvals</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">Review payout requests, wallet addresses, and 6-digit security codes.</p>
            </div>
            <button onClick={onRefresh} className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
            </button>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
            {withdrawals.length === 0 ? (
              <div className="text-center py-16 text-slate-500 text-xs">No withdrawal requests recorded.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[750px]">
                  <thead className="bg-slate-950/60 border-b border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4">Trader</th>
                      <th className="py-3.5 px-4 text-right">Amount</th>
                      <th className="py-3.5 px-4">Destination Address / Details</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {withdrawals.map((w) => {
                      const u = getUserLabel(w);
                      return (
                        <tr key={w._id} className="hover:bg-slate-800/30 transition">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-white">{u.name}</div>
                            <div className="text-[11px] text-slate-400 font-mono">{u.email}</div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-400">
                            {formatCurrency(w.amount)}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-mono text-xs text-slate-300 truncate max-w-xs">{w.walletAddress || w.address || w.accountNumber || 'Direct Payout'}</div>
                            <div className="text-[10px] text-slate-500 uppercase">{w.currency || w.network || 'USDT'}</div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                              w.status === 'approved' || w.status === 'completed'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : w.status === 'rejected'
                                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            }`}>
                              {w.status || 'pending'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {w.status === 'pending' && (
                                <>
                                  <button
                                    onClick={() => handleWithdrawalStatus(w._id, 'approved')}
                                    disabled={actionLoading}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition shadow"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => handleWithdrawalStatus(w._id, 'rejected')}
                                    disabled={actionLoading}
                                    className="px-2.5 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 font-bold text-[11px] transition"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => handleDeleteWithdrawal(w._id)}
                                disabled={actionLoading}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 3: KYC VERIFICATION ================= */}
      {activeTab === 'kyc' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl">
            <div>
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <span>KYC Identity Verification Queue</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">Review government ID cards, passports, and proof of address documents.</p>
            </div>
            <button onClick={onRefresh} className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
            </button>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
            {kycList.length === 0 ? (
              <div className="text-center py-16 text-slate-500 text-xs">No pending KYC submissions in queue.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[750px]">
                  <thead className="bg-slate-950/60 border-b border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4">Trader</th>
                      <th className="py-3.5 px-4">Document Type</th>
                      <th className="py-3.5 px-4 text-center">Attached Files</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-right">Review Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {kycList.map((k) => {
                      const u = getUserLabel(k);
                      return (
                        <tr key={k._id} className="hover:bg-slate-800/30 transition">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-white">{u.name}</div>
                            <div className="text-[11px] text-slate-400 font-mono">{u.email}</div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-300 font-semibold">
                            {k.documentType || 'Government ID / Passport'}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {k.frontImage && (
                                <button
                                  onClick={() => setPreviewImage(k.frontImage)}
                                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-indigo-400 text-[11px] font-bold border border-slate-700"
                                >
                                  Front
                                </button>
                              )}
                              {k.backImage && (
                                <button
                                  onClick={() => setPreviewImage(k.backImage)}
                                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-indigo-400 text-[11px] font-bold border border-slate-700"
                                >
                                  Back
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                              k.status === 'approved' || k.status === 'verified'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : k.status === 'rejected'
                                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            }`}>
                              {k.status || 'pending'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleKycStatus(k._id, 'approved')}
                                disabled={actionLoading}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition shadow"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleKycStatus(k._id, 'rejected')}
                                disabled={actionLoading}
                                className="px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 font-bold text-[11px] transition"
                              >
                                Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 4: EMAIL BROADCAST ================= */}
      {activeTab === 'broadcast' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl max-w-2xl mx-auto space-y-5">
          <div>
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <Mail className="w-5 h-5 text-indigo-400" />
              <span>Broadcast Email Dispatcher</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">Send marketing updates, liquidity notices, or platform announcements via Resend.</p>
          </div>

          <form onSubmit={handleSendBroadcast} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">Target Audience</label>
              <select
                value={broadcastAudience}
                onChange={(e) => setBroadcastAudience(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="all">All Platform Traders ({users.length})</option>
                <option value="pro">Quantyrex Pro Members Only</option>
                <option value="unverified">Unverified Accounts</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">Email Subject</label>
              <input
                type="text"
                placeholder="e.g. Critical Liquidity Update / Market Opportunity"
                value={broadcastSubject}
                onChange={(e) => setBroadcastSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">Message Body</label>
              <textarea
                rows={6}
                placeholder="Compose your email message..."
                value={broadcastMessage}
                onChange={(e) => setBroadcastMessage(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500 custom-scrollbar"
              />
            </div>

            <button
              type="submit"
              disabled={actionLoading}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs transition shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{actionLoading ? 'Dispatching...' : 'Dispatch Broadcast Now'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
