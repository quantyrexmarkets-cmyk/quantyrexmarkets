import React, { useState } from 'react';
import {
  Search,
  Crown,
  ShieldCheck,
  ShieldAlert,
  Mail,
  KeyRound,
  CheckCircle2,
  XCircle,
  ExternalLink,
  UserCheck,
  Clock
} from 'lucide-react';

export default function AdminUserTable({ users = [], onSelectUser, onRefresh }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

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

  const isUserActivated = (u) => {
    return u.isActivated !== false && u.status !== 'pending' && u.status !== 'suspended';
  };

  const filteredUsers = users.filter((u) => {
    const name = getUserName(u).toLowerCase();
    const q = search.toLowerCase();
    const matchSearch =
      name.includes(q) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      (u._id && u._id.toLowerCase().includes(q));

    if (!matchSearch) return false;

    if (filter === 'pending_activation') return !isUserActivated(u);
    if (filter === 'active') return isUserActivated(u) && !u.isBlocked;
    if (filter === 'pro') return u.isPro || u.subscription?.active;
    if (filter === 'blocked') return u.isBlocked;
    if (filter === 'kyc') return u.kycStatus === 'submitted' || u.kycStatus === 'pending';

    return true;
  });

  const pendingActivationCount = users.filter(u => !isUserActivated(u)).length;

  return (
    <div className="space-y-4 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Search & Filter Header */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search trader by name, email, or account ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
          />
        </div>

        {/* Filter Badges with Activation Support */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: `All (${users.length})` },
            { id: 'pending_activation', label: `Pending Activation ${pendingActivationCount > 0 ? `(${pendingActivationCount})` : ''}` },
            { id: 'active', label: 'Active Live' },
            { id: 'pro', label: 'Pro Traders' },
            { id: 'kyc', label: 'Pending KYC' },
            { id: 'blocked', label: 'Frozen' }
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => setFilter(pill.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                filter === pill.id
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>
      {/* Directory Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        {filteredUsers.length === 0 ? (
          <div className="text-center py-16 px-4">
            <p className="text-sm font-semibold text-slate-300">No traders match your query.</p>
            <p className="text-xs text-slate-500 mt-1">Try resetting your search query or filter pills.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[760px]">
              <thead className="bg-slate-950/60 border-b border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Trader Name & Email</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Balance</th>
                  <th className="py-3.5 px-4 text-right">Net Deposits</th>
                  <th className="py-3.5 px-4 text-right">Profits</th>
                  <th className="py-3.5 px-4 text-center">KYC & Tier</th>
                  <th className="py-3.5 px-4 text-center">Withdrawal Code</th>
                  <th className="py-3.5 px-4 text-right">Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredUsers.map((u) => {
                  const displayName = getUserName(u);
                  const active = isUserActivated(u);

                  return (
                    <tr key={u._id} className="hover:bg-slate-800/30 transition">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center font-bold text-white text-xs shadow-md">
                            {displayName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-white flex items-center gap-1.5">
                              {displayName}
                              {u.isPro && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono">{u.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Account Status Badge */}
                      <td className="py-3.5 px-4 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase inline-flex items-center gap-1 ${
                          active
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                        }`}>
                          {active ? 'Active' : 'Pending Activation'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-bold text-white">
                        {formatCurrency(u.balance)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono text-emerald-400 font-semibold">
                        {formatCurrency(u.totalDeposits)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono text-indigo-400 font-semibold">
                        {formatCurrency(u.profit || u.totalProfit)}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            u.kycStatus === 'verified' || u.isKycVerified
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : 'bg-slate-700 text-slate-400 border border-slate-600'
                          }`}>
                            {u.kycStatus === 'verified' || u.isKycVerified ? 'Verified' : 'Unverified'}
                          </span>
                          {u.isPro && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30">
                              PRO
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center font-mono">
                        {u.withdrawalCodeRequired ? (
                          <span className="px-2.5 py-1 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-bold text-xs tracking-widest">
                            {u.withdrawalCode || 'LOCKED'}
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px]">None (Open)</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => onSelectUser(u)}
                          className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition shadow-lg shadow-indigo-600/25 active:scale-95"
                        >
                          Manage Trader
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
