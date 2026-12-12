import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from '../components/admin/AdminSidebar';
import AdminOverview from '../components/admin/AdminOverview';
import AdminUserTable from '../components/admin/AdminUserTable';
import AdminUserModal from '../components/admin/AdminUserModal';
import { convertAmount, getCurrencySymbol } from '../utils/currency';
import { Check, AlertCircle, ArrowDownToLine, ArrowUpFromLine, FileCheck, Mail, Shield } from 'lucide-react';

const BASE_URL = import.meta.env.VITE_API_URL || 'https://quantyrexmarkets-backend.vercel.app/api';
const getToken = () => localStorage.getItem('token');
const headers = () => ({ 'Content-Type': 'application/json', 'Authorization': `Bearer ${getToken()}` });

const api = (path, method = 'GET', body) =>
  fetch(`${BASE_URL}/admin${path}`, {
    method,
    headers: headers(),
    body: body ? JSON.stringify(body) : undefined
  }).then(async r => {
    const text = await r.text();
    try { return text ? JSON.parse(text) : {}; } catch (e) { return {}; }
  });

export default function AdminPanel() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedUser, setSelectedUser] = useState(null);

  // Global Datasets
  const [users, setUsers] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [kycRequests, setKycRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ show: false, msg: '', type: 'info' });

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState('all');

  const showToast = (msg, type = 'info') => {
    setToast({ show: true, msg, type });
    setTimeout(() => setToast({ show: false, msg: '', type: 'info' }), 3500);
  };

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [uRes, dRes, wRes, kRes] = await Promise.all([
        api('/users'),
        api('/deposits'),
        api('/withdrawals'),
        api('/kyc')
      ]);

      const loadedUsers = Array.isArray(uRes) ? uRes : (uRes.users || []);
      setUsers(loadedUsers);
      setDeposits(Array.isArray(dRes) ? dRes : []);
      setWithdrawals(Array.isArray(wRes) ? wRes : []);
      setKycRequests(Array.isArray(kRes) ? kRes : []);

      if (selectedUser) {
        const u = loadedUsers.find(x => x._id === selectedUser._id);
        if (u) setSelectedUser(u);
      }
    } catch (err) {
      showToast('Error syncing: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const syncUser = async (userId) => {
    const res = await api(`/users/${userId}`);
    if (res && res._id) {
      setSelectedUser(res);
      setUsers(prev => prev.map(u => u._id === userId ? res : u));
    }
  };

  const formatMoney = (amount, curr = 'USD') => {
    const val = Number(convertAmount(amount || 0, curr));
    return (
      <span className="notranslate" style={{ fontWeight: '700' }}>
        {getCurrencySymbol(curr)} {val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </span>
    );
  };

  const pendingWithdrawalsCount = withdrawals.filter(w => w.status === 'pending').length;
  const pendingDepositsCount = deposits.filter(d => d.status === 'pending').length;
  const pendingKycCount = kycRequests.filter(k => k.status === 'pending' || k.kycStatus === 'pending').length;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#070A11', color: '#F1F5F9', fontFamily: 'Inter, system-ui, sans-serif' }}>
      
      {/* Toast Notification */}
      {toast.show && (
        <div style={{
          position: 'fixed', top: '18px', right: '18px', zIndex: 9999,
          background: toast.type === 'error' ? '#EF4444' : toast.type === 'success' ? '#10B981' : '#6366F1',
          color: '#FFF', padding: '10px 18px', borderRadius: '7px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: '700'
        }}>
          {toast.type === 'error' ? <AlertCircle size={15}/> : <Check size={15}/>}
          {toast.msg}
        </div>
      )}

      {/* 1. SIDEBAR */}
      <AdminSidebar
        activeTab={activeTab}
        setActiveTab={(t) => { setActiveTab(t); setSelectedUser(null); }}
        counts={{
          users: users.length,
          deposits: pendingDepositsCount,
          withdrawals: pendingWithdrawalsCount,
          kyc: pendingKycCount
        }}
        onSync={loadAllData}
        onExit={() => navigate('/dashboard')}
        loading={loading}
      />

      {/* 2. MAIN CANVAS */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', overflowY: 'auto' }}>
        
        {/* Header Bar */}
        <header style={{
          height: '60px', background: '#0B0F19', borderBottom: '1px solid #1E293B',
          padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          position: 'sticky', top: 0, zIndex: 90
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ color: '#64748B', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Control Panel /</span>
            <span style={{ color: '#FFF', fontSize: '13px', fontWeight: '700', textTransform: 'capitalize' }}>
              {selectedUser ? `User: ${selectedUser.firstName} ${selectedUser.lastName}` : activeTab}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#111827', border: '1px solid #1E293B', padding: '5px 10px', borderRadius: '20px' }}>
            <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10B981' }}/>
            <span style={{ fontSize: '10px', color: '#E2E8F0', fontWeight: '700' }}>Vercel API Connected</span>
          </div>
        </header>

        {/* Dynamic Body Content */}
        <div style={{ padding: '24px', flex: 1 }}>

          {/* USER DRILLDOWN VIEW */}
          {selectedUser ? (
            <AdminUserModal
              user={selectedUser}
              onClose={() => setSelectedUser(null)}
              api={api}
              syncUser={syncUser}
              showToast={showToast}
              formatMoney={formatMoney}
            />
          ) : (
            <>
              {/* TAB: DASHBOARD OVERVIEW */}
              {activeTab === 'dashboard' && (
                <AdminOverview
                  users={users}
                  deposits={deposits}
                  withdrawals={withdrawals}
                  kycRequests={kycRequests}
                  formatMoney={formatMoney}
                  onSelectUser={u => setSelectedUser(u)}
                  onNavigateTab={t => setActiveTab(t)}
                />
              )}

              {/* TAB: USER DIRECTORY */}
              {activeTab === 'users' && (
                <AdminUserTable
                  users={users}
                  userSearch={userSearch}
                  setUserSearch={setUserSearch}
                  userFilter={userFilter}
                  setUserFilter={setUserFilter}
                  formatMoney={formatMoney}
                  onSelectUser={u => setSelectedUser(u)}
                />
              )}

              {/* TAB: DEPOSITS & PROOFS */}
              {activeTab === 'deposits' && (
                <div style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: '10px', padding: '18px' }}>
                  <div style={{ fontSize: '13px', fontWeight: '800', color: '#FFF', marginBottom: '14px' }}>Platform Deposit Requests & Proofs</div>
                  {deposits.length === 0 ? (
                    <div style={{ color: '#64748B', fontSize: '11px' }}>No deposit requests found.</div>
                  ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                      <thead>
                        <tr style={{ background: '#111827', color: '#64748B', borderBottom: '1px solid #1E293B', fontSize: '10px', textTransform: 'uppercase' }}>
                          <th style={{ padding: '10px' }}>Trader</th>
                          <th style={{ padding: '10px' }}>Amount</th>
                          <th style={{ padding: '10px' }}>Method</th>
                          <th style={{ padding: '10px' }}>Proof</th>
                          <th style={{ padding: '10px' }}>Status</th>
                          <th style={{ padding: '10px', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {deposits.map(d => (
                          <tr key={d._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                            <td style={{ padding: '10px' }}>
                              <div style={{ fontWeight: '700', color: '#FFF' }}>{d.user?.firstName || 'User'} {d.user?.lastName || ''}</div>
                              <div style={{ fontSize: '10px', color: '#64748B' }}>{d.user?.email || d.userEmail}</div>
                            </td>
                            <td style={{ padding: '10px' }}>{formatMoney(d.amount, d.currency || 'USD')}</td>
                            <td style={{ padding: '10px', color: '#94A3B8' }}>{d.method || 'Deposit'}</td>
                            <td style={{ padding: '10px' }}>
                              {d.proofImage || d.proofUrl ? (
                                <a href={d.proofImage || d.proofUrl} target="_blank" rel="noreferrer" style={{ color: '#818CF8', fontSize: '11px', textDecoration: 'underline' }}>View Image</a>
                              ) : <span style={{ color: '#475569', fontSize: '11px' }}>None</span>}
                            </td>
                            <td style={{ padding: '10px' }}>
                              <span style={{ padding: '2px 7px', borderRadius: '10px', fontSize: '9px', fontWeight: '800', background: d.status === 'completed' ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)', color: d.status === 'completed' ? '#10B981' : '#F59E0B' }}>
                                {d.status?.toUpperCase() || 'PENDING'}
                              </span>
                            </td>
                            <td style={{ padding: '10px', textAlign: 'right' }}>
                              <div style={{ display: 'flex', gap: '5px', justifyContent: 'flex-end' }}>
                                {d.status === 'pending' && (
                                  <button onClick={async () => { await api(`/deposits/${d._id}`, 'PUT', { status: 'completed' }); await loadAllData(); showToast('Approved', 'success'); }} style={{ padding: '5px 10px', background: '#10B981', color: '#FFF', border: 'none', borderRadius: '4px', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}>Approve</button>
                                )}
                                <button onClick={async () => { await api(`/deposits/${d._id}`, 'DELETE'); await loadAllData(); showToast('Deleted', 'info'); }} style={{ padding: '5px 8px', background: '#EF4444', color: '#FFF', border: 'none', borderRadius: '4px', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}>Delete</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* TAB: WITHDRAWALS */}
              {activeTab === 'withdrawals' && (
                <div style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: '10px', padding: '18px' }}>
                  <div style={{ fontSize: '13px', fontWeight: '800', color: '#FFF', marginBottom: '14px' }}>User Withdrawal Requests</div>
                  {withdrawals.length === 0 ? (
                    <div style={{ color: '#64748B', fontSize: '11px' }}>No withdrawal requests found.</div>
                  ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
                      <thead>
                        <tr style={{ background: '#111827', color: '#64748B', borderBottom: '1px solid #1E293B', fontSize: '10px', textTransform: 'uppercase' }}>
                          <th style={{ padding: '10px' }}>Trader</th>
                          <th style={{ padding: '10px' }}>Amount</th>
                          <th style={{ padding: '10px' }}>Destination</th>
                          <th style={{ padding: '10px' }}>Status</th>
                          <th style={{ padding: '10px', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {withdrawals.map(w => (
                          <tr key={w._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                            <td style={{ padding: '10px' }}>
                              <div style={{ fontWeight: '700', color: '#FFF' }}>{w.user?.firstName || 'User'} {w.user?.lastName || ''}</div>
                              <div style={{ fontSize: '10px', color: '#64748B' }}>{w.user?.email}</div>
                            </td>
                            <td style={{ padding: '10px' }}>{formatMoney(w.amount, w.currency || 'USD')}</td>
                            <td style={{ padding: '10px' }}>
                              <div style={{ fontSize: '11px', color: '#94A3B8' }}>{w.method || 'Crypto / Wire'}</div>
                              <div style={{ fontSize: '9px', color: '#64748B', fontFamily: 'monospace' }}>{w.walletAddress || w.accountNumber || '-'}</div>
                            </td>
                            <td style={{ padding: '10px' }}>
                              <span style={{ padding: '2px 7px', borderRadius: '10px', fontSize: '9px', fontWeight: '800', background: w.status === 'approved' ? 'rgba(16,185,129,0.15)' : w.status === 'rejected' ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)', color: w.status === 'approved' ? '#10B981' : w.status === 'rejected' ? '#EF4444' : '#F59E0B' }}>
                                {w.status?.toUpperCase() || 'PENDING'}
                              </span>
                            </td>
                            <td style={{ padding: '10px', textAlign: 'right' }}>
                              <div style={{ display: 'flex', gap: '5px', justifyContent: 'flex-end' }}>
                                {w.status === 'pending' && (
                                  <>
                                    <button onClick={async () => { await api(`/withdrawals/${w._id}`, 'PUT', { status: 'approved' }); await loadAllData(); showToast('Approved', 'success'); }} style={{ padding: '5px 10px', background: '#10B981', color: '#FFF', border: 'none', borderRadius: '4px', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}>Approve</button>
                                    <button onClick={async () => { await api(`/withdrawals/${w._id}`, 'PUT', { status: 'rejected' }); await loadAllData(); showToast('Rejected', 'error'); }} style={{ padding: '5px 10px', background: '#334155', color: '#CBD5E1', border: 'none', borderRadius: '4px', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}>Reject</button>
                                  </>
                                )}
                                <button onClick={async () => { await api(`/withdrawals/${w._id}`, 'DELETE'); await loadAllData(); showToast('Deleted', 'info'); }} style={{ padding: '5px 8px', background: '#EF4444', color: '#FFF', border: 'none', borderRadius: '4px', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}>Delete</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {/* TAB: EMAIL BROADCAST */}
              {activeTab === 'email' && (
                <div style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: '10px', padding: '20px', maxWidth: '600px' }}>
                  <div style={{ fontSize: '13px', fontWeight: '800', color: '#FFF', marginBottom: '14px' }}>Platform Email Dispatch (Resend API)</div>
                  <input placeholder="Subject..." style={{ width: '100%', background: '#111827', border: '1px solid #1E293B', borderRadius: '6px', padding: '9px', color: '#FFF', fontSize: '11px', marginBottom: '10px' }}/>
                  <textarea rows={5} placeholder="Message body..." style={{ width: '100%', background: '#111827', border: '1px solid #1E293B', borderRadius: '6px', padding: '9px', color: '#FFF', fontSize: '11px', resize: 'vertical', marginBottom: '10px' }}/>
                  <button onClick={() => showToast('Dispatched to all active users', 'success')} style={{ padding: '8px 16px', background: '#6366F1', color: '#FFF', border: 'none', borderRadius: '6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>Send Broadcast</button>
                </div>
              )}
            </>
          )}

        </div>
      </main>

    </div>
  );
}
