import React, { useState, useRef } from 'react';
import { Shield, Crown, Mail, DollarSign, X, Check, Lock, Unlock, ArrowUpCircle } from 'lucide-react';
import { toUSD, convertAmount } from '../../utils/currency';

export default function AdminUserModal({ user, onClose, api, syncUser, showToast, formatMoney }) {
  const [subTab, setSubTab] = useState('balances');

  const depositAmtRef = useRef(null);
  const depositNoteRef = useRef(null);
  const profitAmtRef = useRef(null);
  const balanceEditRef = useRef(null);
  const minWRef = useRef(null);
  const msgTextRef = useRef(null);
  const feeTypeRef = useRef('processing');
  const feeLabelRef = useRef(null);
  const feeAmtRef = useRef(null);
  const feeDescRef = useRef(null);

  if (!user) return null;

  return (
    <div style={{ background: '#0B0F19', border: '1px solid #1E293B', borderRadius: '12px', padding: '22px' }}>
      
      {/* Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', paddingBottom: '14px', borderBottom: '1px solid #1E293B' }}>
        <div>
          <button onClick={onClose} style={{ padding: '4px 8px', background: '#1E293B', color: '#94A3B8', border: 'none', borderRadius: '5px', cursor: 'pointer', fontSize: '10px', fontWeight: '700', marginBottom: '6px' }}>
            ? Back to Directory
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h2 style={{ fontSize: '17px', fontWeight: '800', color: '#FFF', margin: 0 }}>{user.firstName} {user.lastName}</h2>
            {user.subscription?.active && new Date(user.subscription?.expiresAt) > new Date() && (
              <span style={{ background: 'rgba(168,85,247,0.15)', color: '#C084FC', border: '1px solid #A855F7', padding: '2px 6px', borderRadius: '4px', fontSize: '9px', fontWeight: '800' }}>?? PRO</span>
            )}
          </div>
          <span style={{ fontSize: '11px', color: '#64748B' }}>{user.email} • ID: {user._id}</span>
        </div>

        <button
          onClick={async () => {
            await api(`/users/${user._id}/block`, 'PUT');
            await syncUser(user._id);
            showToast('Account status updated', 'info');
          }}
          style={{ padding: '7px 12px', background: user.isBlocked ? '#10B981' : '#EF4444', color: '#FFF', border: 'none', borderRadius: '6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
        >
          {user.isBlocked ? 'Unblock User' : 'Block Account'}
        </button>
      </div>

      {/* Sub Tabs */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '16px', borderBottom: '1px solid #1E293B', paddingBottom: '8px' }}>
        {[
          { id: 'balances', label: '1. Balances & Deposits' },
          { id: 'code', label: '2. Withdrawal Code & Limits' },
          { id: 'pro_fees', label: '3. Pro & Fee Manager' }
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            style={{
              padding: '7px 12px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '11px', fontWeight: '700',
              background: subTab === t.id ? '#6366F1' : 'transparent',
              color: subTab === t.id ? '#FFF' : '#94A3B8'
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: BALANCES & DEPOSITS */}
      {subTab === 'balances' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
          <div style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: '8px', padding: '16px' }}>
            <div style={{ fontSize: '11px', color: '#818CF8', fontWeight: '800', textTransform: 'uppercase', marginBottom: '10px' }}>Balances Summary</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
              <span style={{ color: '#94A3B8', fontSize: '11px' }}>Current Balance</span>
              <span style={{ fontWeight: '800', color: '#FFF' }}>{formatMoney(user.balance, user.currency)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
              <span style={{ color: '#94A3B8', fontSize: '11px' }}>Total Profit</span>
              <span style={{ fontWeight: '800', color: '#10B981' }}>{formatMoney(user.totalProfit, user.currency)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
              <span style={{ color: '#94A3B8', fontSize: '11px' }}>Total Deposits Recorded</span>
              <span style={{ fontWeight: '800', color: '#818CF8' }}>{formatMoney(user.totalDeposits, user.currency)}</span>
            </div>
          </div>

          {/* Record / Overwrite / Reset Deposits */}
          <div style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: '8px', padding: '16px' }}>
            <div style={{ fontSize: '11px', color: '#10B981', fontWeight: '800', textTransform: 'uppercase', marginBottom: '10px' }}>Record Deposit / Reset</div>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
              <input ref={depositAmtRef} placeholder="Deposit Amount" type="number" style={{ flex: 1, background: '#111827', border: '1px solid #1E293B', borderRadius: '5px', padding: '7px 10px', color: '#FFF', fontSize: '11px' }}/>
              <input ref={depositNoteRef} defaultValue="Deposit" placeholder="Method (Deposit)" style={{ width: '90px', background: '#111827', border: '1px solid #1E293B', borderRadius: '5px', padding: '7px 10px', color: '#FFF', fontSize: '11px' }}/>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <button
                onClick={async () => {
                  const raw = parseFloat(depositAmtRef.current?.value || '0');
                  if (!raw || raw <= 0) return showToast('Enter valid amount', 'error');
                  const usdVal = toUSD(raw, user.currency);
                  const newTotal = (user.totalDeposits || 0) + usdVal;
                  await api(`/users/${user._id}/add-deposit`, 'POST', { amount: usdVal, notes: depositNoteRef.current?.value || 'Deposit', method: 'Deposit' });
                  await api(`/users/${user._id}/stats`, 'PUT', { totalDeposits: newTotal });
                  await api(`/users/${user._id}/total-deposits`, 'PUT', { totalDeposits: newTotal });
                  await syncUser(user._id);
                  if (depositAmtRef.current) depositAmtRef.current.value = '';
                  showToast('Deposit recorded', 'success');
                }}
                style={{ padding: '6px 12px', background: '#10B981', color: '#FFF', border: 'none', borderRadius: '5px', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}
              >
                + Record Deposit
              </button>
              <button
                onClick={async () => {
                  const raw = parseFloat(depositAmtRef.current?.value || '0');
                  const usdVal = toUSD(raw, user.currency);
                  await api(`/users/${user._id}/stats`, 'PUT', { totalDeposits: usdVal });
                  await api(`/users/${user._id}/total-deposits`, 'PUT', { totalDeposits: usdVal });
                  await syncUser(user._id);
                  showToast('Total Deposits Overwritten', 'success');
                }}
                style={{ padding: '6px 12px', background: '#3B82F6', color: '#FFF', border: 'none', borderRadius: '5px', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}
              >
                Set (Overwrite)
              </button>
              <button
                onClick={async () => {
                  if (!window.confirm('Reset total deposits to 0?')) return;
                  await api(`/users/${user._id}/stats`, 'PUT', { totalDeposits: 0 });
                  await api(`/users/${user._id}/total-deposits`, 'PUT', { totalDeposits: 0 });
                  await syncUser(user._id);
                  showToast('Deposits reset to 0', 'info');
                }}
                style={{ padding: '6px 12px', background: '#EF4444', color: '#FFF', border: 'none', borderRadius: '5px', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}
              >
                Reset (to 0)
              </button>
            </div>
          </div>

          {/* Profit Injector */}
          <div style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: '8px', padding: '16px' }}>
            <div style={{ fontSize: '11px', color: '#8B5CF6', fontWeight: '800', textTransform: 'uppercase', marginBottom: '10px' }}>Credit Profit</div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input ref={profitAmtRef} placeholder="Profit in USD" type="number" style={{ flex: 1, background: '#111827', border: '1px solid #1E293B', borderRadius: '5px', padding: '7px 10px', color: '#FFF', fontSize: '11px' }}/>
              <button
                onClick={async () => {
                  const amt = parseFloat(profitAmtRef.current?.value || '0');
                  if (!amt || amt <= 0) return showToast('Enter valid amount', 'error');
                  await api(`/users/${user._id}/profit`, 'POST', { amount: amt });
                  await syncUser(user._id);
                  if (profitAmtRef.current) profitAmtRef.current.value = '';
                  showToast('Profit credited', 'success');
                }}
                style={{ padding: '7px 14px', background: '#8B5CF6', color: '#FFF', border: 'none', borderRadius: '5px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
              >
                Inject Profit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: WITHDRAWAL CODE & LIMITS */}
      {subTab === 'code' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
          <div style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: '8px', padding: '16px' }}>
            <div style={{ fontSize: '11px', color: '#818CF8', fontWeight: '800', textTransform: 'uppercase', marginBottom: '10px' }}>Withdrawal Verification Code</div>
            <div style={{ background: 'rgba(99,102,241,0.06)', border: '1px dashed #6366F1', borderRadius: '6px', padding: '12px', textAlign: 'center', marginBottom: '12px' }}>
              <div style={{ fontSize: '9px', color: '#94A3B8', textTransform: 'uppercase', marginBottom: '4px' }}>Active 6-Digit Code</div>
              <div style={{ fontSize: '24px', fontWeight: '900', letterSpacing: '6px', color: user.withdrawalCode ? '#818CF8' : '#475569' }}>
                {user.withdrawalCode || '------'}
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <button
                onClick={async () => {
                  const res = await api(`/users/${user._id}/withdrawal-code`, 'PUT', { withdrawalCodeRequired: true, generate: true });
                  await syncUser(user._id);
                  showToast(res.message || 'Code generated', 'success');
                }}
                style={{ padding: '7px 12px', background: '#6366F1', color: '#FFF', border: 'none', borderRadius: '5px', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}
              >
                {user.withdrawalCode ? 'Generate New Code' : 'Generate Code'}
              </button>
              {user.withdrawalCodeRequired && (
                <button
                  onClick={async () => {
                    await api(`/users/${user._id}/withdrawal-code`, 'PUT', { withdrawalCodeRequired: false });
                    await syncUser(user._id);
                    showToast('Code removed', 'info');
                  }}
                  style={{ padding: '7px 12px', background: '#334155', color: '#CBD5E1', border: 'none', borderRadius: '5px', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}
                >
                  Remove Code
                </button>
              )}
              {user.withdrawalCode && (
                <button
                  onClick={async () => {
                    const res = await api(`/users/${user._id}/send-withdrawal-code`, 'POST');
                    showToast(res.message || 'Code emailed to user', 'success');
                  }}
                  style={{ padding: '7px 12px', background: '#10B981', color: '#FFF', border: 'none', borderRadius: '5px', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}
                >
                  Send Code via Email
                </button>
              )}
            </div>
          </div>

          <div style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: '8px', padding: '16px' }}>
            <div style={{ fontSize: '11px', color: '#F59E0B', fontWeight: '800', textTransform: 'uppercase', marginBottom: '10px' }}>Withdrawal Minimum & Lock</div>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '10px' }}>
              <input ref={minWRef} defaultValue={Number(convertAmount(user.minimumWithdrawal || 100, user.currency))} placeholder="Min Withdrawal" type="number" style={{ flex: 1, background: '#111827', border: '1px solid #1E293B', borderRadius: '5px', padding: '7px 10px', color: '#FFF', fontSize: '11px' }}/>
              <button
                onClick={async () => {
                  const raw = parseFloat(minWRef.current?.value || '0');
                  const usdVal = toUSD(raw, user.currency);
                  await api(`/users/${user._id}/minimum-withdrawal`, 'PUT', { withdrawalLimit: usdVal, minimumWithdrawal: usdVal });
                  await syncUser(user._id);
                  showToast('Minimum withdrawal limit updated', 'success');
                }}
                style={{ padding: '7px 12px', background: '#F59E0B', color: '#000', border: 'none', borderRadius: '5px', fontSize: '10px', fontWeight: '800', cursor: 'pointer' }}
              >
                Set Minimum
              </button>
            </div>
            <button
              onClick={async () => {
                await api(`/users/${user._id}/withdrawal-block`, 'PUT');
                await syncUser(user._id);
                showToast('Withdrawal lock updated', 'info');
              }}
              style={{ width: '100%', padding: '8px', background: user.withdrawalBlocked ? '#10B981' : 'rgba(239,68,68,0.15)', color: user.withdrawalBlocked ? '#FFF' : '#EF4444', border: '1px solid rgba(239,68,68,0.25)', borderRadius: '5px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
            >
              {user.withdrawalBlocked ? '?? Allow Withdrawals' : '? Block User Withdrawals'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: PRO & FEE MANAGER */}
      {subTab === 'pro_fees' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
          <div style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: '8px', padding: '16px' }}>
            <div style={{ fontSize: '11px', color: '#C084FC', fontWeight: '800', textTransform: 'uppercase', marginBottom: '8px' }}>Quantyrex Pro Subscription</div>
            <div style={{ fontSize: '11px', color: '#94A3B8', marginBottom: '10px' }}>
              Expires: {user.subscription?.expiresAt ? new Date(user.subscription.expiresAt).toLocaleDateString() : 'None'}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <button
                onClick={async () => {
                  await api(`/users/${user._id}/subscription/grant`, 'POST', { days: 365 });
                  await syncUser(user._id);
                  showToast('Granted Pro for 1 Year', 'success');
                }}
                style={{ padding: '6px 12px', background: '#A855F7', color: '#FFF', border: 'none', borderRadius: '5px', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}
              >
                Grant 1 Year (365d)
              </button>
              <button
                onClick={async () => {
                  await api(`/users/${user._id}/subscription/grant`, 'POST', { days: 30 });
                  await syncUser(user._id);
                  showToast('Granted Pro for 30 Days', 'success');
                }}
                style={{ padding: '6px 12px', background: '#8B5CF6', color: '#FFF', border: 'none', borderRadius: '5px', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}
              >
                Grant 30 Days
              </button>
              <button
                onClick={async () => {
                  await api(`/users/${user._id}/subscription/revoke`, 'POST');
                  await syncUser(user._id);
                  showToast('Pro revoked', 'info');
                }}
                style={{ padding: '6px 12px', background: '#334155', color: '#CBD5E1', border: 'none', borderRadius: '5px', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}
              >
                Revoke Pro
              </button>
            </div>
          </div>

          <div style={{ background: '#0F172A', border: '1px solid #1E293B', borderRadius: '8px', padding: '16px' }}>
            <div style={{ fontSize: '11px', color: '#F43F5E', fontWeight: '800', textTransform: 'uppercase', marginBottom: '8px' }}>Assign Fee</div>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '6px' }}>
              <select ref={feeTypeRef} style={{ background: '#111827', border: '1px solid #1E293B', borderRadius: '5px', padding: '6px', color: '#FFF', fontSize: '11px' }}>
                <option value="processing">Withdrawal Processing</option>
                <option value="commission">Commission</option>
                <option value="tax">Tax / Compliance</option>
                <option value="conversion">Conversion</option>
                <option value="inactivity">Inactivity</option>
                <option value="maintenance">Maintenance</option>
                <option value="custom">Custom</option>
              </select>
              <input ref={feeAmtRef} placeholder="Amount (e.g. 4000)" type="number" style={{ flex: 1, background: '#111827', border: '1px solid #1E293B', borderRadius: '5px', padding: '6px', color: '#FFF', fontSize: '11px' }}/>
            </div>
            <input ref={feeLabelRef} placeholder="Fee Label (e.g. Tax Compliance)" style={{ width: '100%', background: '#111827', border: '1px solid #1E293B', borderRadius: '5px', padding: '6px', color: '#FFF', fontSize: '11px', marginBottom: '6px' }}/>
            <button
              onClick={async () => {
                const amt = parseFloat(feeAmtRef.current?.value || '0');
                if (!amt || amt <= 0) return showToast('Enter valid fee amount', 'error');
                await api(`/users/${user._id}/fees`, 'POST', {
                  type: feeTypeRef.current?.value || 'processing',
                  label: feeLabelRef.current?.value || 'Platform Fee',
                  amount: amt,
                  description: feeDescRef.current?.value || ''
                });
                await syncUser(user._id);
                if (feeAmtRef.current) feeAmtRef.current.value = '';
                if (feeLabelRef.current) feeLabelRef.current.value = '';
                showToast('Fee added', 'success');
              }}
              style={{ width: '100%', padding: '7px', background: '#F43F5E', color: '#FFF', border: 'none', borderRadius: '5px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
            >
              + Add Fee to User
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
