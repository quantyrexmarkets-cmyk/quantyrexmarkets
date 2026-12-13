import React, { useState } from 'react';
import { formatCurrency, toUSD, convertAmount } from '../../utils/currency';
import {
  X,
  User,
  Shield,
  DollarSign,
  Lock,
  Unlock,
  Mail,
  Bell,
  CreditCard,
  Sparkles,
  Check,
  AlertCircle,
  RefreshCw,
  Key,
  Ban,
  CheckCircle2,
  Award,
  AlertTriangle
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://quantyrexmarkets-backend.vercel.app/api';

export default function AdminUserModal({ user, onClose, onUpdate, onRefreshUser }) {
  if (!user) return null;

  const [activeTab, setActiveTab] = useState('financials');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Input states
  const [balanceInput, setBalanceInput] = useState('');
  const [profitInput, setProfitInput] = useState('');
  const [depositCreditInput, setDepositCreditInput] = useState('');
  const [totalDepositsInput, setTotalDepositsInput] = useState('');
  const [minWithdrawalInput, setMinWithdrawalInput] = useState(user.minimumWithdrawal ?? '');
  const [selectedPlan, setSelectedPlan] = useState(user.plan || 'BRONZE');
  const [withdrawalCodeInput, setWithdrawalCodeInput] = useState(user.withdrawalCode || '');
  
  // Fee state
  const [feeType, setFeeType] = useState('Withdrawal Processing');
  const [feeAmount, setFeeAmount] = useState('');
  const [feeDescription, setFeeDescription] = useState('');

  // Notification state
  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');

  const userCurrency = user.currency || 'USD';
  const fullName = (user.firstName || user.lastName)
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim()
    : (user.name || 'Trader');

  const totalDepositsVal = user.totalDeposits ?? user.totalDeposit ?? user.totalDeposited ?? 0;

  const getHeaders = () => {
    const token = localStorage.getItem('token') || localStorage.getItem('quantyrex_admin_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  };

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback({ type: '', message: '' }), 4000);
  };

  // Helper for API calls
  const handleApiCall = async (url, method, body, successMsg) => {
    setLoading(true);
    try {
      const res = await fetch(url, {
        method,
        headers: getHeaders(),
        body: body ? JSON.stringify(body) : undefined
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Action failed');
      
      showFeedback('success', successMsg || 'Action completed successfully');
      if (onUpdate) onUpdate();
      if (onRefreshUser) onRefreshUser();
    } catch (err) {
      showFeedback('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  // Financial actions
  const handleSetBalance = () => {
    if (!balanceInput && balanceInput !== '0') return;
    const usdAmount = toUSD(parseFloat(balanceInput), userCurrency);
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/balance`, 'PUT', { balance: usdAmount }, 'Balance updated');
    setBalanceInput('');
  };

  const handleCreditProfit = () => {
    if (!profitInput) return;
    const usdAmount = toUSD(parseFloat(profitInput), userCurrency);
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/profit`, 'POST', { amount: usdAmount }, 'Profit credited');
    setProfitInput('');
  };

  const handleRecordDeposit = () => {
    if (!depositCreditInput) return;
    const usdAmount = toUSD(parseFloat(depositCreditInput), userCurrency);
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/add-deposit`, 'POST', { amount: usdAmount }, 'Deposit recorded');
    setDepositCreditInput('');
  };

  const handleOverwriteTotalDeposits = (valToSet) => {
    const rawVal = valToSet !== undefined ? valToSet : parseFloat(totalDepositsInput);
    if (isNaN(rawVal)) return;
    const usdAmount = toUSD(rawVal, userCurrency);
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/total-deposits`, 'PUT', { totalDeposits: usdAmount }, 'Total deposits updated');
    setTotalDepositsInput('');
  };

  // Security actions
  const handleToggleBlock = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/block`,
      'PUT',
      {},
      user.isBlocked ? 'Account unblocked' : 'Account suspended / blocked'
    );
  };

  const handleToggleWithdrawalBlock = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/withdrawal-block`,
      'PUT',
      {},
      user.withdrawalBlocked ? 'Withdrawals unlocked' : 'Withdrawals frozen / locked'
    );
  };

  const handleSetMinWithdrawal = () => {
    const val = parseFloat(minWithdrawalInput) || 0;
    const usdAmount = toUSD(val, userCurrency);
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/minimum-withdrawal`, 'PUT', { minimumWithdrawal: usdAmount }, 'Minimum withdrawal updated');
  };

  const handleSetPlan = (plan) => {
    setSelectedPlan(plan);
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/plan`, 'PUT', { plan }, `Investment tier updated to ${plan}`);
  };

  const handleSetWithdrawalCode = () => {
    if (!withdrawalCodeInput) return;
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/withdrawal-code`, 'PUT', { withdrawalCode: withdrawalCodeInput, withdrawalCodeRequired: true }, 'Clearance code set');
  };

  const handleSendWithdrawalCode = () => {
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/send-withdrawal-code`, 'POST', {}, 'Clearance code dispatched via email');
  };

  const handleResetPassword = () => {
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/reset-password`, 'POST', {}, 'Password reset email sent');
  };

  // Pro Subscription
  const handleGrantPro = (days) => {
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/subscription/grant`, 'POST', { plan: 'pro', days }, `Quantyrex Pro granted for ${days} days`);
  };

  const handleRevokePro = () => {
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/subscription/revoke`, 'POST', {}, 'Quantyrex Pro revoked');
  };

  // Fees
  const handleAddFee = () => {
    if (!feeAmount) return;
    const usdAmount = toUSD(parseFloat(feeAmount), userCurrency);
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/fees`,
      'POST',
      { type: feeType, amount: usdAmount, description: feeDescription },
      'Fee invoice attached'
    );
    setFeeAmount('');
    setFeeDescription('');
  };

  const handleMarkFeePaid = (feeId) => {
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/fees/${feeId}/paid`, 'PUT', {}, 'Fee marked as paid');
  };

  // Notification
  const handleSendMessage = () => {
    if (!msgTitle || !msgBody) return;
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/message`,
      'POST',
      { title: msgTitle, message: msgBody },
      'Notification dispatched to trader'
    );
    setMsgTitle('');
    setMsgBody('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        
        {/* Top Header Card */}
        <div className="p-5 sm:p-6 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={fullName}
                className="w-14 h-14 rounded-full object-cover border-2 border-cyan-500/40 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-bold text-xl shrink-0">
                {fullName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-white truncate">{fullName}</h2>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  {user.plan || 'BRONZE'}
                </span>
                {user.isBlocked && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
                    Suspended
                  </span>
                )}
                {user.withdrawalBlocked && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    Withdrawals Frozen
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-400 truncate">{user.email}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-800 rounded-xl transition border border-slate-700/60 shrink-0"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Global Feedback Banner */}
        {feedback.message && (
          <div className={`px-6 py-2.5 text-sm flex items-center gap-2 font-medium ${
            feedback.type === 'success' ? 'bg-emerald-500/10 text-emerald-400 border-b border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-b border-red-500/20'
          }`}>
            {feedback.type === 'success' ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* KPI Mini-Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-4 bg-slate-900/60 border-b border-slate-800 text-center text-xs">
          <div className="p-2 rounded-lg bg-slate-950/40 border border-slate-800/60">
            <span className="text-slate-400 block mb-0.5">Balance</span>
            <span className="text-sm font-bold text-white">{formatCurrency(user.balance || 0, userCurrency)}</span>
          </div>
          <div className="p-2 rounded-lg bg-slate-950/40 border border-slate-800/60">
            <span className="text-slate-400 block mb-0.5">Total Deposits</span>
            <span className="text-sm font-bold text-emerald-400">{formatCurrency(totalDepositsVal, userCurrency)}</span>
          </div>
          <div className="p-2 rounded-lg bg-slate-950/40 border border-slate-800/60">
            <span className="text-slate-400 block mb-0.5">Total Profit</span>
            <span className="text-sm font-bold text-cyan-400">{formatCurrency(user.totalProfit || 0, userCurrency)}</span>
          </div>
          <div className="p-2 rounded-lg bg-slate-950/40 border border-slate-800/60">
            <span className="text-slate-400 block mb-0.5">Native Currency</span>
            <span className="text-sm font-bold text-amber-400">{userCurrency}</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-4 pt-3 pb-2 border-b border-slate-800 overflow-x-auto bg-slate-950/40 shrink-0">
          {[
            { id: 'financials', label: 'Financials & Balances', icon: DollarSign },
            { id: 'security', label: 'Security & Restrictions', icon: Shield },
            { id: 'fees', label: 'Fees & Invoices', icon: CreditCard },
            { id: 'pro', label: 'Quantyrex Pro', icon: Sparkles },
            { id: 'notify', label: 'Direct Notification', icon: Bell }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  isActive
                    ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content Body (Scrollable) */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* TAB 1: FINANCIALS */}
          {activeTab === 'financials' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Overwrite Balance */}
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Set Account Balance</label>
                    <span className="text-xs text-slate-500">In {userCurrency}</span>
                  </div>
                  <p className="text-xs text-slate-400 mb-3">Directly overwrite the client's current live balance.</p>
                </div>
                <div className="space-y-2">
                  <input
                    type="number"
                    step="any"
                    placeholder={`e.g. 5000 (${userCurrency})`}
                    value={balanceInput}
                    onChange={(e) => setBalanceInput(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    onClick={handleSetBalance}
                    disabled={loading || balanceInput === ''}
                    className="w-full py-2 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-semibold rounded-lg text-xs transition"
                  >
                    Update Balance
                  </button>
                </div>
              </div>

              {/* Credit Profit */}
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Credit Trade Profit</label>
                    <span className="text-xs text-slate-500">In {userCurrency}</span>
                  </div>
                  <p className="text-xs text-slate-400 mb-3">Adds profit to balance and increments total profit metrics.</p>
                </div>
                <div className="space-y-2">
                  <input
                    type="number"
                    step="any"
                    placeholder={`e.g. 1250 (${userCurrency})`}
                    value={profitInput}
                    onChange={(e) => setProfitInput(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    onClick={handleCreditProfit}
                    disabled={loading || !profitInput}
                    className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold rounded-lg text-xs transition"
                  >
                    Credit Profit
                  </button>
                </div>
              </div>

              {/* Record Deposit */}
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Record Deposit</label>
                    <span className="text-xs text-slate-500">In {userCurrency}</span>
                  </div>
                  <p className="text-xs text-slate-400 mb-3">Credits balance & increments cumulative deposit total.</p>
                </div>
                <div className="space-y-2">
                  <input
                    type="number"
                    step="any"
                    placeholder={`e.g. 2000 (${userCurrency})`}
                    value={depositCreditInput}
                    onChange={(e) => setDepositCreditInput(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    onClick={handleRecordDeposit}
                    disabled={loading || !depositCreditInput}
                    className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-semibold rounded-lg text-xs transition"
                  >
                    Credit as Deposit
                  </button>
                </div>
              </div>

              {/* Total Deposits Overwrite & Reset */}
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Set Deposits (Overwrite)</label>
                    <span className="text-xs text-slate-500">In {userCurrency}</span>
                  </div>
                  <p className="text-xs text-slate-400 mb-3">Directly overwrite the cumulative total deposits metric.</p>
                </div>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="any"
                      placeholder={`e.g. 10000`}
                      value={totalDepositsInput}
                      onChange={(e) => setTotalDepositsInput(e.target.value)}
                      className="flex-1 bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                    <button
                      onClick={() => handleOverwriteTotalDeposits()}
                      disabled={loading || totalDepositsInput === ''}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-lg text-xs transition"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => handleOverwriteTotalDeposits(0)}
                      disabled={loading}
                      className="px-3 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 font-semibold rounded-lg text-xs transition"
                      title="Reset Total Deposits to 0"
                    >
                      Reset (0)
                    </button>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: SECURITY & CONTROLS */}
          {activeTab === 'security' && (
            <div className="space-y-4">
              
              {/* Account Restrictions Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Account Suspension */}
                <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <Ban className="w-4 h-4 text-red-400" /> Account Suspension
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">
                      {user.isBlocked ? 'Account is currently blocked and cannot trade.' : 'Account is active.'}
                    </p>
                  </div>
                  <button
                    onClick={handleToggleBlock}
                    disabled={loading}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold transition shrink-0 ${
                      user.isBlocked
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30'
                        : 'bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30'
                    }`}
                  >
                    {user.isBlocked ? 'Unblock Account' : 'Suspend Account'}
                  </button>
                </div>

                {/* Freeze Withdrawals */}
                <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <Lock className="w-4 h-4 text-amber-400" /> Withdrawal Lock
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">
                      {user.withdrawalBlocked ? 'Withdrawal portal locked for this client.' : 'Withdrawals are currently permitted.'}
                    </p>
                  </div>
                  <button
                    onClick={handleToggleWithdrawalBlock}
                    disabled={loading}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold transition shrink-0 ${
                      user.withdrawalBlocked
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30 hover:bg-amber-500/30'
                    }`}
                  >
                    {user.withdrawalBlocked ? 'Unlock Withdrawals' : 'Freeze Withdrawals'}
                  </button>
                </div>

              </div>

              {/* Investment Tier Selection */}
              <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-2 flex items-center gap-2">
                  <Award className="w-4 h-4 text-cyan-400" /> Investment Tier Plan
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                  {['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND', 'ELITE'].map((tier) => (
                    <button
                      key={tier}
                      onClick={() => handleSetPlan(tier)}
                      className={`p-2.5 rounded-lg text-xs font-bold border transition text-center ${
                        (user.plan || 'BRONZE') === tier
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500 shadow-sm'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              </div>

              {/* Minimum Withdrawal & Clearance PIN */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Minimum Withdrawal */}
                <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block">
                    Minimum Withdrawal Limit ({userCurrency})
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="any"
                      placeholder={`e.g. 500`}
                      value={minWithdrawalInput}
                      onChange={(e) => setMinWithdrawalInput(e.target.value)}
                      className="flex-1 bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                    />
                    <button
                      onClick={handleSetMinWithdrawal}
                      disabled={loading}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-lg text-xs transition"
                    >
                      Save Limit
                    </button>
                  </div>
                </div>

                {/* Clearance Code / PIN */}
                <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block flex items-center justify-between">
                    <span>Withdrawal Clearance Code</span>
                    {user.withdrawalCode && <span className="text-emerald-400 font-mono text-xs font-semibold">Active: {user.withdrawalCode}</span>}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g. QX-94812"
                      value={withdrawalCodeInput}
                      onChange={(e) => setWithdrawalCodeInput(e.target.value)}
                      className="flex-1 bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500 font-mono"
                    />
                    <button
                      onClick={handleSetWithdrawalCode}
                      disabled={loading || !withdrawalCodeInput}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-lg text-xs transition"
                    >
                      Set Code
                    </button>
                    <button
                      onClick={handleSendWithdrawalCode}
                      disabled={loading}
                      className="px-3 py-2 bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30 font-semibold rounded-lg text-xs transition"
                      title="Send code via email"
                    >
                      Email PIN
                    </button>
                  </div>
                </div>

              </div>

              {/* Password Reset Trigger */}
              <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Key className="w-4 h-4 text-cyan-400" /> Password Reset Trigger
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">Dispatches an instant secure password reset email link to {user.email}.</p>
                </div>
                <button
                  onClick={handleResetPassword}
                  disabled={loading}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl text-xs transition border border-slate-700/60"
                >
                  Send Reset Link
                </button>
              </div>

            </div>
          )}

          {/* TAB 3: FEES & INVOICES */}
          {activeTab === 'fees' && (
            <div className="space-y-4">
              
              {/* Attach Fee Form */}
              <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
                <h4 className="text-sm font-bold text-white">Attach Required Account Fee</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Fee Category</label>
                    <select
                      value={feeType}
                      onChange={(e) => setFeeType(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                    >
                      <option value="Withdrawal Processing">Withdrawal Processing</option>
                      <option value="Commission">Commission</option>
                      <option value="Tax/Compliance">Tax / Compliance Clearance</option>
                      <option value="Conversion">Currency Conversion</option>
                      <option value="Inactivity">Inactivity Surcharge</option>
                      <option value="Maintenance">Maintenance</option>
                      <option value="Custom">Custom Invoice</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Amount ({userCurrency})</label>
                    <input
                      type="number"
                      step="any"
                      placeholder={`e.g. 250`}
                      value={feeAmount}
                      onChange={(e) => setFeeAmount(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1">Custom Description / Reason</label>
                  <input
                    type="text"
                    placeholder="e.g. International wire settlement clearance"
                    value={feeDescription}
                    onChange={(e) => setFeeDescription(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <button
                  onClick={handleAddFee}
                  disabled={loading || !feeAmount}
                  className="w-full py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold rounded-lg text-xs transition disabled:opacity-50"
                >
                  Attach Fee to Trader Account
                </button>
              </div>

              {/* Active Fees Listing */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Attached Fees</h4>
                {(!user.fees || user.fees.length === 0) ? (
                  <p className="text-xs text-slate-500 p-4 bg-slate-950/40 rounded-xl border border-slate-800 text-center">
                    No active or outstanding fee requirements attached to this user.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {user.fees.map((fee, idx) => (
                      <div key={fee._id || idx} className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl flex items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">{fee.type}</span>
                            <span className="text-sm font-bold text-amber-400">{formatCurrency(fee.amount, userCurrency)}</span>
                            {fee.paid ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400">PAID</span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500/20 text-red-400">UNPAID</span>
                            )}
                          </div>
                          {fee.description && <p className="text-xs text-slate-400 mt-0.5">{fee.description}</p>}
                        </div>

                        {!fee.paid && (
                          <button
                            onClick={() => handleMarkFeePaid(fee._id)}
                            disabled={loading}
                            className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-xs font-semibold transition shrink-0"
                          >
                            Mark Paid
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 4: QUANTYREX PRO */}
          {activeTab === 'pro' && (
            <div className="p-5 bg-slate-950/60 border border-slate-800 rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-400" /> Quantyrex Pro Membership Status
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    {user.isPro ? 'Client has an active Quantyrex Pro subscription.' : 'Client currently on standard tier.'}
                  </p>
                </div>
                {user.isPro ? (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    PRO ACTIVE
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700">
                    STANDARD
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <button
                  onClick={() => handleGrantPro(365)}
                  disabled={loading}
                  className="py-2.5 px-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl text-xs transition text-center"
                >
                  Grant Pro (1 Year / 365d)
                </button>
                <button
                  onClick={() => handleGrantPro(30)}
                  disabled={loading}
                  className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl text-xs transition text-center border border-slate-700"
                >
                  Grant Pro (30 Days)
                </button>
                <button
                  onClick={handleRevokePro}
                  disabled={loading}
                  className="py-2.5 px-4 bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 font-semibold rounded-xl text-xs transition text-center"
                >
                  Revoke Pro
                </button>
              </div>
            </div>
          )}

          {/* TAB 5: DIRECT NOTIFICATION */}
          {activeTab === 'notify' && (
            <div className="p-5 bg-slate-950/60 border border-slate-800 rounded-xl space-y-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-cyan-400" /> Send Notification to Trader Dashboard
              </h4>
              <p className="text-xs text-slate-400">
                Pushes a direct priority alert into the trader's dashboard inbox.
              </p>

              <div className="space-y-3 pt-1">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Subject / Header</label>
                  <input
                    type="text"
                    placeholder="e.g. Account Clearance Update"
                    value={msgTitle}
                    onChange={(e) => setMsgTitle(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Message Content</label>
                  <textarea
                    rows={4}
                    placeholder="Enter detailed message for the client..."
                    value={msgBody}
                    onChange={(e) => setMsgBody(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <button
                  onClick={handleSendMessage}
                  disabled={loading || !msgTitle || !msgBody}
                  className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl text-xs transition disabled:opacity-50"
                >
                  Dispatch Dashboard Notification
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span>User ID: <span className="font-mono text-slate-400">{user._id}</span></span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
