import React from 'react';
import { Search, ChevronRight, Crown } from 'lucide-react';

export default function AdminUserTable({ users = [], userSearch, setUserSearch, userFilter, setUserFilter, formatMoney, onSelectUser }) {
  const filteredUsers = users.filter(u => {
    const term = (userSearch || '').toLowerCase();
    const match =
      (u.firstName || '').toLowerCase().includes(term) ||
      (u.lastName || '').toLowerCase().includes(term) ||
      (u.email || '').toLowerCase().includes(term) ||
      (u._id || '').toLowerCase().includes(term);

    if (!match) return false;
    if (userFilter === 'pro') return u.subscription?.active && new Date(u.subscription?.expiresAt) > new Date();
    if (userFilter === 'blocked') return u.isBlocked || u.withdrawalBlocked;
    if (userFilter === 'kyc_pending') return u.kycStatus === 'pending';
    return true;
  });

  return (
    <div>
      {/* Search Bar & Filter Buttons */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '18px', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
          <Search size={14} color="#64748B" style={{ position: 'absolute', left: '12px', top: '12px' }}/>
          <input
            value={userSearch}
            onChange={e => setUserSearch(e.target.value)}
            placeholder="Search by name, email, or user ID..."
            style={{ width: '100%', background: '#0F172A', border: '1px solid #1E293B', borderRadius: '7px', padding: '9px 12px 9px 34px', color: '#FFF', fontSize: '12px', outline: 'none' }}
          />
        </div>
        <div style={{ display: 'flex', gap: '5px' }}>
          {[
            { id: 'all', label: 'All Users' },
            { id: 'pro', label: '?? Pro Only' },
            { id: 'blocked', label: '? Blocked' },
            { id: 'kyc_pending', label: '?? KYC Pending' }
          ].map(f => (
            <button
              key={f.id}
              onClick={() => setUserFilter(f.id)}
              style={{
                padding: '8px 12px', borderRadius: '7px', fontSize: '11px', fontWeight: '600', cursor: 'pointer',
                background: userFilter === f.id ? '#6366F1' : '#0F172A',
                color: userFilter === f.id ? '#FFF' : '#94A3B8',
                border: '1px solid #1E293B'
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: '10px', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
          <thead>
            <tr style={{ background: '#111827', color: '#64748B', borderBottom: '1px solid #1E293B', fontSize: '10px', textTransform: 'uppercase' }}>
              <th style={{ padding: '12px 14px' }}>Trader</th>
              <th style={{ padding: '12px 14px' }}>Membership</th>
              <th style={{ padding: '12px 14px' }}>Balance</th>
              <th style={{ padding: '12px 14px' }}>Total Deposits</th>
              <th style={{ padding: '12px 14px' }}>Total Profit</th>
              <th style={{ padding: '12px 14px' }}>Withdrawal Code</th>
              <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length === 0 ? (
              <tr><td colSpan="7" style={{ padding: '20px', textAlign: 'center', color: '#64748B' }}>No users match search criteria.</td></tr>
            ) : (
              filteredUsers.map(u => (
                <tr key={u._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: '700', color: '#F1F5F9' }}>{u.firstName} {u.lastName}</div>
                    <div style={{ fontSize: '10px', color: '#64748B' }}>{u.email}</div>
                    {u.isBlocked && <span style={{ color: '#EF4444', fontSize: '9px', fontWeight: '800' }}>[BLOCKED] </span>}
                    {u.withdrawalBlocked && <span style={{ color: '#F59E0B', fontSize: '9px', fontWeight: '800' }}>[W-BLOCKED]</span>}
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    {u.subscription?.active && new Date(u.subscription?.expiresAt) > new Date() ? (
                      <span style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#C084FC', border: '1px solid #A855F7', padding: '2px 7px', borderRadius: '10px', fontSize: '9px', fontWeight: '800' }}>?? PRO</span>
                    ) : (
                      <span style={{ color: '#64748B', fontSize: '10px' }}>Standard</span>
                    )}
                  </td>
                  <td style={{ padding: '12px 14px' }}>{formatMoney(u.balance, u.currency)}</td>
                  <td style={{ padding: '12px 14px' }}>{formatMoney(u.totalDeposits, u.currency)}</td>
                  <td style={{ padding: '12px 14px' }}>{formatMoney(u.totalProfit, u.currency)}</td>
                  <td style={{ padding: '12px 14px' }}>
                    {u.withdrawalCode ? (
                      <span style={{ color: '#818CF8', fontWeight: '800', letterSpacing: '2px', background: 'rgba(99,102,241,0.12)', padding: '2px 6px', borderRadius: '4px' }}>
                        {u.withdrawalCode}
                      </span>
                    ) : (
                      <span style={{ color: '#475569', fontSize: '11px' }}>None</span>
                    )}
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                    <button
                      onClick={() => onSelectUser(u)}
                      style={{ padding: '6px 12px', background: '#6366F1', color: '#FFF', border: 'none', borderRadius: '6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      Manage <ChevronRight size={12}/>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
