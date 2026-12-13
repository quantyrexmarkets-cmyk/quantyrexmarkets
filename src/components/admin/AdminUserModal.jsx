import React, { useState } from 'react';
import { formatCurrency, toUSD } from '../../utils/currency';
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
  Key,
  Ban,
  Award,
  RefreshCw
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://quantyrexmarkets-backend.vercel.app/api';

export default function AdminUserModal({ user, onClose, onUpdate, onRefreshUser }) {
  if (!user) return null;

  const [activeTab, setActiveTab] = useState('financials');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Financial inputs
  const [balanceInput, setBalanceInput] = useState('');
  const [profitInput, setProfitInput] = useState('');
  const [depositCreditInput, setDepositCreditInput] = useState('');
  const [totalDepositsInput, setTotalDepositsInput] = useState('');
  const [minWithdrawalInput, setMinWithdrawalInput] = useState(user.minimumWithdrawal ?? '');
  const [selectedPlan, setSelectedPlan] = useState(user.plan || 'BRONZE');
  
  // 6-digit numeric withdrawal PIN
  const [withdrawalCodeInput, setWithdrawalCodeInput] = useState(user.withdrawalCode ? String(user.withdrawalCode) : '');
  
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

  // Financial Actions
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

  // Security & Restrictions
  const handleToggleBlock = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/block`,
      'PUT',
      {},
      user.isBlocked ? 'Account unblocked' : 'Account suspended'
    );
  };

  const handleToggleWithdrawalBlock = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/withdrawal-block`,
      'PUT',
      {},
      user.withdrawalBlocked ? 'Withdrawals unlocked' : 'Withdrawals frozen'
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

  // 6-digit numeric PIN
  const handleGenerateRandomPin = () => {
    const randomPin = Math.floor(100000 + Math.random() * 900000).toString();
    setWithdrawalCodeInput(randomPin);
  };

  const handleSetWithdrawalCode = () => {
    if (!withdrawalCodeInput || withdrawalCodeInput.length !== 6) {
      showFeedback('error', 'PIN must be exactly 6 digits');
      return;
    }
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/withdrawal-code`,
      'PUT',
      { withdrawalCode: withdrawalCodeInput, withdrawalCodeRequired: true },
      '6-digit PIN activated'
    );
  };

  const handleSendWithdrawalCode = () => {
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/send-withdrawal-code`, 'POST', {}, '6-digit PIN dispatched via email');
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-black/85 backdrop-blur-sm overflow-hidden">
      {/* Explicit height & min-h-0 prevents mobile flex collapse */}
      <div className="relative w-full max-w-2xl bg-[#0c101a] border border-slate-800 rounded-2xl shadow-2xl overflow-hidden h-[90vh] max-h-[820px] flex flex-col text-slate-200">
        
        {/* Header */}
        <div className="px-5 py-4 bg-[#090d16] border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={fullName}
                className="w-11 h-11 rounded-full object-cover border border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200 font-bold text-base shrink-0">
                {fullName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-white tracking-tight truncate">{fullName}</h2>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                  {user.plan || 'BRONZE'}
                </span>
                {user.isBlocked && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                    Suspended
                  </span>
                )}
                {user.withdrawalBlocked && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    Withdrawals Frozen
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 truncate mt-0.5">{user.email}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition border border-slate-800 shrink-0"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Alert */}
        {feedback.message && (
          <div className={`px-5 py-2 text-xs flex items-center gap-2 font-medium border-b shrink-0 ${
            feedback.type === 'success' 
              ? 'bg-emerald-950/40 text-emerald-300 border-emerald-900/50' 
              : 'bg-rose-950/40 text-rose-300 border-rose-900/50'
          }`}>
            {feedback.type === 'success' ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Metrics Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-5 py-3 bg-[#090d16]/60 border-b border-slate-800/80 text-xs shrink-0">
          <div className="p-2 rounded-lg bg-[#111726]/80 border border-slate-800/70">
            <span className="text-slate-400 block text-[10px] font-medium">Balance</span>
            <span className="text-xs sm:text-sm font-bold text-white mt-0.5 block truncate">{formatCurrency(user.balance || 0, userCurrency)}</span>
          </div>
          <div className="p-2 rounded-lg bg-[#111726]/80 border border-slate-800/70">
            <span className="text-slate-400 block text-[10px] font-medium">Total Deposits</span>
            <span className="text-xs sm:text-sm font-bold text-slate-200 mt-0.5 block truncate">{formatCurrency(totalDepositsVal, userCurrency)}</span>
          </div>
          <div className="p-2 rounded-lg bg-[#111726]/80 border border-slate-800/70">
            <span className="text-slate-400 block text-[10px] font-medium">Total Profit</span>
            <span className="text-xs sm:text-sm font-bold text-emerald-400 mt-0.5 block truncate">{formatCurrency(user.totalProfit || 0, userCurrency)}</span>
          </div>
          <div className="p-2 rounded-lg bg-[#111726]/80 border border-slate-800/70">
            <span className="text-slate-400 block text-[10px] font-medium">Native Currency</span>
            <span className="text-xs sm:text-sm font-bold text-slate-200 mt-0.5 block truncate">{userCurrency}</span>
          </div>
        </div>

        {/* Navigation Tabs - Wrapping cleanly without horizontal scroll */}
        <div className="flex flex-wrap items-center gap-1.5 px-5 py-2.5 border-b border-slate-800/80 bg-[#090d16]/30 shrink-0">
          {[
            { id: 'financials', label: 'Financials & Balance', icon: DollarSign },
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
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                  isActive
                    ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                    : 'bg-transparent border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content Body - min-h-0 prevents flex collapse, guaranteed visible and scrollable */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0 space-y-4">
          
          {/* TAB 1: FINANCIALS */}
          {activeTab === 'financials' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              
              {/* Set Balance */}
              <div className="bg-[#101625] border border-slate-800/90 rounded-xl p-3.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-200">Set Account Balance</label>
                    <span className="text-[10px] text-slate-400">In {userCurrency}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-2.5">Directly overwrite the client's current balance.</p>
                </div>
                <div className="space-y-2">
                  <input
                    type="number"
                    step="any"
                    placeholder={`e.g. 5000`}
                    value={balanceInput}
                    onChange={(e) => setBalanceInput(e.target.value)}
                    className="w-full bg-[#090d16] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    onClick={handleSetBalance}
                    disabled={loading || balanceInput === ''}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-medium rounded-lg text-xs transition"
                  >
                    Update Balance
                  </button>
                </div>
              </div>

              {/* Credit Profit */}
              <div className="bg-[#101625] border border-slate-800/90 rounded-xl p-3.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-200">Credit Trade Profit</label>
                    <span className="text-[10px] text-slate-400">In {userCurrency}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-2.5">Increments balance and cumulative total profit.</p>
                </div>
                <div className="space-y-2">
                  <input
                    type="number"
                    step="any"
                    placeholder={`e.g. 1200`}
                    value={profitInput}
                    onChange={(e) => setProfitInput(e.target.value)}
                    className="w-full bg-[#090d16] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    onClick={handleCreditProfit}
                    disabled={loading || !profitInput}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium rounded-lg text-xs transition"
                  >
                    Credit Profit
                  </button>
                </div>
              </div>

              {/* Record Deposit */}
              <div className="bg-[#101625] border border-slate-800/90 rounded-xl p-3.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-200">Record Deposit</label>
                    <span className="text-[10px] text-slate-400">In {userCurrency}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-2.5">Credits balance & increments total deposits.</p>
                </div>
                <div className="space-y-2">
                  <input
                    type="number"
                    step="any"
                    placeholder={`e.g. 2500`}
                    value={depositCreditInput}
                    onChange={(e) => setDepositCreditInput(e.target.value)}
                    className="w-full bg-[#090d16] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    onClick={handleRecordDeposit}
                    disabled={loading || !depositCreditInput}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white border border-slate-700 font-medium rounded-lg text-xs transition"
                  >
                    Credit as Deposit
                  </button>
                </div>
              </div>

              {/* Total Deposits Overwrite & Reset */}
              <div className="bg-[#101625] border border-slate-800/90 rounded-xl p-3.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-200">Set Deposits (Overwrite)</label>
                    <span className="text-[10px] text-slate-400">In {userCurrency}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-2.5">Directly overwrite cumulative total deposits.</p>
                </div>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="any"
                      placeholder={`e.g. 10000`}
                      value={totalDepositsInput}
                      onChange={(e) => setTotalDepositsInput(e.target.value)}
                      className="flex-1 bg-[#090d16] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                    <button
                      onClick={() => handleOverwriteTotalDeposits()}
                      disabled={loading || totalDepositsInput === ''}
                      className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-lg text-xs transition"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => handleOverwriteTotalDeposits(0)}
                      disabled={loading}
                      className="px-2.5 py-2 bg-rose-950/40 hover:bg-rose-900/50 text-rose-300 border border-rose-800/60 font-medium rounded-lg text-xs transition"
                      title="Reset deposits to 0"
                    >
                      Reset (0)
                    </button>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: SECURITY & RESTRICTIONS */}
          {activeTab === 'security' && (
            <div className="space-y-3.5">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Suspension */}
                <div className="p-3.5 bg-[#101625] border border-slate-800 rounded-xl flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Ban className="w-3.5 h-3.5 text-rose-400" /> Account Suspension
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {user.isBlocked ? 'Account is currently suspended.' : 'Account is active and unrestricted.'}
                    </p>
                  </div>
                  <button
                    onClick={handleToggleBlock}
                    disabled={loading}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition shrink-0 ${
                      user.isBlocked
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20'
                    }`}
                  >
                    {user.isBlocked ? 'Unblock' : 'Suspend'}
                  </button>
                </div>

                {/* Freeze Withdrawals */}
                <div className="p-3.5 bg-[#101625] border border-slate-800 rounded-xl flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-400" /> Withdrawal Freeze
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {user.withdrawalBlocked ? 'Withdrawal portal is locked.' : 'Withdrawals are currently active.'}
                    </p>
                  </div>
                  <button
                    onClick={handleToggleWithdrawalBlock}
                    disabled={loading}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition shrink-0 ${
                      user.withdrawalBlocked
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/20 hover:bg-amber-500/20'
                    }`}
                  >
                    {user.withdrawalBlocked ? 'Unlock' : 'Freeze'}
                  </button>
                </div>
              </div>

              {/* Investment Tier Selection */}
              <div className="p-3.5 bg-[#101625] border border-slate-800 rounded-xl">
                <label className="text-xs font-semibold text-slate-300 block mb-2 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-blue-400" /> Account Investment Tier
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND', 'ELITE'].map((tier) => (
                    <button
                      key={tier}
                      onClick={() => handleSetPlan(tier)}
                      className={`p-2 rounded-lg text-[11px] font-bold border transition text-center ${
                        (user.plan || 'BRONZE') === tier
                          ? 'bg-blue-600/20 text-blue-300 border-blue-500'
                          : 'bg-[#090d16] border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              </div>

              {/* Minimum Limit & Direct 6-Digit Numeric PIN */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="p-3.5 bg-[#101625] border border-slate-800 rounded-xl space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 block">
                    Minimum Withdrawal ({userCurrency})
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="any"
                      placeholder={`e.g. 500`}
                      value={minWithdrawalInput}
                      onChange={(e) => setMinWithdrawalInput(e.target.value)}
                      className="flex-1 bg-[#090d16] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                    />
                    <button
                      onClick={handleSetMinWithdrawal}
                      disabled={loading}
                      className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-lg text-xs transition border border-slate-700"
                    >
                      Save
                    </button>
                  </div>
                </div>

                {/* 6-Digit PIN - Numeric Only with 1-Click Generator */}
                <div className="p-3.5 bg-[#101625] border border-slate-800 rounded-xl space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 block flex items-center justify-between">
                    <span>6-Digit Clearance PIN</span>
                    {user.withdrawalCode && (
                      <span className="text-emerald-400 font-mono text-xs font-bold tracking-wider">
                        Active: {user.withdrawalCode}
                      </span>
                    )}
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      maxLength={6}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="123456"
                      value={withdrawalCodeInput}
                      onChange={(e) => setWithdrawalCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-24 bg-[#090d16] border border-slate-700/80 rounded-lg px-2 py-2 text-xs text-white focus:outline-none focus:border-blue-500 font-mono tracking-widest text-center"
                    />
                    <button
                      type="button"
                      onClick={handleGenerateRandomPin}
                      className="px-2 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium border border-slate-700"
                      title="Generate random 6-digit PIN"
                    >
                      Generate
                    </button>
                    <button
                      onClick={handleSetWithdrawalCode}
                      disabled={loading || !withdrawalCodeInput || withdrawalCodeInput.length !== 6}
                      className="px-2.5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-lg text-xs transition border border-slate-700 disabled:opacity-50"
                    >
                      Set
                    </button>
                    <button
                      onClick={handleSendWithdrawalCode}
                      disabled={loading}
                      className="px-2.5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-lg text-xs transition"
                      title="Send PIN via email"
                    >
                      Email PIN
                    </button>
                  </div>
                </div>
              </div>

              {/* Password Reset */}
              <div className="p-3.5 bg-[#101625] border border-slate-800 rounded-xl flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-slate-400" /> Password Reset Trigger
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">Dispatches an instant secure reset link to {user.email}.</p>
                </div>
                <button
                  onClick={handleResetPassword}
                  disabled={loading}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-lg text-xs transition border border-slate-700"
                >
                  Send Reset
                </button>
              </div>

            </div>
          )}

          {/* TAB 3: FEES & INVOICES */}
          {activeTab === 'fees' && (
            <div className="space-y-3.5">
              
              <div className="p-3.5 bg-[#101625] border border-slate-800 rounded-xl space-y-2.5">
                <h4 className="text-xs font-bold text-white">Attach Required Account Fee</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Fee Category</label>
                    <select
                      value={feeType}
                      onChange={(e) => setFeeType(e.target.value)}
                      className="w-full bg-[#090d16] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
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
                    <label className="text-[10px] text-slate-400 block mb-1">Amount ({userCurrency})</label>
                    <input
                      type="number"
                      step="any"
                      placeholder={`e.g. 250`}
                      value={feeAmount}
                      onChange={(e) => setFeeAmount(e.target.value)}
                      className="w-full bg-[#090d16] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Description / Memo</label>
                  <input
                    type="text"
                    placeholder="e.g. Required international wire settlement fee"
                    value={feeDescription}
                    onChange={(e) => setFeeDescription(e.target.value)}
                    className="w-full bg-[#090d16] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <button
                  onClick={handleAddFee}
                  disabled={loading || !feeAmount}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-lg text-xs transition disabled:opacity-50"
                >
                  Attach Fee to Trader Account
                </button>
              </div>

              {/* Fee List */}
              <div className="space-y-2">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Attached Fees</h4>
                {(!user.fees || user.fees.length === 0) ? (
                  <p className="text-xs text-slate-500 p-3 bg-[#101625]/50 rounded-xl border border-slate-800 text-center">
                    No active fee requirements attached to this user.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {user.fees.map((fee, idx) => (
                      <div key={fee._id || idx} className="p-2.5 bg-[#101625] border border-slate-800 rounded-xl flex items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-white">{fee.type}</span>
                            <span className="text-xs font-bold text-slate-200">{formatCurrency(fee.amount, userCurrency)}</span>
                            {fee.paid ? (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">PAID</span>
                            ) : (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">UNPAID</span>
                            )}
                          </div>
                          {fee.description && <p className="text-[10px] text-slate-400 mt-0.5">{fee.description}</p>}
                        </div>

                        {!fee.paid && (
                          <button
                            onClick={() => handleMarkFeePaid(fee._id)}
                            disabled={loading}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-medium transition shrink-0"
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
            <div className="p-4 bg-[#101625] border border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-blue-400" /> Quantyrex Pro Membership Status
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {user.isPro ? 'Client has an active Quantyrex Pro subscription.' : 'Client currently on standard tier.'}
                  </p>
                </div>
                {user.isPro ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    PRO ACTIVE
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-800 text-slate-400 border border-slate-700">
                    STANDARD
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                <button
                  onClick={() => handleGrantPro(365)}
                  disabled={loading}
                  className="py-2 px-3 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-lg text-xs transition text-center"
                >
                  Grant Pro (1 Year)
                </button>
                <button
                  onClick={() => handleGrantPro(30)}
                  disabled={loading}
                  className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium rounded-lg text-xs transition text-center"
                >
                  Grant Pro (30 Days)
                </button>
                <button
                  onClick={handleRevokePro}
                  disabled={loading}
                  className="py-2 px-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 font-medium rounded-lg text-xs transition text-center"
                >
                  Revoke Pro
                </button>
              </div>
            </div>
          )}

          {/* TAB 5: DIRECT NOTIFICATION */}
          {activeTab === 'notify' && (
            <div className="p-4 bg-[#101625] border border-slate-800 rounded-xl space-y-2.5">
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-blue-400" /> Send Notification to Trader Dashboard
              </h4>
              <p className="text-[11px] text-slate-400">
                Pushes a priority alert into the trader's dashboard inbox.
              </p>

              <div className="space-y-2.5 pt-1">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Subject</label>
                  <input
                    type="text"
                    placeholder="e.g. Account Clearance Update"
                    value={msgTitle}
                    onChange={(e) => setMsgTitle(e.target.value)}
                    className="w-full bg-[#090d16] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-1">Message Content</label>
                  <textarea
                    rows={4}
                    placeholder="Enter message text for the trader..."
                    value={msgBody}
                    onChange={(e) => setMsgBody(e.target.value)}
                    className="w-full bg-[#090d16] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <button
                  onClick={handleSendMessage}
                  disabled={loading || !msgTitle || !msgBody}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg text-xs transition disabled:opacity-50"
                >
                  Dispatch Dashboard Notification
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 bg-[#090d16] border-t border-slate-800 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>ID: <span className="font-mono text-slate-400">{user._id}</span></span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition border border-slate-700"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
