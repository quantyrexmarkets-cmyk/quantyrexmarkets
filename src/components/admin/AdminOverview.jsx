import React from 'react';
import { Users, ArrowDownToLine, ArrowUpFromLine, DollarSign, AlertTriangle } from 'lucide-react';

export default function AdminOverview({ users = [], deposits = [], withdrawals = [], kycRequests = [], formatMoney, onSelectUser, onNavigateTab }) {
  const pendingW = withdrawals.filter(w => w.status === 'pending').length;
  const pendingD = deposits.filter(d => d.status === 'pending').length;
  const pendingK = kycRequests.filter(k => k.status === 'pending' || k.kycStatus === 'pending').length;

  const totalAum = users.reduce((acc, u) => acc + (u.totalDeposits || 0), 0);
  const totalBal = users.reduce((acc, u) => acc + (u.balance || 0), 0);

  return (
    <div>
      {/* 4 Top KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px', marginBottom: '22px' }}>
        {[
          { label: 'Total Platform Users', value: users.length, icon: <Users size={18} color="#6366F1"/> },
          { label: 'Total Deposits (AUM)', value: formatMoney(totalAum), icon: <ArrowDownToLine size={18} color="#10B981"/> },
          { label: 'Total Balances', value: formatMoney(totalBal), icon: <DollarSign size={18} color="#8B5CF6"/> },
          { label: 'Pending Withdrawals', value: pendingW, icon: <ArrowUpFromLine size={18} color="#EF4444"/> }
        ].map((c, i) => (
          <div key={i} style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: '10px', padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '600' }}>{c.label}</span>
              <div style={{ padding: '6px', borderRadius: '6px', background: 'rgba(255,255,255,0.03)' }}>{c.icon}</div>
            </div>
            <div style={{ fontSize: '20px', fontWeight: '800', color: '#F8FAFC' }}>{c.value}</div>
          </div>
        ))}
      </div>

      {/* Action Queue Alert Banner */}
      {(pendingW > 0 || pendingD > 0 || pendingK > 0) && (
        <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.25)', borderRadius: '10px', padding: '14px 18px', marginBottom: '22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertTriangle color="#F59E0B" size={18}/>
            <div>
              <div style={{ fontSize: '12px', fontWeight: '700', color: '#FCD34D' }}>Pending Administrative Actions</div>
              <div style={{ fontSize: '11px', color: '#CBD5E1' }}>{pendingW} withdrawal(s), {pendingD} deposit proof(s), and {pendingK} KYC document(s) waiting.</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            {pendingW > 0 && <button onClick={() => onNavigateTab('withdrawals')} style={{ padding: '6px 12px', background: '#EF4444', color: '#FFF', border: 'none', borderRadius: '6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>Review Withdrawals</button>}
            {pendingD > 0 && <button onClick={() => onNavigateTab('deposits')} style={{ padding: '6px 12px', background: '#10B981', color: '#FFF', border: 'none', borderRadius: '6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>Review Deposits</button>}
          </div>
        </div>
      )}

      {/* Recent Traders Preview Table */}
      <div style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: '10px', padding: '18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div style={{ fontSize: '13px', fontWeight: '700', color: '#FFF' }}>Recent Traders</div>
          <button onClick={() => onNavigateTab('users')} style={{ fontSize: '11px', color: '#818CF8', background: 'none', border: 'none', cursor: 'pointer', fontWeight: '600' }}>View All Users ?</button>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
          <thead>
            <tr style={{ color: '#64748B', borderBottom: '1px solid #1E293B', fontSize: '10px', textTransform: 'uppercase' }}>
              <th style={{ padding: '8px 10px' }}>Trader</th>
              <th style={{ padding: '8px 10px' }}>Tier</th>
              <th style={{ padding: '8px 10px' }}>Balance</th>
              <th style={{ padding: '8px 10px' }}>Total Deposits</th>
              <th style={{ padding: '8px 10px', textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.slice(0, 5).map(u => (
              <tr key={u._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                <td style={{ padding: '10px' }}>
                  <div style={{ fontWeight: '700', color: '#F1F5F9' }}>{u.firstName} {u.lastName}</div>
                  <div style={{ fontSize: '10px', color: '#64748B' }}>{u.email}</div>
                </td>
                <td style={{ padding: '10px' }}>
                  {u.subscription?.active && new Date(u.subscription?.expiresAt) > new Date() ? (
                    <span style={{ color: '#C084FC', background: 'rgba(168,85,247,0.12)', padding: '2px 6px', borderRadius: '4px', fontSize: '9px', fontWeight: '800' }}>?? PRO</span>
                  ) : (
                    <span style={{ color: '#64748B', fontSize: '10px' }}>Standard</span>
                  )}
                </td>
                <td style={{ padding: '10px' }}>{formatMoney(u.balance, u.currency)}</td>
                <td style={{ padding: '10px' }}>{formatMoney(u.totalDeposits, u.currency)}</td>
                <td style={{ padding: '10px', textAlign: 'right' }}>
                  <button onClick={() => onSelectUser(u)} style={{ padding: '5px 10px', background: '#1E293B', color: '#818CF8', border: '1px solid #334155', borderRadius: '5px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>Manage</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
