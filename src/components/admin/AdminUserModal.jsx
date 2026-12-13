import React, { useState } from 'react';
import axios from 'axios';
import {
  X,
  DollarSign,
  TrendingUp,
  KeyRound,
  Sparkles,
  Receipt,
  Mail,
  Lock,
  Unlock,
  Ban,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Send,
  Sliders,
  Wallet,
  ArrowDownLeft,
  Layers
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'https://quantyrexmarkets-backend.vercel.app/api';

export const getCurrencySymbol = (currency) => {
  if (!currency) return '$';
  const c = String(currency).toUpperCase();
  if (c.includes('EUR') || c.includes('EURO')) return '€';
  if (c.includes('GBP') || c.includes('POUND')) return '£';
  if (c.includes('AUD')) return 'A$';
  if (c.includes('CAD')) return 'C$';
  if (c.includes('JPY') || c.includes('YEN')) return '¥';
  if (c.includes('CHF')) return 'CHF ';
  if (c.includes('NGN') || c.includes('NAIRA')) return '₦';
  if (c.includes('ZAR') || c.includes('RAND')) return 'R';
  if (c.includes('INR') || c.includes('RUPEE')) return '₹';
  if (c.includes('BRL')) return 'R$';
  return '$';
};

export const formatMoney = (amount, currency) => {
  const sym = getCurrencySymbol(currency);
  const formatted = Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return `${sym}${formatted}`;
};

export default function AdminUserModal({ isOpen, user, onClose, onUserUpdated }) {
  if (!isOpen || !user) return null;

  const [currentUser, setCurrentUser] = useState(user);
  const [activeTab, setActiveTab] = useState('finances');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  // Inputs
  const [depositAmount, setDepositAmount] = useState('');
  const [totalDepositsInput, setTotalDepositsInput] = useState('');
  const [profitAmount, setProfitAmount] = useState('');
  const [balanceAdjustment, setBalanceAdjustment] = useState('');
  const [minWithdrawalInput, setMinWithdrawalInput] = useState(user.minimumWithdrawal || 100);
  const [selectedPlan, setSelectedPlan] = useState(user.plan || 'BRONZE');

  // Fees & Messages
  const [feeType, setFeeType] = useState('Withdrawal Processing Fee');
  const [feeAmount, setFeeAmount] = useState('');
  const [feeDescription, setFeeDescription] = useState('');
  const [directMessageTitle, setDirectMessageTitle] = useState('');
  const [directMessageBody, setDirectMessageBody] = useState('');

  const currSym = getCurrencySymbol(currentUser.currency);
  const fullName = currentUser.firstName || currentUser.lastName
    ? `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim()
    : currentUser.name || currentUser.email?.split('@')[0] || 'Trader';

  const getAuthHeader = () => {
    const token = localStorage.getItem('token') || localStorage.getItem('adminToken');
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  const showNotify = (msg, type = 'success') => {
    setStatusMsg({ msg, type });
    setTimeout(() => setStatusMsg(null), 4000);
  };

  // Toggle Suspend / Block
  const handleToggleBlock = async () => {
    setLoading(true);
    try {
      const res = await axios.put(`${API_BASE}/admin/users/${currentUser._id}/block`, {}, getAuthHeader());
      const updated = res.data.user || { ...currentUser, isBlocked: !currentUser.isBlocked };
      setCurrentUser(updated);
      showNotify(`Account ${updated.isBlocked ? 'SUSPENDED' : 'ACTIVATED'}`);
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      showNotify(err.response?.data?.message || 'Failed to toggle account block', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Toggle Withdrawal Block
  const handleToggleWithdrawalBlock = async () => {
    setLoading(true);
    try {
      const res = await axios.put(`${API_BASE}/admin/users/${currentUser._id}/withdrawal-block`, {}, getAuthHeader());
      const updated = res.data.user || { ...currentUser, withdrawalBlocked: !currentUser.withdrawalBlocked };
      setCurrentUser(updated);
      showNotify(`Withdrawals ${updated.withdrawalBlocked ? 'FROZEN' : 'ALLOWED'}`);
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      showNotify(err.response?.data?.message || 'Failed to toggle withdrawal status', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Update Minimum Withdrawal
  const handleUpdateMinWithdrawal = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.put(
        `${API_BASE}/admin/users/${currentUser._id}/minimum-withdrawal`,
        { minimumWithdrawal: parseFloat(minWithdrawalInput) },
        getAuthHeader()
      );
      if (res.data.user) setCurrentUser(res.data.user);
      showNotify(`Minimum withdrawal set to ${currSym}${minWithdrawalInput}`);
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      showNotify('Failed to update minimum limit', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Update Plan / Tier
  const handleUpdatePlan = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.put(
        `${API_BASE}/admin/users/${currentUser._id}/plan`,
        { plan: selectedPlan },
        getAuthHeader()
      );
      if (res.data.user) setCurrentUser(res.data.user);
      showNotify(`Account Tier set to ${selectedPlan}`);
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      showNotify('Failed to update account tier', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Send Password Reset
  const handleSendPasswordReset = async () => {
    setLoading(true);
    try {
      await axios.post(`${API_BASE}/admin/users/${currentUser._id}/reset-password`, {}, getAuthHeader());
      showNotify('Password reset instructions generated.');
    } catch (err) {
      showNotify('Failed to initiate password reset', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Deposit Credit
  const handleAddDeposit = async (e) => {
    e.preventDefault();
    if (!depositAmount || isNaN(depositAmount) || Number(depositAmount) <= 0) return;
    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE}/admin/users/${currentUser._id}/add-deposit`,
        { amount: parseFloat(depositAmount) },
        getAuthHeader()
      );
      if (res.data.user) setCurrentUser(res.data.user);
      showNotify(`Credited deposit of ${currSym}${depositAmount}`);
      setDepositAmount('');
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      showNotify('Failed to record deposit', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Set / Reset Total Deposits
  const handleSetTotalDeposits = async (e, forcedZero = false) => {
    if (e) e.preventDefault();
    const val = forcedZero ? 0 : parseFloat(totalDepositsInput);
    if (isNaN(val) || val < 0) return;
    setLoading(true);
    try {
      const res = await axios.put(
        `${API_BASE}/admin/users/${currentUser._id}/total-deposits`,
        { totalDeposits: val },
        getAuthHeader()
      );
      if (res.data.user) setCurrentUser(res.data.user);
      showNotify(`Total deposits set to ${currSym}${val.toLocaleString()}`);
      setTotalDepositsInput('');
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      showNotify('Failed to update total deposits', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Profit Allocation
  const handleAddProfit = async (e) => {
    e.preventDefault();
    if (!profitAmount || isNaN(profitAmount)) return;
    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE}/admin/users/${currentUser._id}/profit`,
        { amount: parseFloat(profitAmount) },
        getAuthHeader()
      );
      if (res.data.user) setCurrentUser(res.data.user);
      showNotify(`Allocated profit of ${currSym}${profitAmount}`);
      setProfitAmount('');
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      showNotify('Failed to allocate profit', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Balance Override
  const handleSetBalance = async (e) => {
    e.preventDefault();
    if (!balanceAdjustment || isNaN(balanceAdjustment)) return;
    setLoading(true);
    try {
      const res = await axios.put(
        `${API_BASE}/admin/users/${currentUser._id}/balance`,
        { balance: parseFloat(balanceAdjustment) },
        getAuthHeader()
      );
      if (res.data.user) setCurrentUser(res.data.user);
      showNotify(`Balance updated to ${currSym}${balanceAdjustment}`);
      setBalanceAdjustment('');
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      showNotify('Failed to set balance', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Clearance Code
  const handleGenerateCode = async () => {
    setLoading(true);
    try {
      const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      const res = await axios.put(
        `${API_BASE}/admin/users/${currentUser._id}/withdrawal-code`,
        { withdrawalCode: randomCode, withdrawalCodeRequired: true },
        getAuthHeader()
      );
      if (res.data.user) setCurrentUser(res.data.user);
      showNotify(`Generated Code: ${randomCode}`);
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      showNotify('Failed to generate code', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Pro Subscription
  const handleGrantPro = async (days = 365) => {
    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE}/admin/users/${currentUser._id}/subscription/grant`,
        { plan: 'pro', days },
        getAuthHeader()
      );
      if (res.data.user) setCurrentUser(res.data.user);
      showNotify(`Granted Quantyrex Pro (${days}d)`);
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      showNotify('Failed to grant Pro', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRevokePro = async () => {
    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE}/admin/users/${currentUser._id}/subscription/revoke`,
        {},
        getAuthHeader()
      );
      if (res.data.user) setCurrentUser(res.data.user);
      showNotify('Quantyrex Pro revoked.');
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      showNotify('Failed to revoke Pro', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Fee Management
  const handleAddFee = async (e) => {
    e.preventDefault();
    if (!feeAmount || isNaN(feeAmount) || Number(feeAmount) <= 0) return;
    setLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE}/admin/users/${currentUser._id}/fees`,
        {
          type: feeType,
          amount: parseFloat(feeAmount),
          description: feeDescription || feeType
        },
        getAuthHeader()
      );
      if (res.data.user) setCurrentUser(res.data.user);
      showNotify(`Attached Fee (${currSym}${feeAmount})`);
      setFeeAmount('');
      setFeeDescription('');
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      showNotify('Failed to attach fee', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkFeePaid = async (feeId) => {
    setLoading(true);
    try {
      const res = await axios.put(
        `${API_BASE}/admin/users/${currentUser._id}/fees/${feeId}/paid`,
        {},
        getAuthHeader()
      );
      if (res.data.user) setCurrentUser(res.data.user);
      showNotify('Fee marked as PAID.');
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      showNotify('Failed to mark fee paid', 'error');
    } finally {
      setLoading(false);
    }
  };

  const isPro = currentUser.subscription?.plan === 'pro' || currentUser.isPro;
  const userDep = Number(currentUser.totalDeposits ?? currentUser.totalDeposit ?? currentUser.totalDeposited ?? 0);

  const tabs = [
    { id: 'finances', label: 'Finances', icon: DollarSign },
    { id: 'security', label: 'Security & Controls', icon: Lock },
    { id: 'code', label: 'Withdrawal Code', icon: KeyRound },
    { id: 'pro', label: 'Quantyrex Pro', icon: Sparkles },
    { id: 'fees', label: 'Fees', icon: Receipt },
    { id: 'message', label: 'Direct Message', icon: Mail }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fadeIn overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {statusMsg && (
          <div className="absolute top-4 right-4 z-50 px-4 py-2 rounded-xl text-xs font-semibold shadow-xl border flex items-center gap-2 bg-emerald-500/10 border-emerald-500/30 text-emerald-300">
            <CheckCircle2 className="w-4 h-4" />
            {statusMsg.msg}
          </div>
        )}

        {/* Header */}
        <div className="bg-slate-950 p-6 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white font-bold text-xl shadow-lg shrink-0 overflow-hidden">
              {currentUser.avatar ? (
                <img src={currentUser.avatar} alt={fullName} className="w-full h-full object-cover" />
              ) : (
                fullName.charAt(0).toUpperCase()
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-white">{fullName}</h2>
                {isPro && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                    PRO
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-300">
                  {currentUser.currency || 'USD'} ({currSym.trim()})
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{currentUser.email}</p>

              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${currentUser.isBlocked ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                  {currentUser.isBlocked ? 'SUSPENDED' : 'ACTIVE'}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${currentUser.withdrawalBlocked ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-300'}`}>
                  {currentUser.withdrawalBlocked ? 'WITHDRAWALS FROZEN' : 'WITHDRAWALS ACTIVE'}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-indigo-300 uppercase">
                  Tier: {currentUser.plan || 'BRONZE'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 justify-end">
            <button
              onClick={handleToggleBlock}
              disabled={loading}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                currentUser.isBlocked
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30'
              }`}
            >
              {currentUser.isBlocked ? <Unlock className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
              {currentUser.isBlocked ? 'Reactivate' : 'Suspend Account'}
            </button>
            <button onClick={onClose} className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Currency Financial Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-950/60 border-b border-slate-800 text-xs">
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
            <span className="text-slate-400 block mb-0.5">Portfolio Balance</span>
            <span className="text-base font-bold text-emerald-400 font-mono">
              {formatMoney(currentUser.balance, currentUser.currency)}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
            <span className="text-slate-400 block mb-0.5">Total Deposited</span>
            <span className="text-base font-bold text-white font-mono">
              {formatMoney(userDep, currentUser.currency)}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
            <span className="text-slate-400 block mb-0.5">Total Profit</span>
            <span className="text-base font-bold text-indigo-400 font-mono">
              {formatMoney(currentUser.totalProfit || 0, currentUser.currency)}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
            <span className="text-slate-400 block mb-0.5">Total Withdrawals</span>
            <span className="text-base font-bold text-rose-400 font-mono">
              {formatMoney(currentUser.totalWithdrawals || 0, currentUser.currency)}
            </span>
          </div>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center gap-1.5 px-6 pt-3 bg-slate-950/40 border-b border-slate-800 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition border-b-2 whitespace-nowrap ${
                  isActive
                    ? 'border-indigo-500 text-white bg-slate-900'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-400' : 'text-slate-500'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* 1. FINANCES */}
          {activeTab === 'finances' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
                <div className="flex items-center gap-2 text-white font-bold text-sm">
                  <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
                  Record New Deposit
                </div>
                <form onSubmit={handleAddDeposit} className="space-y-3">
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder={`Amount in ${currSym.trim()}`}
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                  />
                  <button type="submit" disabled={loading} className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition">
                    Credit Deposit ({currSym.trim()})
                  </button>
                </form>
              </div>

              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
                <div className="flex items-center gap-2 text-white font-bold text-sm">
                  <TrendingUp className="w-4 h-4 text-violet-400" />
                  Set / Reset Lifetime Deposits
                </div>
                <div className="space-y-3">
                  <input
                    type="number"
                    step="any"
                    placeholder={`New lifetime deposit (${currSym.trim()})`}
                    value={totalDepositsInput}
                    onChange={(e) => setTotalDepositsInput(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                  />
                  <div className="flex items-center gap-2">
                    <button onClick={(e) => handleSetTotalDeposits(e, true)} disabled={loading} type="button" className="flex-1 py-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 text-xs font-semibold">
                      Reset (to 0)
                    </button>
                    <button onClick={(e) => handleSetTotalDeposits(e, false)} disabled={loading || !totalDepositsInput} type="button" className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold">
                      Set Deposits
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
                <div className="flex items-center gap-2 text-white font-bold text-sm">
                  <TrendingUp className="w-4 h-4 text-indigo-400" />
                  Allocate Profit / Returns
                </div>
                <form onSubmit={handleAddProfit} className="space-y-3">
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder={`Profit amount (${currSym.trim()})`}
                    value={profitAmount}
                    onChange={(e) => setProfitAmount(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                  />
                  <button type="submit" disabled={loading} className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition">
                    Allocate Profit ({currSym.trim()})
                  </button>
                </form>
              </div>

              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4">
                <div className="flex items-center gap-2 text-white font-bold text-sm">
                  <Wallet className="w-4 h-4 text-amber-400" />
                  Direct Balance Override
                </div>
                <form onSubmit={handleSetBalance} className="space-y-3">
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder={`Exact balance figure (${currSym.trim()})`}
                    value={balanceAdjustment}
                    onChange={(e) => setBalanceAdjustment(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                  />
                  <button type="submit" disabled={loading} className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs transition">
                    Set Exact Balance
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* 2. SECURITY */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <span className="font-bold text-white text-sm flex items-center gap-2">
                    <Ban className="w-4 h-4 text-rose-400" /> Account Suspension
                  </span>
                  <p className="text-xs text-slate-400">Suspend trading, login, and deposit/withdrawal permissions.</p>
                  <button onClick={handleToggleBlock} disabled={loading} className={`w-full py-2.5 rounded-xl font-semibold text-xs ${currentUser.isBlocked ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'}`}>
                    {currentUser.isBlocked ? 'Reactivate Trader Account' : 'Suspend Trader Account'}
                  </button>
                </div>

                <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <span className="font-bold text-white text-sm flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-400" /> Freeze Withdrawals
                  </span>
                  <p className="text-xs text-slate-400">Prevent payout requests pending security verification.</p>
                  <button onClick={handleToggleWithdrawalBlock} disabled={loading} className={`w-full py-2.5 rounded-xl font-semibold text-xs ${currentUser.withdrawalBlocked ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'}`}>
                    {currentUser.withdrawalBlocked ? 'Unfreeze Withdrawals' : 'Freeze Withdrawals'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <span className="font-bold text-white text-sm flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-indigo-400" /> Minimum Withdrawal
                  </span>
                  <form onSubmit={handleUpdateMinWithdrawal} className="space-y-2">
                    <input
                      type="number"
                      required
                      value={minWithdrawalInput}
                      onChange={(e) => setMinWithdrawalInput(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs text-white"
                    />
                    <button type="submit" disabled={loading} className="w-full py-2 rounded-xl bg-slate-800 hover:bg-indigo-600 text-white font-semibold text-xs">
                      Update Minimum Limit
                    </button>
                  </form>
                </div>

                <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <span className="font-bold text-white text-sm flex items-center gap-2">
                    <Layers className="w-4 h-4 text-violet-400" /> Account Investment Tier
                  </span>
                  <form onSubmit={handleUpdatePlan} className="space-y-2">
                    <select
                      value={selectedPlan}
                      onChange={(e) => setSelectedPlan(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      <option value="BRONZE">BRONZE Tier</option>
                      <option value="SILVER">SILVER Tier</option>
                      <option value="GOLD">GOLD Tier</option>
                      <option value="PLATINUM">PLATINUM Tier</option>
                      <option value="DIAMOND">DIAMOND VIP</option>
                      <option value="ELITE">ELITE Institutional</option>
                    </select>
                    <button type="submit" disabled={loading} className="w-full py-2 rounded-xl bg-slate-800 hover:bg-indigo-600 text-white font-semibold text-xs">
                      Save Account Tier
                    </button>
                  </form>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-white">Password Reset</h4>
                  <p className="text-xs text-slate-400">Generate secure password reset token for {currentUser.email}.</p>
                </div>
                <button onClick={handleSendPasswordReset} disabled={loading} className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold">
                  Send Reset Link
                </button>
              </div>
            </div>
          )}

          {/* 3. CODE */}
          {activeTab === 'code' && (
            <div className="p-6 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4 text-center max-w-md mx-auto">
              <KeyRound className="w-10 h-10 text-indigo-400 mx-auto" />
              <h3 className="font-bold text-white">Withdrawal Security Clearance Code</h3>
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 font-mono text-2xl font-black text-indigo-400 tracking-widest">
                {currentUser.withdrawalCode || 'NONE SET'}
              </div>
              <button onClick={handleGenerateCode} disabled={loading} className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold">
                Generate New Code
              </button>
            </div>
          )}

          {/* 4. PRO */}
          {activeTab === 'pro' && (
            <div className="p-6 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-4 text-center max-w-md mx-auto">
              <Sparkles className="w-10 h-10 text-indigo-400 mx-auto" />
              <h3 className="font-bold text-white">Quantyrex Pro Membership</h3>
              <div className="p-3 rounded-xl bg-slate-900 text-xs font-bold text-indigo-400 uppercase">
                {isPro ? 'PRO ACTIVE' : 'STANDARD TIER'}
              </div>
              <div className="flex items-center gap-2 justify-center">
                <button onClick={() => handleGrantPro(365)} disabled={loading} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
                  Grant 1 Year
                </button>
                <button onClick={() => handleGrantPro(30)} disabled={loading} className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold">
                  Grant 30 Days
                </button>
                {isPro && (
                  <button onClick={handleRevokePro} disabled={loading} className="px-4 py-2 rounded-xl bg-rose-600/20 text-rose-300 text-xs font-semibold">
                    Revoke
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 5. FEES */}
          {activeTab === 'fees' && (
            <div className="space-y-4">
              <form onSubmit={handleAddFee} className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <h4 className="text-sm font-bold text-white">Attach Required Fee</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select value={feeType} onChange={(e) => setFeeType(e.target.value)} className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white">
                    <option value="Withdrawal Processing Fee">Withdrawal Processing Fee</option>
                    <option value="Account Commission">Account Commission</option>
                    <option value="Tax & Compliance Clearance">Tax & Compliance Clearance</option>
                    <option value="Currency Conversion Fee">Currency Conversion Fee</option>
                    <option value="Account Maintenance Fee">Account Maintenance Fee</option>
                  </select>
                  <input type="number" step="any" required placeholder={`Fee Amount (${currSym.trim()})`} value={feeAmount} onChange={(e) => setFeeAmount(e.target.value)} className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono" />
                </div>
                <button type="submit" disabled={loading} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
                  Attach Fee
                </button>
              </form>

              <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-slate-300">Attached Invoices</h4>
                {(!currentUser.fees || currentUser.fees.length === 0) ? (
                  <p className="text-xs text-slate-500">No attached fees.</p>
                ) : (
                  currentUser.fees.map((f) => (
                    <div key={f._id} className="py-2 flex items-center justify-between text-xs border-b border-slate-800/60">
                      <div>
                        <span className="text-white font-medium">{f.type}</span>
                        <div className="text-[11px] text-slate-400 font-mono">{formatMoney(f.amount, currentUser.currency)} &bull; {f.paid ? 'PAID' : 'PENDING'}</div>
                      </div>
                      {!f.paid && (
                        <button onClick={() => handleMarkFeePaid(f._id)} disabled={loading} className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-[11px]">
                          Mark Paid
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 6. MESSAGE */}
          {activeTab === 'message' && (
            <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
              <h4 className="text-sm font-bold text-white">Direct Trader Notice</h4>
              <input type="text" placeholder="Title" value={directMessageTitle} onChange={(e) => setDirectMessageTitle(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white" />
              <textarea rows={4} placeholder="Message content..." value={directMessageBody} onChange={(e) => setDirectMessageBody(e.target.value)} className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white" />
              <button onClick={async () => {
                if (!directMessageBody) return;
                setLoading(true);
                try {
                  await axios.post(`${API_BASE}/admin/users/${currentUser._id}/message`, { title: directMessageTitle || 'Notice', message: directMessageBody }, getAuthHeader());
                  showNotify('Notice delivered.');
                  setDirectMessageBody('');
                } finally { setLoading(false); }
              }} disabled={loading} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
                Send Notice
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
