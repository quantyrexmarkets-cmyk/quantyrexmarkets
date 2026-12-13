import React, { useState, useEffect } from 'react';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  ExternalLink, 
  Eye, 
  FileText, 
  AlertCircle, 
  ArrowUpRight, 
  ArrowDownLeft, 
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { extractCurrencyCode, DEFAULT_RATES, CURRENCY_SYMBOLS } from '../../utils/currency';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://quantyrexmarkets-backend.vercel.app/api';

let ratesCache = null;
const loadRates = async () => {
  if (ratesCache) return ratesCache;
  try {
    const r = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
    const d = await r.json();
    if (d && d.rates) { ratesCache = d.rates; return ratesCache; }
  } catch (e) {}
  return DEFAULT_RATES;
};

const useRates = () => {
  const [rates, setRates] = useState(DEFAULT_RATES);
  useEffect(() => { loadRates().then(setRates); }, []);
  return rates;
};

const userName = (u) => {
  if (!u || typeof u !== 'object') return 'Unknown';
  const n = ((u.firstName || '') + ' ' + (u.lastName || '')).trim();
  return n || u.email || 'Unknown';
};

const money = (usd, rawCurrency, rates) => {
  let code = extractCurrencyCode(rawCurrency);
  if (!rates[code]) code = 'USD';
  const n = (Number(usd) || 0) * (rates[code] || 1);
  const sym = CURRENCY_SYMBOLS[code] || (code + ' ');
  return { code, text: sym + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) };
};

