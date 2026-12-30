import React, { useState, useEffect } from 'react';
import { formatCurrency, toUSD } from '../../utils/currency';
import {
  X, User, Shield, DollarSign, Lock, Unlock, Mail,
  Bell, CreditCard, Sparkles, Check, AlertCircle,
  Key, Ban, Award, RefreshCw, UserCheck, Clock, CheckCircle2,
  Trash2, Receipt, Send, ShieldCheck, ExternalLink, Sliders,
  CheckCircle, ArrowUpRight, Copy, HelpCircle, TrendingUp, Wallet
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://quantyrexmarkets-backend.vercel.app/api';

const PLAN_LIMITS = [
  { id: 'BRONZE', name: 'Bronze Plan', limit: 500, desc: 'Entry-tier withdrawal cap' },
  { id: 'SILVER', name: 'Silver Plan', limit: 1000, desc: 'Standard trader withdrawal cap' },
  { id: 'GOLD', name: 'Gold Plan', limit: 2000, desc: 'Advanced active trader limit' },
  { id: 'PLATINUM', name: 'Platinum Plan', limit: 5000, desc: 'VIP high-volume clearance' },
  { id: 'DIAMOND', name: 'Diamond Plan', limit: 10000, desc: 'Premium executive clearance' },
  { id: 'ELITE', name: 'Elite Plan', limit: 20000, desc: 'Maximum institutional limit' }
];

export default function AdminUserModal({ user, onClose, onUpdate, onRefreshUser }) {
  if (!user) return null;

  const [activeTab, setActiveTab] = useState(
    user.registrationFeeRequired && !user.registrationFeePaid ? 'regfee' : 'limits'
  );
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [imgError, setImgError] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);

  // Lock mobile & desktop background scroll when modal is open
  useEffect(() => {
    const orig = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = orig; };
  }, []);

  // Resolve Profile Picture URL
  const rawAvatar = user.avatar || user.profilePicture || user.photo || user.image;
  const avatarUrl = rawAvatar
    ? (rawAvatar.startsWith('http://') || rawAvatar.startsWith('https://') || rawAvatar.startsWith('data:'))
      ? rawAvatar
      : `${API_BASE_URL.replace(/\/api\/?$/, '')}${rawAvatar.startsWith('/') ? '' : '/'}${rawAvatar}`
    : null;

  // Registration Fee state
  const [regFeeAmount, setRegFeeAmount] = useState(user.registrationFeeAmount ? String(user.registrationFeeAmount) : '');

  // Other fee state
  const [customFeeType, setCustomFeeType] = useState('processing');
  const [customFeeLabel, setCustomFeeLabel] = useState('Account Activation Clearance Fee');
  const [customFeeAmount, setCustomFeeAmount] = useState('');

  // Financial inputs
  const [balanceInput, setBalanceInput] = useState('');
  const [profitInput, setProfitInput] = useState('');
  const [depositCreditInput, setDepositCreditInput] = useState('');
  const [totalDepositsInput, setTotalDepositsInput] = useState('');

  // Withdrawal Limits state
  const [minWithdrawalInput, setMinWithdrawalInput] = useState(user.minimumWithdrawal !== undefined ? String(user.minimumWithdrawal) : '100');
  const [selectedPlan, setSelectedPlan] = useState(user.currentPlan || user.plan || 'none');

  // PIN & Messages
  const [withdrawalCodeInput, setWithdrawalCodeInput] = useState(user.withdrawalCode ? String(user.withdrawalCode) : '');
  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');

  const userCurrency = user.currency || 'USD';
  const fullName = (user.firstName || user.lastName)
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim()
    : (user.name || 'Trader');
  const totalDepositsVal = user.totalDeposits ?? user.totalDeposit ?? user.totalDeposited ?? 0;
  const currentWithdrawalLimit = user.minimumWithdrawal || 100;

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
      showFeedback('success', successMsg || data.message || 'Action completed');
      if (onUpdate) onUpdate();
      if (onRefreshUser) onRefreshUser();
    } catch (err) {
      showFeedback('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  // Withdrawal Limit Management Handlers
  const handleSetCustomLimit = (overrideVal) => {
    const rawVal = overrideVal !== undefined ? parseFloat(overrideVal) : parseFloat(minWithdrawalInput);
    if (isNaN(rawVal) || rawVal < 0) return showFeedback('error', 'Please enter a valid withdrawal limit');
    const usdAmount = toUSD(rawVal, userCurrency);
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/minimum-withdrawal`,
      'PUT',
      { minimumWithdrawal: usdAmount, withdrawalLimit: usdAmount },
      `Withdrawal limit set to ${formatCurrency(usdAmount, 'USD')}`
    );
    setMinWithdrawalInput(String(usdAmount));
  };

  const handleSetPlanTier = (planName) => {
    setSelectedPlan(planName);
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/plan`,
      'PUT',
      { plan: planName },
      `Trader tier upgraded to ${planName}`
    );
  };

  const handleToggleWithdrawalBlock = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/withdrawal-block`,
      'PUT',
      {},
      user.withdrawalBlocked ? 'Withdrawals unlocked for trader' : 'Withdrawals frozen for trader'
    );
  };

  const handleToggleAccountUpgradeGate = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/account-upgrade`,
      'PUT',
      {},
      user.accountUpgraded ? 'Account upgrade requirement enforced' : 'Withdrawal clearance approved (Upgrade waived)'
    );
  };

  const handleSendUpgradePromo = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/send-upgrade-promo`,
      'POST',
      {},
      'Upgrade promo notification sent to trader email'
    );
  };

  // PIN Suite Handlers
  const handleGenerateRandomPin = () => {
    const randPin = Math.floor(100000 + Math.random() * 900000).toString();
    setWithdrawalCodeInput(randPin);
  };

  const handleSavePin = () => {
    if (!withdrawalCodeInput || withdrawalCodeInput.trim().length !== 6) {
      return showFeedback('error', 'PIN must be exactly 6 digits');
    }
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/withdrawal-code`,
      'PUT',
      { withdrawalCode: withdrawalCodeInput.trim(), withdrawalCodeRequired: true },
      '6-Digit Security PIN saved and required for withdrawals'
    );
  };

  const handleRemovePin = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/withdrawal-code`,
      'PUT',
      { withdrawalCodeRequired: false },
      'PIN requirement deactivated'
    );
    setWithdrawalCodeInput('');
  };

  const handleSendPinEmail = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/send-withdrawal-code`,
      'POST',
      {},
      'Withdrawal PIN sent directly to trader email'
    );
  };

  const handleCopyPin = (code) => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopiedPin(true);
    setTimeout(() => setCopiedPin(false), 2000);
  };

  // Registration & Activation Fee Handlers
  const handleSetRegFee = (requireIt = true) => {
    const rawVal = parseFloat(regFeeAmount) || 0;
    const usdAmount = toUSD(rawVal, userCurrency);
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/registration-fee`,
      'PUT',
      { required: requireIt, amount: usdAmount },
      requireIt ? `Registration fee set to ${formatCurrency(usdAmount, 'USD')}` : 'Registration fee waived'
    );
  };

  const handleSendRegFeeEmail = () => {
    const rawVal = parseFloat(regFeeAmount) || user.registrationFeeAmount || 0;
    const usdAmount = toUSD(rawVal, userCurrency);
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/send-registration-fee`,
      'POST',
      { amount: usdAmount },
      'Registration fee invoice dispatched via email'
    );
  };

  const handleMarkRegFeePaid = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/registration-fee/mark-paid`,
      'PUT',
      {},
      'Registration fee marked as PAID & account activated!'
    );
  };

  const handleRevokeRegFee = () => {
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/registration-fee/revoke`,
      'PUT',
      {},
      'Registration fee requirement waived/revoked'
    );
  };

  // Custom Fees
  const handleAddCustomFee = () => {
    if (!customFeeAmount) return;
    const usdAmount = toUSD(parseFloat(customFeeAmount), userCurrency);
    handleApiCall(
      `${API_BASE_URL}/admin/users/${user._id}/fees`,
      'POST',
      { type: customFeeType, label: customFeeLabel, amount: usdAmount },
      `Fee attached: ${customFeeLabel}`
    );
    setCustomFeeAmount('');
  };

  const handleRemoveCustomFee = (feeId) => {
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/fees/${feeId}`, 'DELETE', {}, 'Fee invoice removed');
  };

  const handleMarkCustomFeePaid = (feeId) => {
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/fees/${feeId}/paid`, 'PUT', {}, 'Fee marked as paid');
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
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/block`, 'PUT', {}, user.isBlocked ? 'Account unblocked' : 'Account suspended');
  };

  const handleGrantPro = (days) => {
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/subscription/grant`, 'POST', { plan: 'pro', days }, `Pro membership granted for ${days} days`);
  };

  const handleRevokePro = () => {
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/subscription/revoke`, 'POST', {}, 'Pro membership revoked');
  };

  const handleSendMessage = () => {
    if (!msgTitle || !msgBody) return;
    handleApiCall(`${API_BASE_URL}/admin/users/${user._id}/message`, 'POST', { title: msgTitle, message: msgBody }, 'Message sent to dashboard');
    setMsgTitle('');
    setMsgBody('');
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#070a10] sm:p-4 sm:bg-black/85 sm:backdrop-blur-md sm:flex sm:items-center sm:justify-center overflow-hidden">
      {/* Full-screen mobile / centered modal on desktop */}
      <div className="relative w-full h-full sm:h-[92vh] sm:max-h-[880px] sm:max-w-4xl bg-[#0c101a] border-0 sm:border sm:border-slate-800 sm:rounded-2xl shadow-2xl flex flex-col text-slate-200 overflow-hidden">

        {/* Modal Top Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#090d16] border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            {/* User Profile Picture with Fallback */}
            <div className="relative shrink-0 group">
              {avatarUrl && !imgError ? (
                <img
                  src={avatarUrl}
                  alt={fullName}
                  onError={() => setImgError(true)}
                  className="w-12 h-12 rounded-full object-cover border-2 border-indigo-500/60 shadow-lg shrink-0 cursor-pointer hover:opacity-90 transition"
                  onClick={() => window.open(avatarUrl, '_blank')}
                  title="Click to view full image"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 border border-slate-700 flex items-center justify-center text-white font-bold text-base shadow-md shrink-0">
                  {fullName.charAt(0).toUpperCase()}
                </div>
              )}
              {user.isPro && (
                <span className="absolute -bottom-1 -right-1 bg-amber-500 text-slate-950 p-0.5 rounded-full ring-2 ring-[#090d16]" title="Pro Trader">
                  <Sparkles className="w-3 h-3" />
                </span>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">{fullName}</h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 uppercase">
                  {user.currentPlan || user.plan || 'No Tier'}
                </span>
                {user.withdrawalBlocked && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30 uppercase flex items-center gap-1">
                    <Ban className="w-2.5 h-2.5" /> Frozen
                  </span>
                )}
                {user.accountUpgraded && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 uppercase flex items-center gap-1">
                    <CheckCircle className="w-2.5 h-2.5" /> Cleared
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-mono truncate">{user.email}</p>
            </div>
          </div>

          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition border border-slate-800 shrink-0" title="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Alert Bar */}
        {feedback.message && (
          <div className={`px-4 sm:px-6 py-2.5 text-xs flex items-center gap-2 font-bold border-b shrink-0 ${
            feedback.type === 'success' ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800' : 'bg-rose-950/80 text-rose-300 border-rose-800'
          }`}>
            {feedback.type === 'success' ? <Check className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Complete Financial & Account Overview Stats Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 px-4 sm:px-6 py-2.5 bg-[#090d16]/90 border-b border-slate-800/80 text-xs shrink-0">
          {/* 1. Main Trading Balance */}
          <div className="p-2 rounded-lg bg-[#111726] border border-slate-800/90 flex flex-col justify-between">
            <span className="text-slate-400 text-[10px] font-medium uppercase tracking-wider flex items-center gap-1">
              <DollarSign className="w-3 h-3 text-indigo-400" /> Balance
            </span>
            <span className="text-xs sm:text-sm font-bold text-white mt-0.5 truncate">{formatCurrency(user.balance || 0, userCurrency)}</span>
          </div>

          {/* 2. Total Cumulative Deposits */}
          <div className="p-2 rounded-lg bg-[#111726] border border-slate-800/90 flex flex-col justify-between">
            <span className="text-slate-400 text-[10px] font-medium uppercase tracking-wider flex items-center gap-1">
              <Wallet className="w-3 h-3 text-sky-400" /> Deposits
            </span>
            <span className="text-xs sm:text-sm font-bold text-slate-200 mt-0.5 truncate">{formatCurrency(totalDepositsVal, userCurrency)}</span>
          </div>

          {/* 3. Total Trading Profit */}
          <div className="p-2 rounded-lg bg-[#111726] border border-slate-800/90 flex flex-col justify-between">
            <span className="text-slate-400 text-[10px] font-medium uppercase tracking-wider flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-emerald-400" /> Total Profit
            </span>
            <span className="text-xs sm:text-sm font-bold text-emerald-400 mt-0.5 truncate">{formatCurrency(user.totalProfit || 0, userCurrency)}</span>
          </div>

          {/* 4. Registration Fee Status */}
          <div className="p-2 rounded-lg bg-[#111726] border border-slate-800/90 flex flex-col justify-between">
            <span className="text-slate-400 text-[10px] font-medium uppercase tracking-wider flex items-center gap-1">
              <Receipt className="w-3 h-3 text-amber-400" /> Reg Fee
            </span>
            <span className={`text-xs sm:text-sm font-bold mt-0.5 truncate ${user.registrationFeePaid ? 'text-emerald-400' : user.registrationFeeRequired ? 'text-amber-400' : 'text-slate-400'}`}>
              {user.registrationFeeRequired ? (user.registrationFeePaid ? 'Paid' : formatCurrency(user.registrationFeeAmount || 0, userCurrency)) : 'Waived'}
            </span>
          </div>

          {/* 5. Withdrawal Limit Cap */}
          <div className="p-2 rounded-lg bg-[#111726] border border-slate-800/90 flex flex-col justify-between">
            <span className="text-slate-400 text-[10px] font-medium uppercase tracking-wider flex items-center gap-1">
              <Sliders className="w-3 h-3 text-indigo-400" /> Payout Limit
            </span>
            <span className="text-xs sm:text-sm font-bold text-indigo-400 mt-0.5 truncate">{formatCurrency(currentWithdrawalLimit, userCurrency)}</span>
          </div>

          {/* 6. Withdrawal Status & 6-Digit PIN */}
          <div className="p-2 rounded-lg bg-[#111726] border border-slate-800/90 flex flex-col justify-between">
            <span className="text-slate-400 text-[10px] font-medium uppercase tracking-wider flex items-center gap-1">
              <Key className="w-3 h-3 text-purple-400" /> Payout Status
            </span>
            <span className={`text-xs sm:text-sm font-bold mt-0.5 truncate ${user.withdrawalBlocked ? 'text-rose-400' : 'text-emerald-400'}`}>
              {user.withdrawalBlocked ? 'Frozen' : (user.withdrawalCode ? `PIN: ${user.withdrawalCode}` : 'Unlocked')}
            </span>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="flex items-center gap-1.5 px-4 sm:px-6 py-2 border-b border-slate-800 bg-[#090d16]/50 shrink-0 overflow-x-auto">
          {[
            { id: 'limits', label: 'Withdrawal Limits & Controls', icon: Sliders, highlight: user.withdrawalBlocked },
            { id: 'financials', label: 'Balance & Profits', icon: DollarSign },
            { id: 'regfee', label: 'Registration & Fees', icon: Receipt, highlight: user.registrationFeeRequired && !user.registrationFeePaid },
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

        {/* Scrollable Content Container */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0 space-y-4">

          {/* TAB: WITHDRAWAL LIMITS & CONTROLS */}
          {activeTab === 'limits' && (
            <div className="space-y-4">

              {/* Master Control Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Freeze / Unfreeze Withdrawals */}
                <button
                  onClick={handleToggleWithdrawalBlock}
                  disabled={loading}
                  className={`p-3.5 rounded-xl font-bold text-xs flex flex-col items-start justify-between border transition gap-2 text-left ${
                    user.withdrawalBlocked
                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/40 hover:bg-rose-500/25'
                      : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400">Withdrawal Gate</span>
                    {user.withdrawalBlocked ? <Ban className="w-4 h-4 text-rose-400" /> : <CheckCircle className="w-4 h-4 text-emerald-400" />}
                  </div>
                  <div>
                    <div className="font-bold text-sm text-white">
                      {user.withdrawalBlocked ? 'Withdrawals Frozen' : 'Withdrawals Active'}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {user.withdrawalBlocked ? 'Click to unfreeze payouts' : 'Click to lock trader payouts'}
                    </div>
                  </div>
                </button>

                {/* Account Clearance Gate (Upgrade Requirement) */}
                <button
                  onClick={handleToggleAccountUpgradeGate}
                  disabled={loading}
                  className={`p-3.5 rounded-xl font-bold text-xs flex flex-col items-start justify-between border transition gap-2 text-left ${
                    user.accountUpgraded
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400">Upgrade Clearance Gate</span>
                    <ShieldCheck className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-white">
                      {user.accountUpgraded ? 'Clearance Granted' : 'Upgrade Barrier Active'}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {user.accountUpgraded ? 'Withdrawals cleared without plan upgrade' : 'Trader prompted to upgrade before withdrawal'}
                    </div>
                  </div>
                </button>

                {/* Account Suspension Toggle */}
                <button
                  onClick={handleToggleBlock}
                  disabled={loading}
                  className={`p-3.5 rounded-xl font-bold text-xs flex flex-col items-start justify-between border transition gap-2 text-left ${
                    user.isBlocked
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 hover:bg-rose-500/30'
                      : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400">Overall Account Status</span>
                    {user.isBlocked ? <Lock className="w-4 h-4 text-rose-400" /> : <Unlock className="w-4 h-4 text-slate-400" />}
                  </div>
                  <div>
                    <div className="font-bold text-sm text-white">
                      {user.isBlocked ? 'Account Suspended' : 'Account Active'}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {user.isBlocked ? 'Click to restore full access' : 'Click to freeze whole account'}
                    </div>
                  </div>
                </button>
              </div>

              {/* Set Custom Withdrawal Limit */}
              <div className="p-4 bg-[#101625] border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-indigo-400" /> Custom Withdrawal Cap / Limit
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Define the exact maximum payout limit allowed for this trader in {userCurrency}.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                    Current Cap: {formatCurrency(currentWithdrawalLimit, userCurrency)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  <div className="sm:col-span-2">
                    <input
                      type="number"
                      placeholder={`Enter limit in ${userCurrency} (e.g. 5000)`}
                      value={minWithdrawalInput}
                      onChange={(e) => setMinWithdrawalInput(e.target.value)}
                      className="w-full bg-[#080b12] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <button
                    onClick={() => handleSetCustomLimit()}
                    disabled={loading || !minWithdrawalInput}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs transition"
                  >
                    Save Custom Limit
                  </button>
                </div>

                {/* Instant Preset Buttons */}
                <div className="pt-2 border-t border-slate-800/80">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1.5">Quick Presets (USD Equivalent)</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: '$100 (Default)', val: 100 },
                      { label: '$500', val: 500 },
                      { label: '$1,000', val: 1000 },
                      { label: '$2,500', val: 2500 },
                      { label: '$5,000', val: 5000 },
                      { label: '$10,000', val: 10000 },
                      { label: '$25,000', val: 25000 },
                      { label: '$50,000', val: 50000 },
                      { label: '$1,000,000 (Unlimited)', val: 1000000 },
                    ].map((preset) => (
                      <button
                        key={preset.val}
                        onClick={() => {
                          setMinWithdrawalInput(String(preset.val));
                          handleSetCustomLimit(preset.val);
                        }}
                        className="px-2.5 py-1 rounded bg-[#080b12] hover:bg-indigo-600/20 text-slate-300 hover:text-indigo-300 border border-slate-700/80 hover:border-indigo-500/40 text-[11px] font-semibold transition"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Plan Tier Synced Limit */}
              <div className="p-4 bg-[#101625] border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-400" /> Investment Tier Limit Synchronization
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Assigning a plan updates the trader's withdrawal cap and dispatches the welcome package.
                    </p>
                  </div>
                  <button
                    onClick={handleSendUpgradePromo}
                    disabled={loading}
                    className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-lg text-xs font-bold transition flex items-center gap-1.5"
                  >
                    <Send className="w-3 h-3" /> Send Upgrade Promo Email
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {PLAN_LIMITS.map((p) => {
                    const isSelected = (user.currentPlan || user.plan) === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => handleSetPlanTier(p.id)}
                        disabled={loading}
                        className={`p-3 rounded-lg border text-left transition flex flex-col justify-between ${
                          isSelected
                            ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-md shadow-indigo-600/20'
                            : 'bg-[#080b12] border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="font-bold text-xs text-white">{p.name}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                        </div>
                        <div className="mt-2">
                          <span className="text-xs font-bold text-emerald-400 font-mono block">Max: ${p.limit.toLocaleString()}</span>
                          <span className="text-[10px] text-slate-500 block truncate">{p.desc}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6-Digit Withdrawal Security PIN Suite */}
              <div className="p-4 bg-[#101625] border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Key className="w-4 h-4 text-emerald-400" /> 6-Digit Withdrawal Clearance PIN
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Required by the trader before any withdrawal request can be submitted.
                    </p>
                  </div>
                  {user.withdrawalCode && (
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-xs font-bold rounded-lg flex items-center gap-1.5">
                        Active PIN: {user.withdrawalCode}
                      </span>
                      <button
                        onClick={() => handleCopyPin(user.withdrawalCode)}
                        className="p-1.5 text-slate-400 hover:text-white bg-slate-800 rounded-lg transition border border-slate-700"
                        title="Copy PIN"
                      >
                        {copiedPin ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="e.g. 849204"
                      value={withdrawalCodeInput}
                      onChange={(e) => setWithdrawalCodeInput(e.target.value)}
                      className="w-full bg-[#080b12] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono tracking-widest text-center focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <button
                    onClick={handleGenerateRandomPin}
                    className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3 h-3" /> Random PIN
                  </button>

                  <button
                    onClick={handleSavePin}
                    disabled={loading || withdrawalCodeInput.length !== 6}
                    className="py-2 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3 h-3" /> Save PIN
                  </button>
                </div>

                {/* PIN Email and Reset Actions */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800/80">
                  <button
                    onClick={handleSendPinEmail}
                    disabled={loading || !user.withdrawalCode}
                    className="flex-1 min-w-[180px] py-2 px-3 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5" /> Dispatch PIN via Email
                  </button>

                  <button
                    onClick={handleRemovePin}
                    disabled={loading || !user.withdrawalCode}
                    className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-xs font-bold transition"
                  >
                    Disable PIN Requirement
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* TAB: FINANCIALS */}
          {activeTab === 'financials' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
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

          {/* TAB: REGISTRATION & PLATFORM FEES */}
          {activeTab === 'regfee' && (
            <div className="space-y-4">
              <div className="p-4 bg-[#101625] border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Receipt className="w-4 h-4 text-indigo-400" /> Account Registration & Activation Fee
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Require, invoice, or manually clear client registration fees.
                    </p>
                  </div>

                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                    user.registrationFeePaid
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : user.registrationFeeRequired
                      ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}>
                    {user.registrationFeePaid ? 'Paid' : user.registrationFeeRequired ? 'Payment Pending' : 'Fee Not Required'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Fee Amount ({userCurrency})</label>
                    <input
                      type="number"
                      placeholder={`e.g. 250 in ${userCurrency}`}
                      value={regFeeAmount}
                      onChange={(e) => setRegFeeAmount(e.target.value)}
                      className="w-full bg-[#080b12] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="flex flex-col justify-end">
                    <button
                      onClick={() => handleSetRegFee(true)}
                      disabled={loading || !regFeeAmount}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs transition"
                    >
                      Set Registration Fee Amount
                    </button>
                  </div>
                </div>

                {/* Registration Fee Action Buttons */}
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    onClick={handleSendRegFeeEmail}
                    disabled={loading || (!regFeeAmount && !user.registrationFeeAmount)}
                    className="flex-1 min-w-[170px] py-2 px-3 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" /> Dispatch Invoice Email
                  </button>

                  <button
                    onClick={handleMarkRegFeePaid}
                    disabled={loading}
                    className="flex-1 min-w-[170px] py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark as Paid & Activate
                  </button>

                  <button
                    onClick={handleRevokeRegFee}
                    disabled={loading}
                    className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-xs font-bold transition"
                  >
                    Waive / Revoke Fee
                  </button>
                </div>
              </div>

              {/* Other Pending Fees & Invoices */}
              <div className="p-4 bg-[#101625] border border-slate-800 rounded-xl space-y-3">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-400" /> Additional Compliance & Platform Fees
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={customFeeType}
                    onChange={(e) => setCustomFeeType(e.target.value)}
                    className="bg-[#080b12] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="processing">Processing Fee</option>
                    <option value="tax">Compliance Tax</option>
                    <option value="conversion">Conversion Fee</option>
                    <option value="inactivity">Inactivity Charge</option>
                    <option value="maintenance">Maintenance Fee</option>
                  </select>

                  <input
                    type="text"
                    placeholder="Fee Title / Label"
                    value={customFeeLabel}
                    onChange={(e) => setCustomFeeLabel(e.target.value)}
                    className="bg-[#080b12] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />

                  <input
                    type="number"
                    placeholder={`Amount in ${userCurrency}`}
                    value={customFeeAmount}
                    onChange={(e) => setCustomFeeAmount(e.target.value)}
                    className="bg-[#080b12] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <button
                  onClick={handleAddCustomFee}
                  disabled={loading || !customFeeAmount}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs transition"
                >
                  Attach Custom Fee Invoice
                </button>

                {/* Active Pending Fees List */}
                {user.pendingFees && user.pendingFees.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Active Invoiced Fees</span>
                    {user.pendingFees.map((fee) => (
                      <div key={fee._id} className="p-2.5 bg-[#080b12] border border-slate-800 rounded-lg flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold text-white flex items-center gap-1.5">
                            {fee.label || fee.type}
                            <span className={`px-1.5 py-0.2 rounded text-[9px] uppercase font-bold ${fee.paid ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                              {fee.paid ? 'Paid' : 'Unpaid'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">{formatCurrency(fee.amount, 'USD')}</div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {!fee.paid && (
                            <button
                              onClick={() => handleMarkCustomFeePaid(fee._id)}
                              className="px-2.5 py-1 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded text-[10px] font-bold"
                            >
                              Mark Paid
                            </button>
                          )}
                          <button
                            onClick={() => handleRemoveCustomFee(fee._id)}
                            className="p-1 text-rose-400 hover:bg-rose-500/10 rounded"
                            title="Delete Fee"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: PRO */}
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

          {/* TAB: NOTIFY */}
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
