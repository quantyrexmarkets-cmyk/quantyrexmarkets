import React, { useState } from 'react';
import { 
  X, 
  Wallet, 
  TrendingUp, 
  KeyRound, 
  Crown, 
  Receipt, 
  ShieldAlert, 
  Mail, 
  Send, 
  RotateCcw, 
  Trash2, 
  Plus, 
  CheckCircle2, 
  AlertCircle,
  RefreshCw,
  User as UserIcon
} from 'lucide-react';
import api from '../../services/api';

export default function AdminUserModal({ user, onClose, onUserUpdated }) {
  const [activeTab, setActiveTab] = useState('finances');
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  // Financial inputs
  const [depositAmount, setDepositAmount] = useState('');
  const [profitAmount, setProfitAmount] = useState('');
  const [overwriteDeposits, setOverwriteDeposits] = useState('');

  // Fee inputs
  const [feeType, setFeeType] = useState('Withdrawal Processing');
  const [feeAmount, setFeeAmount] = useState('');
  const [feeDesc, setFeeDesc] = useState('');

  const showToast = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const getUserName = (u) => {
    if (u.firstName && u.lastName) return `${u.firstName} ${u.lastName}`;
    if (u.firstName) return u.firstName;
    if (u.name) return u.name;
    if (u.email) return u.email.split('@')[0];
    return 'Trader Account';
  };

  const displayName = getUserName(user);

  const handleAddDeposit = async () => {
    if (!depositAmount || isNaN(depositAmount) || Number(depositAmount) <= 0) {
      showToast('Please enter a valid deposit amount', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post(`/admin/users/${user._id}/add-deposit`, {
        amount: Number(depositAmount)
      });
      showToast(`Successfully recorded €${Number(depositAmount).toLocaleString()} deposit`);
      setDepositAmount('');
      if (onUserUpdated) onUserUpdated(res.data.user || res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to record deposit', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSetTotalDeposits = async (overrideValue = null) => {
    const targetVal = overrideValue !== null ? overrideValue : Number(overwriteDeposits);
    if (isNaN(targetVal) || targetVal < 0) {
      showToast('Please enter a valid amount', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await api.put(`/admin/users/${user._id}/total-deposits`, {
        totalDeposits: targetVal
      });
      showToast(targetVal === 0 ? 'Total deposits reset to €0.00' : `Deposits set to €${targetVal.toLocaleString()}`);
      setOverwriteDeposits('');
      if (onUserUpdated) onUserUpdated(res.data.user || res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update total deposits', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleInjectProfit = async () => {
    if (!profitAmount || isNaN(profitAmount)) {
      showToast('Please enter a valid profit amount', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post(`/admin/users/${user._id}/profit`, {
        profit: Number(profitAmount)
      });
      showToast(`Profit updated to €${Number(profitAmount).toLocaleString()}`);
      setProfitAmount('');
      if (onUserUpdated) onUserUpdated(res.data.user || res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update profit', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateWithdrawalCode = async () => {
    setLoading(true);
    try {
      const res = await api.put(`/admin/users/${user._id}/withdrawal-code`, {
        generate: true,
        withdrawalCodeRequired: true
      });
      showToast(`Generated code: ${res.data.user?.withdrawalCode || 'SUCCESS'}`);
      if (onUserUpdated) onUserUpdated(res.data.user || res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to generate code', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveWithdrawalCode = async () => {
    setLoading(true);
    try {
      const res = await api.put(`/admin/users/${user._id}/withdrawal-code`, {
        withdrawalCodeRequired: false,
        withdrawalCode: null
      });
      showToast('Withdrawal code lock removed');
      if (onUserUpdated) onUserUpdated(res.data.user || res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to remove code', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailWithdrawalCode = async () => {
    setLoading(true);
    try {
      await api.post(`/admin/users/${user._id}/send-withdrawal-code`);
      showToast(`Code dispatched to ${user.email} via Resend`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to email withdrawal code', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGrantPro = async (days = 365) => {
    setLoading(true);
    try {
      const res = await api.post(`/admin/users/${user._id}/subscription/grant`, { days });
      showToast(`Granted Quantyrex Pro for ${days} days`);
      if (onUserUpdated) onUserUpdated(res.data.user || res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to grant Pro', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRevokePro = async () => {
    setLoading(true);
    try {
      const res = await api.post(`/admin/users/${user._id}/subscription/revoke`);
      showToast('Quantyrex Pro revoked');
      if (onUserUpdated) onUserUpdated(res.data.user || res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to revoke Pro', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddFee = async () => {
    if (!feeAmount || isNaN(feeAmount) || Number(feeAmount) <= 0) {
      showToast('Enter a valid fee amount', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post(`/admin/users/${user._id}/fees`, {
        feeType,
        amount: Number(feeAmount),
        description: feeDesc || `${feeType} Fee`
      });
      showToast(`Added €${Number(feeAmount).toLocaleString()} ${feeType} fee`);
      setFeeAmount('');
      setFeeDesc('');
      if (onUserUpdated) onUserUpdated(res.data.user || res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to attach fee', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkFeePaid = async (feeId) => {
    setLoading(true);
    try {
      const res = await api.put(`/admin/users/${user._id}/fees/${feeId}/paid`);
      showToast('Fee marked as paid');
      if (onUserUpdated) onUserUpdated(res.data.user || res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update fee', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFee = async (feeId) => {
    setLoading(true);
    try {
      const res = await api.delete(`/admin/users/${user._id}/fees/${feeId}`);
      showToast('Fee deleted');
      if (onUserUpdated) onUserUpdated(res.data.user || res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete fee', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="relative w-full max-w-2xl bg-[#0D111A] border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-auto animate-in zoom-in-95 duration-150">
        
        {/* Toast Alert */}
        {notification && (
          <div className={`p-3 text-xs font-bold flex items-center justify-between ${
            notification.type === 'error' ? 'bg-rose-500 text-white' : 'bg-emerald-600 text-white'
          }`}>
            <span>{notification.message}</span>
            <button onClick={() => setNotification(null)}><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* Modal Header with Avatar */}
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            {user.avatar ? (
              <img 
                src={user.avatar} 
                alt={displayName} 
                className="w-12 h-12 rounded-2xl object-cover ring-2 ring-indigo-500/30 shadow-lg"
              />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 border border-indigo-400/20 flex items-center justify-center font-extrabold text-white text-base shadow-lg shadow-indigo-600/20">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-white">{displayName}</h3>
                {user.isPro && <Crown className="w-4 h-4 text-amber-400" />}
              </div>
              <p className="text-xs text-slate-400 font-mono">{user.email}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 px-5 pt-3 border-b border-slate-800/80 bg-slate-950/20 overflow-x-auto">
          {[
            { id: 'finances', label: 'Finances', icon: Wallet },
            { id: 'code', label: 'Withdrawal Code', icon: KeyRound },
            { id: 'pro', label: 'Quantyrex Pro', icon: Crown },
            { id: 'fees', label: 'Fee Center', icon: Receipt },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold rounded-t-xl transition border-b-2 whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div className="p-5 max-h-[70vh] overflow-y-auto space-y-5 custom-scrollbar">
          
          {/* TAB 1: FINANCES */}
          {activeTab === 'finances' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-slate-950/60 border border-slate-800 text-center">
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-500">Balance</p>
                  <p className="text-sm font-mono font-bold text-white mt-0.5">€{Number(user.balance || 0).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-500">Net Deposits</p>
                  <p className="text-sm font-mono font-bold text-emerald-400 mt-0.5">€{Number(user.totalDeposits || 0).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-500">Profits</p>
                  <p className="text-sm font-mono font-bold text-indigo-400 mt-0.5">€{Number(user.profit || user.totalProfit || 0).toLocaleString()}</p>
                </div>
              </div>

              {/* Record Deposit */}
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2.5">
                <label className="text-xs font-bold text-slate-200 block">Record New Deposit</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="Deposit amount (e.g. 4000)"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    onClick={handleAddDeposit}
                    disabled={loading}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition"
                  >
                    Add Deposit
                  </button>
                </div>
              </div>

              {/* Overwrite or Reset Deposits */}
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2.5">
                <label className="text-xs font-bold text-slate-200 block">Set Total Deposits (or Reset)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="Overwrite total (e.g. 10000)"
                    value={overwriteDeposits}
                    onChange={(e) => setOverwriteDeposits(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    onClick={() => handleSetTotalDeposits()}
                    disabled={loading}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition"
                  >
                    Set
                  </button>
                  <button
                    onClick={() => handleSetTotalDeposits(0)}
                    disabled={loading}
                    className="px-3.5 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/40 font-bold text-xs transition flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset (0)</span>
                  </button>
                </div>
              </div>

              {/* Inject Profit */}
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2.5">
                <label className="text-xs font-bold text-slate-200 block">Allocate Profit / Returns</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="Exact total profit (e.g. 36800)"
                    value={profitAmount}
                    onChange={(e) => setProfitAmount(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    onClick={handleInjectProfit}
                    disabled={loading}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition"
                  >
                    Set Profit
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: WITHDRAWAL CODE */}
          {activeTab === 'code' && (
            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
              <div className="text-center py-2">
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Current Security Withdrawal Code</p>
                <div className="mt-2 inline-block px-6 py-2.5 rounded-2xl bg-slate-950 border border-indigo-500/40 font-mono text-2xl font-black tracking-widest text-indigo-400 shadow-xl shadow-indigo-500/10">
                  {user.withdrawalCode || 'NONE (UNLOCKED)'}
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  {user.withdrawalCodeRequired 
                    ? 'User MUST enter this 6-digit code to execute any withdrawal.' 
                    : 'Withdrawal code requirement is currently disabled for this account.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                <button
                  onClick={handleGenerateWithdrawalCode}
                  disabled={loading}
                  className="px-3 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition shadow"
                >
                  Generate New Code
                </button>
                <button
                  onClick={handleEmailWithdrawalCode}
                  disabled={loading || !user.withdrawalCode}
                  className="px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50 shadow"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Email to User</span>
                </button>
                <button
                  onClick={handleRemoveWithdrawalCode}
                  disabled={loading}
                  className="px-3 py-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/40 font-bold text-xs transition"
                >
                  Remove Lock
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: PRO PLAN */}
          {activeTab === 'pro' && (
            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white">Quantyrex Pro Membership</h4>
                  <p className="text-xs text-slate-400">Unlock VIP leverage and high-frequency AI bot access</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                  user.isPro ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-slate-800 text-slate-400'
                }`}>
                  {user.isPro ? 'Active Pro' : 'Standard'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                <button
                  onClick={() => handleGrantPro(365)}
                  disabled={loading}
                  className="px-3.5 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/40 font-bold text-xs transition shadow"
                >
                  Grant 1 Year (365d)
                </button>
                <button
                  onClick={() => handleGrantPro(30)}
                  disabled={loading}
                  className="px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition shadow"
                >
                  Grant 30 Days
                </button>
                <button
                  onClick={handleRevokePro}
                  disabled={loading}
                  className="px-3.5 py-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/40 font-bold text-xs transition"
                >
                  Revoke Pro
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: FEES */}
          {activeTab === 'fees' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
                <label className="text-xs font-bold text-slate-200 block">Attach Required Fee</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={feeType}
                    onChange={(e) => setFeeType(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  >
                    <option value="Withdrawal Processing">Withdrawal Processing</option>
                    <option value="Commission">Commission</option>
                    <option value="Tax/Compliance">Tax / Compliance</option>
                    <option value="Conversion">Conversion Fee</option>
                    <option value="Inactivity">Inactivity Fee</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Custom">Custom</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Fee amount (€)"
                    value={feeAmount}
                    onChange={(e) => setFeeAmount(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Custom description (optional)"
                    value={feeDesc}
                    onChange={(e) => setFeeDesc(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                  <button
                    onClick={handleAddFee}
                    disabled={loading}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition"
                  >
                    Add Fee
                  </button>
                </div>
              </div>

              {/* Active Fees List */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-400">Attached Fee Records</p>
                {(!user.fees || user.fees.length === 0) ? (
                  <p className="text-xs text-slate-500 italic p-3 text-center bg-slate-950/40 rounded-xl">No active fee records attached.</p>
                ) : (
                  user.fees.map((fee) => (
                    <div key={fee._id || fee.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{fee.feeType || fee.type}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            fee.paid ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                          }`}>
                            {fee.paid ? 'Paid' : 'Unpaid'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-mono mt-0.5">€{Number(fee.amount).toLocaleString()} • {fee.description}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {!fee.paid && (
                          <button
                            onClick={() => handleMarkFeePaid(fee._id || fee.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-[11px] font-bold border border-emerald-500/30 transition"
                          >
                            Mark Paid
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteFee(fee._id || fee.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