const getAuthHeaders = () => {
  const token = localStorage.getItem('token') || localStorage.getItem('adminToken');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

/* ==========================================================================
   1. KYC QUEUE VIEW
   ========================================================================== */
export function KYCQueueView({ onSelectUser, onRefresh }) {
  const [kycList, setKycList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending'); // 'pending' | 'all' | 'approved' | 'rejected'
  const [searchTerm, setSearchTerm] = useState('');
  const [actionLoading, setActionLoading] = useState(null);
  const [selectedDoc, setSelectedDoc] = useState(null);

  const fetchKycQueue = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/admin/kyc`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.users)) {
        setKycList(data.users);
      } else if (Array.isArray(data)) {
        setKycList(data);
      }
    } catch (err) {
      console.error('Failed to fetch KYC queue:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKycQueue();
  }, []);

  const handleKycStatus = async (userId, newStatus, reason = '') => {
    try {
      setActionLoading(userId);
      const res = await fetch(`${API_BASE_URL}/admin/kyc/${userId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (res.ok) {
        await fetchKycQueue();
        if (onRefresh) onRefresh();
      }
    } catch (err) {
      console.error('Error updating KYC:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredUsers = kycList.filter(user => {
    const status = (user.kycStatus || 'unverified').toLowerCase();
    const matchesFilter = filter === 'all' 
      ? true 
      : filter === 'pending' 
        ? status === 'pending' || status === 'submitted' || status === 'in_review'
        : status === filter;
    
    const term = searchTerm.toLowerCase();
    const matchesSearch = !term || 
      `${user.firstName || ''} ${user.lastName || ''}`.toLowerCase().includes(term) ||
      (user.email || '').toLowerCase().includes(term);

    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-4">
      {/* Filters and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex items-center gap-2">
          {['pending', 'approved', 'rejected', 'all'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors ${
                filter === f
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#101625] text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search user..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-[#101625] border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
          <button
            onClick={fetchKycQueue}
            className="p-1.5 bg-[#101625] border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 rounded-lg"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Queue List */}
      <div className="bg-[#101625] border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-500 text-xs">Loading KYC requests...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs">
            No KYC requests found under "{filter}".
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filteredUsers.map((user) => {
              const status = (user.kycStatus || 'unverified').toLowerCase();
              return (
                <div key={user._id || user.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#141c2e] transition-colors">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-slate-800 text-blue-400 font-semibold text-xs flex items-center justify-center shrink-0 border border-slate-700 overflow-hidden">
                      {(user.avatar || user.kycData?.selfie) ? (
                        <img src={user.avatar || user.kycData.selfie} alt="" className="w-full h-full object-cover" />
                      ) : (
                        (user.firstName?.[0] || user.email?.[0] || 'U').toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-100 truncate">
                          {user.firstName || user.lastName ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Unnamed User'}
                        </span>
                        <span className={`px-2 py-0.5 text-[10px] rounded-full uppercase tracking-wider font-semibold ${
                          status === 'approved' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                          status === 'pending' || status === 'submitted' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                          status === 'rejected' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                          'bg-slate-700/20 text-slate-400 border border-slate-700/30'
                        }`}>
                          {status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 truncate mt-0.5">{user.email}</div>
                      
                      {/* Document Links if present */}
                      {user.kycData && (
                        <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-slate-400">
                          <span className="text-slate-500">Doc:</span>
                          <span className="text-slate-300 font-medium">{user.kycData.idType || 'Identity Document'}{user.kycData.idNumber ? ' - ' + user.kycData.idNumber : ''}</span>
                          {[['idFront', 'ID Front'], ['idBack', 'ID Back'], ['selfie', 'Selfie']].filter(([k]) => user.kycData[k]).map(([k, l]) => (
                            <button
                              key={k}
                              onClick={() => setSelectedDoc(user.kycData[k])}
                              className="text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 font-medium ml-2"
                            >
                              <Eye className="w-3 h-3" /> {l}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    <button
                      onClick={() => handleKycStatus(user._id || user.id, 'approved')}
                      disabled={actionLoading === (user._id || user.id)}
                      className="px-3 py-1.5 bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/30 text-emerald-400 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition disabled:opacity-50"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      onClick={() => handleKycStatus(user._id || user.id, 'rejected', 'Verification documents did not meet requirements')}
                      disabled={actionLoading === (user._id || user.id)}
                      className="px-3 py-1.5 bg-rose-600/15 hover:bg-rose-600/25 border border-rose-500/30 text-rose-400 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                    {onSelectUser && (
                      <button
                        onClick={() => onSelectUser(user)}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium rounded-lg inline-flex items-center gap-1 transition"
                      >
                        Manage <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Document Preview Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#101625] border border-slate-800 rounded-xl p-4 max-w-2xl w-full max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-semibold text-white">KYC Document Preview</h3>
              <button onClick={() => setSelectedDoc(null)} className="text-slate-400 hover:text-white text-xs">Close</button>
            </div>
            <div className="flex-1 overflow-auto py-4 flex items-center justify-center">
              <img src={selectedDoc} alt="KYC Document" className="max-w-full max-h-[60vh] object-contain rounded" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   2. DEPOSITS QUEUE VIEW
   ========================================================================== */
export function DepositsQueueView({ onSelectUser, onRefresh }) {
  const [deposits, setDeposits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending'); // 'pending' | 'approved' | 'all'
  const rates = useRates();
  const [actionLoading, setActionLoading] = useState(null);

  const fetchDeposits = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/admin/deposits`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.transactions)) {
        setDeposits(data.transactions);
      } else if (Array.isArray(data)) {
        setDeposits(data);
      } else {
        setDeposits([]);
      }
    } catch (err) {
      console.error('Failed to fetch deposits:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeposits();
  }, []);

  const handleStatusUpdate = async (txId, newStatus) => {
    try {
      setActionLoading(txId);
      const res = await fetch(`${API_BASE_URL}/admin/deposits/${txId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (res.ok) {
        await fetchDeposits();
        if (onRefresh) onRefresh();
      }
    } catch (err) {
      console.error('Error updating deposit status:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredDeposits = deposits.filter(tx => {
    if (filter === 'all') return true;
    return (tx.status || 'pending').toLowerCase() === filter;
  });

  return (
    <div className="space-y-4">
      {/* Header and Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {['pending', 'approved', 'all'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors ${
                filter === f
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#101625] text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <button
          onClick={fetchDeposits}
          className="p-1.5 bg-[#101625] border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 rounded-lg"
          title="Refresh"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Queue List */}
      <div className="bg-[#101625] border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-500 text-xs">Loading deposits...</div>
        ) : filteredDeposits.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs">No {filter} deposit requests found.</div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filteredDeposits.map((tx) => {
              const status = (tx.status || 'pending').toLowerCase();
              return (
                <div key={tx._id || tx.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#141c2e] transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                      <ArrowDownLeft className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-100">
                          {money(tx.amount, tx.user?.currency, rates).text}
                        </span>
                        {money(tx.amount, tx.user?.currency, rates).code !== 'USD' && (<span className="text-xs text-slate-500">{money(tx.amount, tx.user?.currency, rates).code} · ${Number(tx.amount || 0).toFixed(2)} USD</span>)}
                        <span className={`px-2 py-0.5 text-[10px] rounded-full uppercase tracking-wider font-semibold ${
                          status === 'approved' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                          status === 'pending' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                          'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}>
                          {status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        User: <span className="text-slate-300 font-medium">{userName(tx.user)}{tx.user?.email ? ' (' + tx.user.email + ')' : ''}</span>
                        {tx.method && <span className="ml-2 text-slate-500">• Via {tx.method}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    {status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleStatusUpdate(tx._id || tx.id, 'approved')}
                          disabled={actionLoading === (tx._id || tx.id)}
                          className="px-3 py-1.5 bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/30 text-emerald-400 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition disabled:opacity-50"
                        >
                          <CheckCircle className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => handleStatusUpdate(tx._id || tx.id, 'rejected')}
                          disabled={actionLoading === (tx._id || tx.id)}
                          className="px-3 py-1.5 bg-rose-600/15 hover:bg-rose-600/25 border border-rose-500/30 text-rose-400 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ==========================================================================
   3. WITHDRAWALS QUEUE VIEW
   ========================================================================== */
export function WithdrawalsQueueView({ onSelectUser, onRefresh }) {
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending'); // 'pending' | 'approved' | 'all'
  const rates = useRates();
  const [actionLoading, setActionLoading] = useState(null);

  const fetchWithdrawals = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/admin/withdrawals`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.transactions)) {
        setWithdrawals(data.transactions);
      } else if (Array.isArray(data)) {
        setWithdrawals(data);
      } else {
        setWithdrawals([]);
      }
    } catch (err) {
      console.error('Failed to fetch withdrawals:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWithdrawals();
  }, []);

  const handleStatusUpdate = async (txId, newStatus) => {
    try {
      setActionLoading(txId);
      const res = await fetch(`${API_BASE_URL}/admin/withdrawals/${txId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (res.ok) {
        await fetchWithdrawals();
        if (onRefresh) onRefresh();
      }
    } catch (err) {
      console.error('Error updating withdrawal status:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredWithdrawals = withdrawals.filter(tx => {
    if (filter === 'all') return true;
    return (tx.status || 'pending').toLowerCase() === filter;
  });

  return (
    <div className="space-y-4">
      {/* Header and Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {['pending', 'approved', 'all'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors ${
                filter === f
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#101625] text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <button
          onClick={fetchWithdrawals}
          className="p-1.5 bg-[#101625] border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 rounded-lg"
          title="Refresh"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Queue List */}
      <div className="bg-[#101625] border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-500 text-xs">Loading withdrawals...</div>
        ) : filteredWithdrawals.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs">No {filter} withdrawal requests found.</div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filteredWithdrawals.map((tx) => {
              const status = (tx.status || 'pending').toLowerCase();
              return (
                <div key={tx._id || tx.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#141c2e] transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                      <ArrowUpRight className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-100">
                          {money(tx.amount, tx.user?.currency, rates).text}
                        </span>
                        {money(tx.amount, tx.user?.currency, rates).code !== 'USD' && (<span className="text-xs text-slate-500">{money(tx.amount, tx.user?.currency, rates).code} · ${Number(tx.amount || 0).toFixed(2)} USD</span>)}
                        <span className={`px-2 py-0.5 text-[10px] rounded-full uppercase tracking-wider font-semibold ${
                          status === 'approved' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                          status === 'pending' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                          'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}>
                          {status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        User: <span className="text-slate-300 font-medium">{userName(tx.user)}{tx.user?.email ? ' (' + tx.user.email + ')' : ''}</span>
                        {tx.walletAddress && <span className="ml-2 text-slate-500 font-mono text-[11px] truncate max-w-xs">• To: {tx.walletAddress}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    {status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleStatusUpdate(tx._id || tx.id, 'approved')}
                          disabled={actionLoading === (tx._id || tx.id)}
                          className="px-3 py-1.5 bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/30 text-emerald-400 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition disabled:opacity-50"
                        >
                          <CheckCircle className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => handleStatusUpdate(tx._id || tx.id, 'rejected')}
                          disabled={actionLoading === (tx._id || tx.id)}
                          className="px-3 py-1.5 bg-rose-600/15 hover:bg-rose-600/25 border border-rose-500/30 text-rose-400 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default { KYCQueueView, DepositsQueueView, WithdrawalsQueueView };
