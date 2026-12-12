import React from 'react';
import { 
  LayoutDashboard, Users, ArrowDownToLine, ArrowUpFromLine, 
  TrendingUp, FileCheck, CreditCard, Mail, Shield, RefreshCw 
} from 'lucide-react';

export default function AdminSidebar({ activeTab, setActiveTab, counts = {}, onSync, onExit, loading }) {
  const menu = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16}/> },
    { id: 'users', label: 'User Directory', icon: <Users size={16}/>, badge: counts.users },
    { id: 'deposits', label: 'Deposits', icon: <ArrowDownToLine size={16}/>, count: counts.deposits, color: '#10B981' },
    { id: 'withdrawals', label: 'Withdrawals', icon: <ArrowUpFromLine size={16}/>, count: counts.withdrawals, color: '#EF4444' },
    { id: 'trades', label: 'Trades & Bots', icon: <TrendingUp size={16}/> },
    { id: 'kyc', label: 'KYC Reviews', icon: <FileCheck size={16}/>, count: counts.kyc, color: '#F59E0B' },
    { id: 'fees', label: 'Fee Center', icon: <CreditCard size={16}/> },
    { id: 'email', label: 'Email Broadcast', icon: <Mail size={16}/> }
  ];

  return (
    <aside style={{ width: '250px', background: '#0B0F19', borderRight: '1px solid #1E293B', display: 'flex', flexDirection: 'column', height: '100vh', position: 'sticky', top: 0, zIndex: 100 }}>
      <div style={{ padding: '22px 18px', borderBottom: '1px solid #1E293B', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Shield size={18} color="#FFF"/>
        </div>
        <div>
          <div style={{ fontSize: '13px', fontWeight: '800', letterSpacing: '0.05em', color: '#FFF' }}>QUANTYREX</div>
          <div style={{ fontSize: '9px', color: '#818CF8', fontWeight: '700', letterSpacing: '0.1em' }}>MASTER CONTROL</div>
        </div>
      </div>

      <nav style={{ padding: '14px 10px', flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', overflowY: 'auto' }}>
        {menu.map(item => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '9px 12px', borderRadius: '7px', border: 'none', cursor: 'pointer',
                background: active ? 'rgba(99, 102, 241, 0.16)' : 'transparent',
                color: active ? '#818CF8' : '#94A3B8',
                fontWeight: active ? '700' : '500', fontSize: '12px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                {item.icon} {item.label}
              </div>
              {item.count > 0 && (
                <span style={{ background: item.color, color: '#FFF', fontSize: '9px', padding: '2px 6px', borderRadius: '10px', fontWeight: '800' }}>
                  {item.count}
                </span>
              )}
              {item.badge && <span style={{ color: '#475569', fontSize: '10px', fontWeight: '600' }}>{item.badge}</span>}
            </button>
          );
        })}
      </nav>

      <div style={{ padding: '14px', borderTop: '1px solid #1E293B', display: 'flex', gap: '6px' }}>
        <button onClick={onSync} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '8px', background: '#1E293B', color: '#CBD5E1', border: 'none', borderRadius: '6px', fontSize: '11px', fontWeight: '600', cursor: 'pointer' }}>
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''}/> Sync
        </button>
        <button onClick={onExit} style={{ padding: '8px 12px', background: 'transparent', color: '#94A3B8', border: '1px solid #1E293B', borderRadius: '6px', fontSize: '11px', fontWeight: '600', cursor: 'pointer' }}>
          Exit
        </button>
      </div>
    </aside>
  );
}
