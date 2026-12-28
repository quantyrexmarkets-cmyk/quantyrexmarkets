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
  UserCheck,
  CreditCard,
  Copy,
  Check,
  Phone,
  MapPin,
  Wallet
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
  if (!u || typeof u !== 'object') return 'Unknown Trader';
  const n = ((u.firstName || '') + ' ' + (u.lastName || '')).trim() || u.name;
  return n || u.email || 'Unknown Trader';
};

const money = (usd, rawCurrency, rates) => {
  let code = extractCurrencyCode(rawCurrency);
  if (!rates[code]) code = 'USD';
  const n = (Number(usd) || 0) * (rates[code] || 1);
  const sym = CURRENCY_SYMBOLS[code] || (code + ' ');
  return { code, text: sym + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) };
};

const getAuthHeaders = () => {
  const token = localStorage.getItem('token') || localStorage.getItem('adminToken') || localStorage.getItem('quantyrex_admin_token');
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
      } else if (Array.isArray(data.requests)) {
        setKycList(data.requests);
      } else {
        setKycList([]);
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

  const handleKycStatus = async (userId, newStatus) => {
    try {
      setActionLoading(userId);
      const res = await fetch(`${API_BASE_URL}/admin/kyc/${userId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        await fetchKycQueue();
        if (onRefresh) onRefresh();
      }
    } catch (err) {
      console.error('Failed to update KYC status:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredKyc = kycList.filter((item) => {
    const status = (item.kycStatus || item.status || 'pending').toLowerCase();
    const uName = userName(item.user || item).toLowerCase();
    const email = (item.user?.email || item.email || '').toLowerCase();
    const matchesSearch = uName.includes(searchTerm.toLowerCase()) || email.includes(searchTerm.toLowerCase());
    
    if (filter === 'all') return matchesSearch;
    if (filter === 'pending') return matchesSearch && (status === 'pending' || status === 'submitted');
    if (filter === 'approved') return matchesSearch && (status === 'approved' || status === 'verified');
    if (filter === 'rejected') return matchesSearch && status === 'rejected';
    return matchesSearch;
  });

  return (
    <div className="space-y-4">
      {/* Document View Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelectedDoc(null)}>
          <div className="bg-[#0e1422] border border-slate-700 rounded-2xl max-w-2xl w-full p-4 overflow-hidden shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-cyan-400" /> Identity Document Verification
              </h3>
              <button onClick={() => setSelectedDoc(null)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white">
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 flex items-center justify-center bg-slate-950/80 rounded-xl p-2 max-h-[70vh] overflow-auto">
              <img src={selectedDoc} alt="KYC Document" className="max-w-full max-h-[65vh] object-contain rounded-lg" />
            </div>
            <div className="mt-3 flex justify-end">
              <a href={selectedDoc} target="_blank" rel="noreferrer" className="text-xs text-blue-400 hover:underline flex items-center gap-1">
                Open Full Document <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Header and Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {['pending', 'approved', 'rejected', 'all'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
                filter === f
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-[#101625] text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search user or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#101625] border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
          <button
            onClick={fetchKycQueue}
            className="p-1.5 bg-[#101625] border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 rounded-lg transition"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Queue List */}
      <div className="bg-[#101625] border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        {loading ? (
          <div className="py-16 text-center text-slate-500 text-xs">Loading KYC verifications...</div>
        ) : filteredKyc.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs">No {filter} KYC records found.</div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filteredKyc.map((item) => {
              const u = item.user || item;
              const status = (item.kycStatus || item.status || 'pending').toLowerCase();
              const docFront = item.documentFront || item.kycDocument || item.idCardFront || item.passport;
              const docBack = item.documentBack || item.idCardBack;

              return (
                <div key={item._id || u._id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#141c2e]/60 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{userName(u)}</span>
                        <span className={`px-2 py-0.5 text-[10px] rounded-full uppercase tracking-wider font-bold ${
                          status === 'approved' || status === 'verified' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                          status === 'pending' || status === 'submitted' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                          'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}>
                          {status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-2 flex-wrap">
                        <span>{u.email}</span>
                        {u.country && <span>• 📍 {u.country}</span>}
                        {item.documentType && <span className="text-slate-500">• Type: {item.documentType}</span>}
                      </div>
                    </div>
                  </div>

                  {/* Documents & Action Buttons */}
                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    {docFront && (
                      <button
                        onClick={() => setSelectedDoc(docFront)}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg inline-flex items-center gap-1.5 border border-slate-700 transition"
                      >
                        <FileText className="w-3.5 h-3.5 text-cyan-400" /> Front Doc
                      </button>
                    )}
                    {docBack && (
                      <button
                        onClick={() => setSelectedDoc(docBack)}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg inline-flex items-center gap-1.5 border border-slate-700 transition"
                      >
                        <FileText className="w-3.5 h-3.5 text-cyan-400" /> Back Doc
                      </button>
                    )}
                    {(status === 'pending' || status === 'submitted') && (
                      <>
                        <button
                          onClick={() => handleKycStatus(u._id || item._id, 'approved')}
                          disabled={actionLoading === (u._id || item._id)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-lg inline-flex items-center gap-1 transition disabled:opacity-50"
                        >
                          <CheckCircle className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => handleKycStatus(u._id || item._id, 'rejected')}
                          disabled={actionLoading === (u._id || item._id)}
                          className="px-3 py-1.5 bg-rose-600/15 hover:bg-rose-600/25 border border-rose-500/30 text-rose-400 text-xs font-semibold rounded-lg inline-flex items-center gap-1 transition disabled:opacity-50"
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
   2. DEPOSITS QUEUE VIEW (FULL DETAILS & PAYMENT PROOF)
   ========================================================================== */
export function DepositsQueueView({ onSelectUser, onRefresh }) {
  const [deposits, setDeposits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending'); // 'pending' | 'approved' | 'all'
  const [previewProof, setPreviewProof] = useState(null);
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
    if (!window.confirm(`Are you sure you want to mark this deposit as ${newStatus}?`)) return;
    try {
      setActionLoading(txId);
      const res = await fetch(`${API_BASE_URL}/admin/deposits/${txId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: newStatus })
      });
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
      {/* Proof Preview Modal */}
      {previewProof && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPreviewProof(null)}>
          <div className="bg-[#0e1422] border border-slate-700 rounded-2xl max-w-2xl w-full p-4 overflow-hidden shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" /> Payment Proof / Deposit Receipt
              </h3>
              <button onClick={() => setPreviewProof(null)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white">
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 flex items-center justify-center bg-slate-950/80 rounded-xl p-2 max-h-[70vh] overflow-auto">
              <img src={previewProof} alt="Deposit Proof" className="max-w-full max-h-[65vh] object-contain rounded-lg" />
            </div>
            <div className="mt-3 flex justify-end">
              <a href={previewProof} target="_blank" rel="noreferrer" className="text-xs text-blue-400 hover:underline flex items-center gap-1">
                Open Full Image <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Header and Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {['pending', 'approved', 'all'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
                filter === f
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-[#101625] text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <button
          onClick={fetchDeposits}
          className="p-1.5 bg-[#101625] border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 rounded-lg transition"
          title="Refresh"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Queue List */}
      <div className="bg-[#101625] border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        {loading ? (
          <div className="py-16 text-center text-slate-500 text-xs">Loading deposits...</div>
        ) : filteredDeposits.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs">No {filter} deposit requests found.</div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filteredDeposits.map((tx) => {
              const status = (tx.status || 'pending').toLowerCase();
              const u = tx.user || {};
              const uName = userName(u);
              const userCurr = u.currency || tx.currency || 'USD';
              const proof = tx.proofImage || tx.proof || tx.receipt;

              return (
                <div key={tx._id || tx.id} className="p-4 sm:p-5 hover:bg-[#141c2e]/60 transition-colors space-y-3.5">
                  {/* Top Bar: Amount, Status, and Action Buttons */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                        <ArrowDownLeft className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-base font-bold text-white font-mono">
                            {money(tx.amount, userCurr, rates).text}
                          </span>
                          {money(tx.amount, userCurr, rates).code !== 'USD' && (
                            <span className="text-xs text-slate-400 font-mono">
                              ({money(tx.amount, userCurr, rates).code} · ${Number(tx.amount || 0).toFixed(2)} USD)
                            </span>
                          )}
                          <span className={`px-2 py-0.5 text-[10px] rounded-full uppercase tracking-wider font-bold ${
                            status === 'approved' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                            status === 'pending' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                            'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}>
                            {status}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Submitted on {tx.createdAt ? new Date(tx.createdAt).toLocaleString() : 'N/A'}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                      {status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleStatusUpdate(tx._id || tx.id, 'approved')}
                            disabled={actionLoading === (tx._id || tx.id)}
                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-lg inline-flex items-center gap-1.5 transition disabled:opacity-50 shadow-sm"
                          >
                            <CheckCircle className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(tx._id || tx.id, 'rejected')}
                            disabled={actionLoading === (tx._id || tx.id)}
                            className="px-3.5 py-1.5 bg-rose-600/15 hover:bg-rose-600/25 border border-rose-500/30 text-rose-400 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </>
                      )}
                      {onSelectUser && u._id && (
                        <button
                          onClick={() => onSelectUser(u)}
                          className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg inline-flex items-center gap-1 transition"
                        >
                          <Eye className="w-3 h-3" /> Manage Trader
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Detail Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 bg-[#0b0f19] border border-slate-800/80 rounded-xl p-3 text-xs">
                    {/* User Info */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Trader Information</span>
                      <p className="font-semibold text-white">{uName}</p>
                      <p className="text-slate-400 text-[11px] truncate">{u.email || 'No email'}</p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 pt-0.5">
                        {u.phone && <span>📞 {u.phone}</span>}
                        {u.country && <span>📍 {u.country}</span>}
                      </div>
                    </div>

                    {/* Deposit Method Details */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Method & Details</span>
                      <p className="font-medium text-slate-200 capitalize">
                        {tx.method || tx.paymentMethod || 'Direct Deposit'}
                      </p>
                      {tx.purpose && (
                        <p className="text-[11px] text-blue-400 font-mono">
                          Purpose: {tx.purpose === 'pro_subscription' ? 'PRO VIP Upgrade' : tx.purpose}
                        </p>
                      )}
                      {tx.walletAddress && (
                        <p className="text-[11px] text-slate-400 font-mono truncate">
                          Address: {tx.walletAddress}
                        </p>
                      )}
                    </div>

                    {/* Payment Receipt / Proof */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Payment Proof</span>
                      {proof ? (
                        <button
                          onClick={() => setPreviewProof(proof)}
                          className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-medium transition"
                        >
                          <FileText className="w-3.5 h-3.5 text-emerald-400" />
                          <span>View Receipt Image</span>
                          <Eye className="w-3 h-3 text-slate-400" />
                        </button>
                      ) : (
                        <span className="text-slate-500 text-[11px] italic">No receipt attached</span>
                      )}
                    </div>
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
   3. WITHDRAWALS QUEUE VIEW (FULL USER & BANK DETAILS)
   ========================================================================== */
export function WithdrawalsQueueView({ onSelectUser, onRefresh }) {
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending'); // 'pending' | 'approved' | 'all'
  const rates = useRates();
  const [actionLoading, setActionLoading] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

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
    if (!window.confirm(`Are you sure you want to mark this withdrawal as ${newStatus}?`)) return;
    try {
      setActionLoading(txId);
      const res = await fetch(`${API_BASE_URL}/admin/withdrawals/${txId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: newStatus })
      });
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

  const handleCopy = (text, key) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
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
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
                filter === f
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-[#101625] text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <button
          onClick={fetchWithdrawals}
          className="p-1.5 bg-[#101625] border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 rounded-lg transition"
          title="Refresh"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Queue List */}
      <div className="bg-[#101625] border border-slate-800 rounded-xl overflow-hidden shadow-lg">
        {loading ? (
          <div className="py-16 text-center text-slate-500 text-xs">Loading withdrawals...</div>
        ) : filteredWithdrawals.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs">No {filter} withdrawal requests found.</div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filteredWithdrawals.map((tx) => {
              const status = (tx.status || 'pending').toLowerCase();
              const u = tx.user || {};
              const uName = userName(u);
              const userCurr = u.currency || tx.currency || 'USD';
              
              // Extract details across multiple formats
              const bank = tx.bankDetails || {};
              const method = (tx.method || bank.method || (tx.walletAddress ? 'crypto' : 'bank')).toLowerCase();
              
              const bName = bank.bankName || tx.bankName;
              const accName = bank.accountName || bank.accountHolder || tx.accountName;
              const accNum = bank.accountNumber || tx.accountNumber;
              const swift = bank.swiftCode || bank.swift || bank.ifsc || tx.swiftCode;
              
              const coin = tx.coin || bank.coin || 'USDT';
              const network = tx.network || bank.network || 'TRC20';
              const walletAddr = tx.walletAddress || bank.walletAddress || tx.address;
              
              const cashtag = bank.cashtag || bank.tag || walletAddr;
              const paypalEmail = bank.paypalEmail || bank.email || walletAddr;
              const receiverName = bank.receiverName || tx.receiverName;
              const receiverAddress = bank.receiverAddress || tx.receiverAddress;
              const receiverPhone = bank.receiverPhone || tx.receiverPhone;

              const isCrypto = method.includes('crypto') || (!bName && !!walletAddr && !cashtag && !paypalEmail);
              const isBank = method.includes('bank') || !!bName || !!accNum;
              const isCashApp = method.includes('cashapp') || method.includes('cash');
              const isPayPal = method.includes('paypal');
              const isWestern = method.includes('western') || method.includes('moneygram');

              return (
                <div key={tx._id || tx.id} className="p-4 sm:p-5 hover:bg-[#141c2e]/60 transition-colors space-y-3.5">
                  {/* Top Bar: Amount, Method Badge, Status, and Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                        <ArrowUpRight className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-base font-bold text-white font-mono">
                            {money(tx.amount, userCurr, rates).text}
                          </span>
                          {money(tx.amount, userCurr, rates).code !== 'USD' && (
                            <span className="text-xs text-slate-400 font-mono">
                              ({money(tx.amount, userCurr, rates).code} · ${Number(tx.amount || 0).toFixed(2)} USD)
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase">
                            {method}
                          </span>
                          <span className={`px-2 py-0.5 text-[10px] rounded-full uppercase tracking-wider font-bold ${
                            status === 'approved' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                            status === 'pending' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                            'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}>
                            {status}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Requested on {tx.createdAt ? new Date(tx.createdAt).toLocaleString() : 'N/A'}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                      {status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleStatusUpdate(tx._id || tx.id, 'approved')}
                            disabled={actionLoading === (tx._id || tx.id)}
                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs rounded-lg inline-flex items-center gap-1.5 transition disabled:opacity-50 shadow-sm"
                          >
                            <CheckCircle className="w-3.5 h-3.5" /> Approve Payout
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(tx._id || tx.id, 'rejected')}
                            disabled={actionLoading === (tx._id || tx.id)}
                            className="px-3.5 py-1.5 bg-rose-600/15 hover:bg-rose-600/25 border border-rose-500/30 text-rose-400 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </>
                      )}
                      {onSelectUser && u._id && (
                        <button
                          onClick={() => onSelectUser(u)}
                          className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg inline-flex items-center gap-1 transition"
                        >
                          <Eye className="w-3 h-3" /> Manage Trader
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Comprehensive Details Card */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 bg-[#0b0f19] border border-slate-800/80 rounded-xl p-3.5 text-xs">
                    
                    {/* Column 1: Trader Info */}
                    <div className="space-y-1.5 border-b md:border-b-0 md:border-r border-slate-800/80 pb-2.5 md:pb-0 md:pr-3">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                        <UserCheck className="w-3 h-3 text-blue-400" /> Trader Details
                      </span>
                      <p className="font-bold text-white text-sm">{uName}</p>
                      <p className="text-slate-400 text-xs font-mono">{u.email || 'No email'}</p>
                      <div className="text-[11px] text-slate-400 space-y-0.5 pt-1">
                        {u.phone && <p>📞 Phone: <span className="text-slate-200">{u.phone}</span></p>}
                        {u.country && <p>📍 Country: <span className="text-slate-200">{u.country}</span></p>}
                        {u.balance !== undefined && (
                          <p>💼 Portfolio Balance: <span className="text-emerald-400 font-mono font-semibold">${Number(u.balance).toFixed(2)} USD</span></p>
                        )}
                      </div>
                    </div>

                    {/* Column 2: Withdrawal / Bank Payout Details */}
                    <div className="space-y-1.5 md:col-span-1 lg:col-span-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-emerald-400" /> Payout Destination & Account
                      </span>

                      {/* Case A: Bank Transfer */}
                      {isBank && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/60">
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase block font-semibold">Bank Name</span>
                            <span className="font-bold text-white text-xs">{bName || 'Not specified'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase block font-semibold">Account Holder</span>
                            <span className="font-semibold text-slate-200 text-xs">{accName || uName}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase block font-semibold">Account Number</span>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-emerald-400 text-xs">{accNum || 'N/A'}</span>
                              {accNum && (
                                <button
                                  onClick={() => handleCopy(accNum, `acc-${tx._id}`)}
                                  className="text-[10px] text-blue-400 hover:underline"
                                >
                                  {copiedKey === `acc-${tx._id}` ? '✓ Copied' : 'Copy'}
                                </button>
                              )}
                            </div>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase block font-semibold">SWIFT / IFSC / Routing</span>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-slate-200 text-xs">{swift || 'N/A'}</span>
                              {swift && (
                                <button
                                  onClick={() => handleCopy(swift, `swift-${tx._id}`)}
                                  className="text-[10px] text-blue-400 hover:underline"
                                >
                                  {copiedKey === `swift-${tx._id}` ? '✓ Copied' : 'Copy'}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Case B: Cryptocurrency */}
                      {isCrypto && (
                        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/60 space-y-1.5">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold text-white uppercase">{coin}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-mono font-bold border border-blue-500/20">
                              Network: {network}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase block font-semibold">Recipient Wallet Address</span>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="font-mono font-bold text-cyan-300 text-xs break-all bg-slate-900 px-2 py-1 rounded border border-slate-800 select-all">
                                {walletAddr || 'No wallet address recorded'}
                              </span>
                              {walletAddr && (
                                <button
                                  onClick={() => handleCopy(walletAddr, `w-${tx._id}`)}
                                  className="px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-[11px] font-semibold shrink-0"
                                >
                                  {copiedKey === `w-${tx._id}` ? 'Copied!' : 'Copy'}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Case C: CashApp */}
                      {isCashApp && (
                        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/60 space-y-1">
                          <span className="text-[10px] text-slate-500 uppercase block font-semibold">CashTag / ID</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-emerald-400 text-sm">{cashtag || 'N/A'}</span>
                            {cashtag && (
                              <button onClick={() => handleCopy(cashtag, `cash-${tx._id}`)} className="text-[10px] text-blue-400 hover:underline">
                                {copiedKey === `cash-${tx._id}` ? '✓ Copied' : 'Copy'}
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Case D: PayPal */}
                      {isPayPal && (
                        <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/60 space-y-1">
                          <span className="text-[10px] text-slate-500 uppercase block font-semibold">PayPal Email Address</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-blue-400 text-sm">{paypalEmail || 'N/A'}</span>
                            {paypalEmail && (
                              <button onClick={() => handleCopy(paypalEmail, `pp-${tx._id}`)} className="text-[10px] text-blue-400 hover:underline">
                                {copiedKey === `pp-${tx._id}` ? '✓ Copied' : 'Copy'}
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Case E: Western Union / MoneyGram */}
                      {isWestern && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/60">
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase block font-semibold">Receiver Name</span>
                            <span className="font-bold text-white text-xs">{receiverName || uName}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase block font-semibold">Receiver Phone</span>
                            <span className="font-mono text-slate-200 text-xs">{receiverPhone || u.phone || 'N/A'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 uppercase block font-semibold">City / Country</span>
                            <span className="text-slate-200 text-xs">{receiverAddress || u.country || 'N/A'}</span>
                          </div>
                        </div>
                      )}

                      {/* Any custom notes */}
                      {tx.notes && (
                        <p className="text-[11px] text-amber-400/90 italic pt-1">
                          Notes: {tx.notes}
                        </p>
                      )}
                    </div>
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
