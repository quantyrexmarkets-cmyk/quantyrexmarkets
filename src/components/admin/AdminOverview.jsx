import React from 'react';
import { 
  Users, 
  Wallet, 
  TrendingUp, 
  ArrowDownLeft, 
  ArrowUpRight, 
  ShieldCheck, 
  Crown, 
  AlertCircle, 
  RefreshCw,
  ChevronRight
} from 'lucide-react';

export default function AdminOverview({ 
  users = [], 
  deposits = [], 
  withdrawals = [], 
  kycList = [],
  onSelectUser, 
  onNavigateTab,
  onRefresh,
  loading 
}) {
  const totalUsers = users.length;
  const verifiedUsers = users.filter(u => u.kycStatus === 'verified' || u.isKycVerified).length;
  const proUsers = users.filter(u => u.isPro || u.subscription?.active).length;
  
  const totalBalances = users.reduce((acc, u) => acc + (Number(u.balance) || 0), 0);
  const totalAumDeposits = users.reduce((acc, u) => acc + (Number(u.totalDeposits) || 0), 0);
  const totalProfits = users.reduce((acc, u) => acc + (Number(u.profit || u.totalProfit) || 0), 0);

  const pendingWithdrawals = withdrawals.filter(w => w.status === 'pending');
  const pendingDeposits = deposits.filter(d => d.status === 'pending');
  const pendingKycCount = kycList.length > 0 
    ? kycList.filter(k => k.status === 'pending' || k.status === 'submitted').length
    : users.filter(u => u.kycStatus === 'submitted' || u.kycStatus === 'pending').length;

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Number(val) || 0);
  };

  const getUserName = (u) => {
    if (u.firstName && u.lastName) return `${u.firstName} ${u.lastName}`;
    if (u.firstName) return u.firstName;
    if (u.name) return u.name;
    if (u.email) return u.email.split('@')[0];
    return 'Trader Account';
  };

  const statCards = [
    {
      title: 'Total Platform Traders',
      value: totalUsers.toLocaleString(),
      subtext: `${verifiedUsers} Verified • ${proUsers} Pro`,
      icon: Users,
      gradient: 'from-blue-600/20 to-indigo-600/5',
      borderColor: 'border-blue-500/30',
      iconColor: 'text-blue-400'
    },
    {
      title: 'Total AUM (Deposits)',
      value: formatCurrency(totalAumDeposits),
      subtext: 'Cumulative Inflow',
      icon: Wallet,
      gradient: 'from-emerald-600/20 to-teal-600/5',
      borderColor: 'border-emerald-500/30',
      iconColor: 'text-emerald-400'
    },
    {
      title: 'Active User Balances',
      value: formatCurrency(totalBalances),
      subtext: `Total Profit: ${formatCurrency(totalProfits)}`,
      icon: TrendingUp,
      gradient: 'from-purple-600/20 to-indigo-600/5',
      borderColor: 'border-purple-500/30',
      iconColor: 'text-purple-400'
    },
    {
      title: 'Action Queue',
      value: (pendingWithdrawals.length + pendingDeposits.length + pendingKycCount).toString(),
      subtext: `${pendingWithdrawals.length} W • ${pendingDeposits.length} D • ${pendingKycCount} KYC`,
      icon: AlertCircle,
      gradient: 'from-rose-600/20 to-amber-600/5',
      borderColor: 'border-rose-500/30',
      iconColor: 'text-rose-400'
    }
  ];

  return (
    <div className="space-y-6 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Top Banner with Quick Sync */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Executive Command Hub
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time market metrics, user liquidity pools, and action queue.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition active:scale-95 disabled:opacity-50 shadow-md"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
            <span>Sync Live Data</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className={`relative overflow-hidden bg-slate-900/90 border ${card.borderColor} rounded-2xl p-5 backdrop-blur-md shadow-lg transition-all hover:scale-[1.01]`}
            >
              <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl ${card.gradient} rounded-bl-full pointer-events-none`} />
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">{card.title}</span>
                <div className={`p-2 rounded-xl bg-slate-800/80 border border-slate-700/60 ${card.iconColor}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white tracking-tight font-mono">
                {card.value}
              </div>
              <p className="text-[11px] font-medium text-slate-400 mt-1.5">
                {card.subtext}
              </p>
            </div>
          );
        })}
      </div>

      {/* Action Queues */}
      {(pendingWithdrawals.length > 0 || pendingDeposits.length > 0 || pendingKycCount > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {pendingWithdrawals.length > 0 && (
            <div 
              onClick={() => onNavigateTab && onNavigateTab('withdrawals')}
              className="cursor-pointer bg-rose-950/20 border border-rose-500/30 hover:border-rose-500/60 rounded-2xl p-4 transition flex items-center justify-between group shadow-lg"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  <ArrowUpRight className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{pendingWithdrawals.length} Pending Withdrawals</h4>
                  <p className="text-xs text-rose-300/80">Requires approval or 6-digit code</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-rose-400 group-hover:translate-x-1 transition" />
            </div>
          )}

          {pendingDeposits.length > 0 && (
            <div 
              onClick={() => onNavigateTab && onNavigateTab('deposits')}
              className="cursor-pointer bg-emerald-950/20 border border-emerald-500/30 hover:border-emerald-500/60 rounded-2xl p-4 transition flex items-center justify-between group shadow-lg"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <ArrowDownLeft className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{pendingDeposits.length} Deposit Confirmations</h4>
                  <p className="text-xs text-emerald-300/80">Proof of payment pending verification</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-emerald-400 group-hover:translate-x-1 transition" />
            </div>
          )}

          {pendingKycCount > 0 && (
            <div 
              onClick={() => onNavigateTab && onNavigateTab('kyc')}
              className="cursor-pointer bg-amber-950/20 border border-amber-500/30 hover:border-amber-500/60 rounded-2xl p-4 transition flex items-center justify-between group shadow-lg"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{pendingKycCount} KYC Submissions</h4>
                  <p className="text-xs text-amber-300/80">Documents awaiting review</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-amber-400 group-hover:translate-x-1 transition" />
            </div>
          )}
        </div>
      )}

      {/* Recent Traders Roster */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-white">Recent Traders Roster</h3>
            <p className="text-xs text-slate-400">Latest active platform accounts</p>
          </div>
          <button
            onClick={() => onNavigateTab && onNavigateTab('users')}
            className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
          >
            <span>View All</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {users.length === 0 ? (
          <div className="text-center py-10 text-slate-500 text-xs">
            No traders found on this node.
          </div>
        ) : (
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="w-full text-left text-xs min-w-[650px]">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="pb-3">Trader</th>
                  <th className="pb-3">Tier</th>
                  <th className="pb-3 text-right">Balance</th>
                  <th className="pb-3 text-right">Deposits</th>
                  <th className="pb-3 text-right">Profit</th>
                  <th className="pb-3 text-center">Status</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {users.slice(0, 8).map((u) => {
                  const displayName = getUserName(u);
                  return (
                    <tr key={u._id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3">
                        <div className="font-bold text-white flex items-center gap-1.5">
                          {displayName}
                          {u.isPro && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">{u.email}</div>
                      </td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          u.isPro ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-slate-800 text-slate-300'
                        }`}>
                          {u.isPro ? 'Quantyrex Pro' : 'Standard'}
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono font-bold text-white">
                        {formatCurrency(u.balance)}
                      </td>
                      <td className="py-3 text-right font-mono text-emerald-400">
                        {formatCurrency(u.totalDeposits)}
                      </td>
                      <td className="py-3 text-right font-mono text-indigo-400">
                        {formatCurrency(u.profit || u.totalProfit)}
                      </td>
                      <td className="py-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          u.isBlocked ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'
                        }`}>
                          {u.isBlocked ? 'Frozen' : 'Active'}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => onSelectUser(u)}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] transition shadow-md shadow-indigo-600/20 active:scale-95"
                        >
                          Manage
                        </button>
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
  );
}
