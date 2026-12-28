import React, { useState, useEffect } from 'react';
import { formatCurrency, toUSD } from '../../utils/currency';
import {
  X, User, Shield, DollarSign, Lock, Unlock, Mail,
  Bell, CreditCard, Sparkles, Check, AlertCircle,
  Key, Ban, Award, RefreshCw, UserCheck, Clock, CheckCircle2,
  Calendar, Smartphone
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://quantyrexmarkets-backend.vercel.app/api';

export default function AdminUserModal({ user, onClose, onUpdate, onRefreshUser }) {
  if (!user) return null;

  const isActivated = user.isActivated !== false && user.status !== 'pending' && user.status !== 'suspended';
  const [activeTab, setActiveTab] = useState(isActivated ? 'financials' : 'activation');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Lock background scrolling when modal is open on phone
  useEffect(() => {
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalStyle;
    };
  }, []);

  // Financial inputs
  const [balanceInput, setBalanceInput] = useState('');
  const [profitInput, setProfitInput] = useState('');
  const [depositCreditInput, setDepositCreditInput] = useState('');
  const [totalDepositsInput, setTotalDepositsInput] = useState('');
  const [minWithdrawalInput, setMinWithdrawalInput] = useState(user.minimumWithdrawal ?? '');
  const [selectedPlan, setSelectedPlan] = useState(user.plan || 'BRONZE');

  // Withdrawal PIN
  const [withdrawalCodeInput, setWithdrawalCodeInput] = useState(user.withdrawalCode ? String(user.withdrawalCode) : '');

  // Fees & Notification
  const [feeType, setFeeType] = useState('Withdrawal Processing');
  const [feeAmount, setFeeAmount] = useState('');
  const [feeDescription, setFeeDescription] = useState('');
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

  // Registration & Account Activation Handlers
  const handleApproveActivation = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/status`,
      'PUT',
      { isActivated: true, status: 'active', isActive: true },
      'Account activated & live trading approved!'
    );
  };

  const handleSetPendingActivation = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/status`,
      'PUT',
      { isActivated: false, status: 'pending', isActive: false },
      'Account status reverted to Pending Activation'
    );
  };

  const handleApproveKyc = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/kyc`,
      'PUT',
      { kycStatus: 'verified', isKycVerified: true },
      'KYC documents verified & approved'
    );
  };

  const handleRejectKyc = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/kyc`,
      'PUT',
      { kycStatus: 'unverified', isKycVerified: false },
      'KYC status reset to Unverified'
    );
  };

  const handleSendWelcomeEmail = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/send-email`,
      'POST',
      {
        subject: 'Your Quantyrex Trading Account is Activated',
        message: `Hello ${fullName},\n\nYour registration has been reviewed and approved by Quantyrex Executive Management. Your account is now fully active for deposits, live market trading, and withdrawals.\n\nBest regards,\nQuantyrex Markets Team`
      },
      'Welcome & activation email dispatched'
    );
  };

  // Financial Handlers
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
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/plan`, 'PUT', { plan }, `Tier updated to ${plan}`);
  };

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

  const handleGrantPro = (days) => {
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/subscription/grant`, 'POST', { plan: 'pro', days }, `Quantyrex Pro granted for ${days} days`);
  };

  const handleRevokePro = () => {
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/subscription/revoke`, 'POST', {}, 'Quantyrex Pro revoked');
  };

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
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#070a10] sm:p-4 sm:bg-black/80 sm:backdrop-blur-md sm:flex sm:items-center sm:justify-center overflow-hidden overscroll-contain">
      
      {/* Full-screen on mobile, structured card on desktop */}
      <div className="relative w-full h-full sm:h-[92vh] sm:max-h-[850px] sm:max-w-4xl bg-[#0c101a] border-0 sm:border sm:border-slate-800 sm:rounded-2xl shadow-2xl flex flex-col text-slate-200 overflow-hidden">

        {/* Modal Top Header (Solid Background - No Overlap) */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#090d16] border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 border border-slate-700 flex items-center justify-center text-white font-bold text-sm shrink-0">
              {fullName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">{fullName}</h2>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                  isActivated
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                }`}>
                  {isActivated ? 'Active' : 'Pending Activation'}
                </span>
                {user.isBlocked && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30">
                    Suspended
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-mono truncate">{user.email}</p>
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

        {/* Feedback Alert Bar */}
        {feedback.message && (
          <div className={`px-4 sm:px-6 py-2.5 text-xs flex items-center gap-2 font-bold border-b shrink-0 ${
            feedback.type === 'success'
              ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800'
              : 'bg-rose-950/80 text-rose-300 border-rose-800'
          }`}>
            {feedback.type === 'success' ? <Check className="w-4 h-4 shrink-0 text-emerald-400" /> : <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Global Financial Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-4 sm:px-6 py-2.5 bg-[#090d16]/80 border-b border-slate-800/80 text-xs shrink-0">
          <div className="p-2 rounded-lg bg-[#111726] border border-slate-800">
            <span className="text-slate-400 block text-[10px] font-medium">Balance</span>
            <span className="text-xs sm:text-sm font-bold text-white mt-0.5 block truncate">{formatCurrency(user.balance || 0, userCurrency)}</span>
          </div>
          <div className="p-2 rounded-lg bg-[#111726] border border-slate-800">
            <span className="text-slate-400 block text-[10px] font-medium">Total Deposits</span>
            <span className="text-xs sm:text-sm font-bold text-slate-200 mt-0.5 block truncate">{formatCurrency(totalDepositsVal, userCurrency)}</span>
          </div>
          <div className="p-2 rounded-lg bg-[#111726] border border-slate-800">
            <span className="text-slate-400 block text-[10px] font-medium">Total Profit</span>
            <span className="text-xs sm:text-sm font-bold text-emerald-400 mt-0.5 block truncate">{formatCurrency(user.totalProfit || 0, userCurrency)}</span>
          </div>
          <div className="p-2 rounded-lg bg-[#111726] border border-slate-800">
            <span className="text-slate-400 block text-[10px] font-medium">Currency & Plan</span>
            <span className="text-xs sm:text-sm font-bold text-indigo-400 mt-0.5 block truncate">{userCurrency} • {user.plan || 'BRONZE'}</span>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="flex items-center gap-1.5 px-4 sm:px-6 py-2 border-b border-slate-800 bg-[#090d16]/50 shrink-0 overflow-x-auto">
          {[
            { id: 'activation', label: 'Activation & KYC', icon: UserCheck, highlight: !isActivated },
            { id: 'financials', label: 'Financials', icon: DollarSign },
            { id: 'security', label: 'Security & PIN', icon: Shield },
            { id: 'fees', label: 'Fees', icon: CreditCard },
            { id: 'pro', label: 'Pro Tier', icon: Sparkles },
            { id: 'notify', label: 'Alert Message', icon: Bell }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap border ${
                  isActive
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/30'
                    : tab.highlight
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                    : 'bg-transparent border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
        {/* Isolated Scrollable Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0 space-y-4">
          
          {/* TAB 1: REGISTRATION & ACCOUNT ACTIVATION */}
          {activeTab === 'activation' && (
            <div className="space-y-4">
              <div className="p-4 bg-[#101625] border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-indigo-400" /> Account Registration & Activation
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Control live trading access and approval for this client.</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                    isActivated
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                  }`}>
                    {isActivated ? 'Status: Activated' : 'Status: Pending Activation'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3 bg-[#080b12] border border-slate-800 rounded-lg text-xs space-y-1">
                    <span className="text-slate-400 block text-[10px] uppercase">Registered Date</span>
                    <span className="font-semibold text-white">{user.createdAt ? new Date(user.createdAt).toLocaleString() : 'N/A'}</span>
                  </div>
                  <div className="p-3 bg-[#080b12] border border-slate-800 rounded-lg text-xs space-y-1">
                    <span className="text-slate-400 block text-[10px] uppercase">KYC Verification</span>
                    <span className={`font-semibold ${user.kycStatus === 'verified' || user.isKycVerified ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {user.kycStatus === 'verified' || user.isKycVerified ? 'Verified & Approved' : 'Unverified / Pending'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    onClick={handleApproveActivation}
                    disabled={loading}
                    className="flex-1 min-w-[180px] py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-emerald-600/20"
                  >
                    Activate & Approve Account
                  </button>
                  <button
                    onClick={handleSetPendingActivation}
                    disabled={loading}
                    className="py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 font-bold rounded-xl text-xs transition"
                  >
                    Set to Pending Review
                  </button>
                  <button
                    onClick={handleSendWelcomeEmail}
                    disabled={loading}
                    className="py-2.5 px-4 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 font-bold rounded-xl text-xs transition flex items-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5" /> Dispatch Activation Email
                  </button>
                </div>
              </div>

              {/* KYC Review Section */}
              <div className="p-4 bg-[#101625] border border-slate-800 rounded-xl space-y-3">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-emerald-400" /> Identity / KYC Documentation
                </h4>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleApproveKyc}
                    disabled={loading}
                    className="py-2 px-3 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-xs font-bold transition"
                  >
                    Approve KYC Documents
                  </button>
                  <button
                    onClick={handleRejectKyc}
                    disabled={loading}
                    className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-xs font-bold transition"
                  >
                    Reset KYC to Unverified
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FINANCIALS */}
          {activeTab === 'financials' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* Set Balance */}
              <div className="bg-[#101625] border border-slate-800 rounded-xl p-3.5 space-y-2">
                <span className="text-xs font-bold text-white">Overwrite Balance</span>
                <input
                  type="number"
                  placeholder={`Amount in ${userCurrency}`}
                  value={balanceInput}
                  onChange={(e) => setBalanceInput(e.target.value)}
                  className="w-full bg-[#080b12] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <button
                  onClick={handleSetBalance}
                  disabled={loading || (!balanceInput && balanceInput !== '0')}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs transition"
                >
                  Set Main Balance
                </button>
              </div>

              {/* Credit Profit */}
              <div className="bg-[#101625] border border-slate-800 rounded-xl p-3.5 space-y-2">
                <span className="text-xs font-bold text-white">Credit Trading Profit</span>
                <input
                  type="number"
                  placeholder={`Amount in ${userCurrency}`}
                  value={profitInput}
                  onChange={(e) => setProfitInput(e.target.value)}
                  className="w-full bg-[#080b12] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <button
                  onClick={handleCreditProfit}
                  disabled={loading || !profitInput}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs transition"
                >
                  Credit Profit
                </button>
              </div>

              {/* Record Deposit */}
              <div className="bg-[#101625] border border-slate-800 rounded-xl p-3.5 space-y-2">
                <span className="text-xs font-bold text-white">Add Deposit Record</span>
                <input
                  type="number"
                  placeholder={`Amount in ${userCurrency}`}
                  value={depositCreditInput}
                  onChange={(e) => setDepositCreditInput(e.target.value)}
                  className="w-full bg-[#080b12] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <button
                  onClick={handleRecordDeposit}
                  disabled={loading || !depositCreditInput}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs transition"
                >
                  Record Deposit
                </button>
              </div>

              {/* Reset Deposits */}
              <div className="bg-[#101625] border border-slate-800 rounded-xl p-3.5 space-y-2">
                <span className="text-xs font-bold text-white">Total Cumulative Deposits</span>
                <input
                  type="number"
                  placeholder={`Overwrite total in ${userCurrency}`}
                  value={totalDepositsInput}
                  onChange={(e) => setTotalDepositsInput(e.target.value)}
                  className="w-full bg-[#080b12] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleOverwriteTotalDeposits()}
                    disabled={loading || !totalDepositsInput}
                    className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg text-xs transition border border-slate-700"
                  >
                    Set Total
                  </button>
                  <button
                    onClick={() => handleOverwriteTotalDeposits(0)}
                    disabled={loading}
                    className="py-2 px-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 font-bold rounded-lg text-xs transition"
                  >
                    Reset (0)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SECURITY & RESTRICTIONS */}
          {activeTab === 'security' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={handleToggleBlock}
                  disabled={loading}
                  className={`p-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition ${
                    user.isBlocked
                      ? 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30'
                      : 'bg-rose-600/20 text-rose-400 border-rose-500/30'
                  }`}
                >
                  {user.isBlocked ? <Unlock className="w-4 h-4"/> : <Lock className="w-4 h-4"/>}
                  {user.isBlocked ? 'Unblock Trader Account' : 'Suspend Trader Account'}
                </button>

                <button
                  onClick={handleToggleWithdrawalBlock}
                  disabled={loading}
                  className={`p-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition ${
                    user.withdrawalBlocked
                      ? 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30'
                      : 'bg-amber-600/20 text-amber-400 border-amber-500/30'
                  }`}
                >
                  <Ban className="w-4 h-4"/>
                  {user.withdrawalBlocked ? 'Unlock Withdrawals' : 'Freeze Withdrawals'}
                </button>
              </div>

              {/* 6-Digit PIN */}
              <div className="p-4 bg-[#101625] border border-slate-800 rounded-xl space-y-2.5">
                <span className="text-xs font-bold text-white block">6-Digit Withdrawal Security PIN</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="e.g. 583921"
                    value={withdrawalCodeInput}
                    onChange={(e) => setWithdrawalCodeInput(e.target.value)}
                    className="flex-1 bg-[#080b12] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono tracking-widest focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    onClick={handleGenerateRandomPin}
                    className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-bold transition"
                  >
                    Random
                  </button>
                  <button
                    onClick={handleSetWithdrawalCode}
                    disabled={loading || withdrawalCodeInput.length !== 6}
                    className="py-2 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition"
                  >
                    Save PIN
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: FEES */}
          {activeTab === 'fees' && (
            <div className="p-4 bg-[#101625] border border-slate-800 rounded-xl space-y-3">
              <span className="text-xs font-bold text-white block">Attach Required Fee Invoice</span>
              <input
                type="number"
                placeholder={`Amount in ${userCurrency}`}
                value={feeAmount}
                onChange={(e) => setFeeAmount(e.target.value)}
                className="w-full bg-[#080b12] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <input
                type="text"
                placeholder="Description (e.g. AML Verification Fee)"
                value={feeDescription}
                onChange={(e) => setFeeDescription(e.target.value)}
                className="w-full bg-[#080b12] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={handleAddFee}
                disabled={loading || !feeAmount}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs transition"
              >
                Attach Fee Invoice
              </button>
            </div>
          )}

          {/* TAB 5: PRO */}
          {activeTab === 'pro' && (
            <div className="p-4 bg-[#101625] border border-slate-800 rounded-xl space-y-3">
              <span className="text-xs font-bold text-white block">Quantyrex Pro Membership</span>
              <div className="flex gap-2">
                <button
                  onClick={() => handleGrantPro(365)}
                  disabled={loading}
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs transition"
                >
                  Grant Pro (1 Year)
                </button>
                <button
                  onClick={handleRevokePro}
                  disabled={loading}
                  className="py-2 px-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 font-bold rounded-lg text-xs transition"
                >
                  Revoke
                </button>
              </div>
            </div>
          )}

          {/* TAB 6: NOTIFY */}
          {activeTab === 'notify' && (
            <div className="p-4 bg-[#101625] border border-slate-800 rounded-xl space-y-3">
              <span className="text-xs font-bold text-white block">Push Priority Dashboard Message</span>
              <input
                type="text"
                placeholder="Subject..."
                value={msgTitle}
                onChange={(e) => setMsgTitle(e.target.value)}
                className="w-full bg-[#080b12] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <textarea
                rows={4}
                placeholder="Message body..."
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                className="w-full bg-[#080b12] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={handleSendMessage}
                disabled={loading || !msgTitle || !msgBody}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs transition"
              >
                Dispatch Alert Notification
              </button>
            </div>
          )}
        </div>

        {/* Modal Bottom Footer */}
        <div className="px-4 sm:px-6 py-3 bg-[#090d16] border-t border-slate-800 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>Account ID: <span className="font-mono text-slate-400">{user._id}</span></span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-bold transition border border-slate-700"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
