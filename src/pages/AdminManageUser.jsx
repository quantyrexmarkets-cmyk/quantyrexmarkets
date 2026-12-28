import { useState, useEffect, useRef } from 'react';
import InlineLoader from '../components/InlineLoader';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import {
  ArrowLeft, Mail, Lock, Unlock, Ban, CheckCircle, ArrowUpCircle,
  RotateCcw, Trash2, DollarSign, Send, X, Shield, TrendingUp, Crown,
  Clock, Check, AlertCircle, UserCheck, UserX, Calendar, Smartphone, Sparkles
} from 'lucide-react';
import { formatAmountWithUSD, convertAmount, getCurrencySymbol, getCurrencyCode, toUSD } from '../utils/currency';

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
    try { return text ? JSON.parse(text) : {}; } catch(e) { return {}; }
  });

const extractUser = (res) => {
  if (!res) return null;
  return res.user || (res._id ? res : null);
};

const Section = ({ title, icon, children, t }) => (
  <div style={{
    background: t.cardBg,
    border: `1px solid ${t.border}`,
    borderRadius: '14px',
    padding: '20px',
    marginBottom: '16px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
  }}>
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      color: t.subText,
      fontSize: '11px',
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
      marginBottom: '16px',
      borderBottom: `1px solid ${t.border}`,
      paddingBottom: '8px'
    }}>
      {icon}
      {title}
    </div>
    {children}
  </div>
);

export default function AdminManageUser() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { current: t } = useTheme();

  const [user, setUser] = useState(location.state?.user || null);
  const [loading, setLoading] = useState(!location.state?.user);
  const [msg, setMsg] = useState('');
  const [clicked, setClicked] = useState('');
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [emailSending, setEmailSending] = useState(false);

  const balanceRef = useRef(null);
  const profitRef = useRef(null);
  const depositAmountRef = useRef(null);
  const depositNoteRef = useRef(null);
  const msgTextRef = useRef(null);
  const minWRef = useRef(null);

  const showMsg = (m) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 3500);
  };

  const formatNumberInput = (e) => {
    const input = e.target;
    const raw = input.value.replace(/,/g, '');
    if (raw === '' || /^\d*\.?\d*$/.test(raw)) {
      const cursorPos = input.selectionStart;
      const oldLen = input.value.length;
      input.value = raw ? Number(raw).toLocaleString('en-US') : '';
      const newLen = input.value.length;
      input.setSelectionRange(cursorPos + (newLen - oldLen), cursorPos + (newLen - oldLen));
    } else {
      input.value = input.value.slice(0, -1);
    }
  };

  const syncUser = async () => {
    try {
      const res = await api('/users/' + id);
      const u = extractUser(res);
      if (u) {
        setUser(u);
        if (balanceRef.current && document.activeElement !== balanceRef.current) {
          balanceRef.current.value = Number(convertAmount(u.balance || 0, u.currency)).toLocaleString();
        }
        if (profitRef.current && document.activeElement !== profitRef.current) {
          profitRef.current.value = Number(convertAmount(u.totalProfit || 0, u.currency)).toLocaleString();
        }
        if (minWRef.current && document.activeElement !== minWRef.current) {
          minWRef.current.value = Number(convertAmount(u.minimumWithdrawal || 100, u.currency)).toLocaleString();
        }
        if (msgTextRef.current && document.activeElement !== msgTextRef.current) {
          msgTextRef.current.value = u.adminMessage || '';
        }
      }
    } catch (e) {}
  };

  useEffect(() => {
    syncUser().finally(() => setLoading(false));
  }, [id]);

  if (loading && !user) return <InlineLoader text="Loading trader portfolio..." />;
  if (!user) return (
    <div style={{ minHeight: '100vh', background: t.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: t.text }}>
      Trader account not found.
    </div>
  );

  const inp = {
    width: '100%',
    background: t.inputBg || 'rgba(15, 23, 42, 0.6)',
    border: `1px solid ${t.border}`,
    color: t.text,
    fontSize: '12px',
    padding: '10px 12px',
    outline: 'none',
    borderRadius: '8px',
    boxSizing: 'border-box',
    marginBottom: '8px'
  };

  const btn = (onClick, label, icon, key, color) => {
    const isClicked = clicked === (key || label);
    return (
      <button
        type="button"
        onClick={async () => {
          setClicked(key || label);
          try { await onClick(); } catch(e) {}
          setTimeout(() => setClicked(''), 800);
        }}
        style={{
          padding: '9px 16px',
          background: isClicked ? 'rgba(99,102,241,0.2)' : (color ? `${color}15` : 'transparent'),
          border: isClicked ? '1.5px solid #6366f1' : `1.5px solid ${color || t.border}`,
          color: isClicked ? '#6366f1' : (color || t.text),
          fontSize: '11px',
          fontWeight: '700',
          cursor: 'pointer',
          borderRadius: '8px',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          marginBottom: '8px',
          marginRight: '8px',
          transition: 'all 0.15s ease'
        }}
      >
        {isClicked ? <span>Updating...</span> : <>{icon} {label}</>}
      </button>
    );
  };

  const isActivated = user.isActivated !== false && user.status !== 'pending' && user.status !== 'suspended';

  return (
    <div style={{ minHeight: '100vh', width: '100%', background: t.bg, fontFamily: "'Plus Jakarta Sans', 'Segoe UI', sans-serif", color: t.text, overflowX: 'hidden' }}>
      {/* Sticky Full-Width Header */}
      <header style={{
        background: t.cardBg,
        borderBottom: `1px solid ${t.border}`,
        padding: '14px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        backdropFilter: 'blur(12px)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            style={{
              background: 'rgba(255,255,255,0.05)',
              border: `1px solid ${t.border}`,
              color: t.text,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              fontWeight: '700',
              padding: '6px 12px',
              borderRadius: '8px'
            }}
          >
            <ArrowLeft size={16}/> Back
          </button>
          <div>
            <div style={{ fontSize: '15px', fontWeight: '800', color: t.text }}>
              {user.firstName || 'Trader'} {user.lastName || ''}
            </div>
            <div style={{ color: t.subText, fontSize: '11px', fontFamily: 'monospace' }}>
              {user.email} • ID: {user._id?.slice(-8)}
            </div>
          </div>
        </div>

        {msg && (
          <div style={{
            position: 'fixed',
            top: '20px',
            right: '24px',
            zIndex: 9999,
            background: '#22c55e',
            color: '#fff',
            padding: '12px 20px',
            borderRadius: '10px',
            fontSize: '12px',
            fontWeight: '700',
            boxShadow: '0 10px 25px -5px rgba(34, 197, 94, 0.4)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <CheckCircle size={16} /> {msg}
          </div>
        )}
      </header>

      {/* Main Full-Screen Responsive Container */}
      <main style={{ maxWidth: '1400px', margin: '0 auto', padding: '24px' }}>
        
        {/* Status Highlights Bar */}
        <div style={{
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap',
          marginBottom: '24px',
          background: t.cardBg,
          padding: '12px 16px',
          borderRadius: '12px',
          border: `1px solid ${t.border}`
        }}>
          <span style={{ padding: '6px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: '800', color: isActivated ? '#22c55e' : '#f59e0b', background: isActivated ? 'rgba(34,197,94,0.1)' : 'rgba(245,158,11,0.1)', border: `1px solid ${isActivated ? '#22c55e' : '#f59e0b'}` }}>
            {isActivated ? '● Account: Active' : '● Account: Pending Activation'}
          </span>
          <span style={{ padding: '6px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: '800', color: user.isBlocked ? '#ef4444' : '#22c55e', background: user.isBlocked ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)', border: `1px solid ${user.isBlocked ? '#ef4444' : '#22c55e'}` }}>
            {user.isBlocked ? '● Access: Blocked' : '● Access: Unblocked'}
          </span>
          <span style={{ padding: '6px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: '800', color: '#6366f1', background: 'rgba(99,102,241,0.1)', border: '1px solid #6366f1' }}>
            Balance: {formatAmountWithUSD(user.balance || 0, user.currency)}
          </span>
          <span style={{ padding: '6px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: '800', color: '#0ea5e9', background: 'rgba(14,165,233,0.1)', border: '1px solid #0ea5e9' }}>
            Withdrawal Limit: {formatAmountWithUSD(user.minimumWithdrawal || 100, user.currency)}
          </span>
        </div>

        {/* 2-Column Responsive Dashboard Layout */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
          
          {/* Column 1: Activation, Registration & Financials */}
          <div>
            <Section title="Registration & Account Activation" icon={<UserCheck size={14} color="#6366f1"/>} t={t}>
              <div style={{ background: 'rgba(0,0,0,0.2)', padding: '12px', borderRadius: '8px', marginBottom: '14px', border: `1px solid ${t.border}` }}>
                <div style={{ fontSize: '11px', color: t.subText, marginBottom: '4px' }}>
                  Registered On: <strong>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}</strong>
                </div>
                <div style={{ fontSize: '11px', color: t.subText, marginBottom: '4px' }}>
                  KYC Verification: <strong style={{ color: user.kycStatus === 'verified' || user.isKycVerified ? '#22c55e' : '#f59e0b' }}>
                    {user.kycStatus === 'verified' || user.isKycVerified ? 'Verified' : 'Pending/Unverified'}
                  </strong>
                </div>
                <div style={{ fontSize: '11px', color: t.subText }}>
                  Account Status: <strong style={{ color: isActivated ? '#22c55e' : '#f59e0b' }}>
                    {isActivated ? 'Activated & Live' : 'Requires Approval'}
                  </strong>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {btn(async () => {
                  await api(`/users/${id}/status`, 'PUT', { isActivated: true, status: 'active', isActive: true });
                  await syncUser();
                  showMsg('Account activated and approved!');
                }, isActivated ? 'Re-Approve Account' : 'Activate & Approve Account', <UserCheck size={14}/>, 'act_user', '#22c55e')}

                {btn(async () => {
                  await api(`/users/${id}/status`, 'PUT', { isActivated: false, status: 'pending', isActive: false });
                  await syncUser();
                  showMsg('Account set to Pending Activation');
                }, 'Set as Pending Review', <Clock size={14}/>, 'pend_user', '#f59e0b')}

                {btn(async () => {
                  const newKyc = !(user.kycStatus === 'verified' || user.isKycVerified);
                  await api(`/users/${id}/kyc`, 'PUT', { kycStatus: newKyc ? 'verified' : 'unverified', isKycVerified: newKyc });
                  await syncUser();
                  showMsg(`KYC status set to ${newKyc ? 'Verified' : 'Unverified'}`);
                }, (user.kycStatus === 'verified' || user.isKycVerified) ? 'Revoke KYC' : 'Approve KYC', <Shield size={14}/>, 'kyc_toggle', '#6366f1')}
              </div>
            </Section>

            <Section title="Balance & Trading Profits" icon={<DollarSign size={14} color="#22c55e"/>} t={t}>
              <div style={{ fontSize: '10px', color: t.subText, marginBottom: '4px' }}>Main Balance ({getCurrencyCode(user.currency)})</div>
              <input ref={balanceRef} defaultValue={Number(convertAmount(user.balance||0, user.currency)).toLocaleString()} type="text" inputMode="numeric" onInput={formatNumberInput} style={inp}/>
              {btn(async () => {
                const rawVal = parseFloat(String(balanceRef.current?.value||'0').replace(/,/g, ''));
                const usdVal = toUSD(rawVal, user.currency);
                await api('/users/'+id+'/balance', 'PUT', { balance: usdVal });
                await syncUser();
                showMsg('Main balance updated');
              }, 'Set Balance', <DollarSign size={12}/>)}

              <div style={{ marginTop: '12px', fontSize: '10px', color: t.subText, marginBottom: '4px' }}>Total Profit ({getCurrencyCode(user.currency)})</div>
              <input ref={profitRef} defaultValue={Number(convertAmount(user.totalProfit||0, user.currency)).toLocaleString()} type="text" inputMode="numeric" onInput={formatNumberInput} style={inp}/>
              {btn(async () => {
                const rawVal = parseFloat(String(profitRef.current?.value||'0').replace(/,/g, ''));
                const usdVal = toUSD(rawVal, user.currency);
                await api('/users/'+id+'/total-profit', 'PUT', { totalProfit: usdVal });
                await api('/users/'+id+'/stats', 'PUT', { totalProfit: usdVal });
                await syncUser();
                showMsg('Profit updated');
              }, 'Set Profit', <TrendingUp size={12}/>)}
            </Section>

            <Section title="Deposit Records" icon={<TrendingUp size={14} color="#0ea5e9"/>} t={t}>
              <div style={{ color: '#22c55e', fontSize: '12px', marginBottom: '8px', padding: '10px', background: 'rgba(34,197,94,0.1)', borderRadius: '8px', fontWeight: '800' }}>
                Total Deposits: {getCurrencyCode(user.currency)} {Number(convertAmount(user.totalDeposits||0, user.currency)).toLocaleString()}
              </div>
              <input ref={depositAmountRef} placeholder={`Amount in ${getCurrencyCode(user.currency)}`} type="text" inputMode="numeric" onInput={formatNumberInput} style={inp}/>
              <input ref={depositNoteRef} placeholder="Note or description (e.g. Wire Transfer, USDT)" type="text" style={inp}/>
              <div style={{ marginTop: '8px' }}>
                {btn(async () => {
                  const localVal = parseFloat(String(depositAmountRef.current?.value||'0').replace(/,/g, ''));
                  if (!localVal || localVal <= 0) return showMsg('Enter valid amount');
                  const usdAmount = toUSD(localVal, user.currency);
                  const newTotal = (user.totalDeposits || 0) + usdAmount;
                  await api('/users/'+id+'/add-deposit', 'POST', { amount: usdAmount, notes: depositNoteRef.current?.value || 'Deposit', method: 'Deposit' });
                  await api('/users/'+id+'/stats', 'PUT', { totalDeposits: newTotal });
                  await api('/users/'+id+'/total-deposits', 'PUT', { totalDeposits: newTotal });
                  await syncUser();
                  if (depositAmountRef.current) depositAmountRef.current.value = '';
                  showMsg('Deposit recorded');
                }, 'Record Deposit', <DollarSign size={12}/>)}

                {btn(async () => {
                  const localVal = parseFloat(String(depositAmountRef.current?.value||'0').replace(/,/g, ''));
                  const usdAmount = toUSD(localVal, user.currency);
                  await api('/users/'+id+'/stats', 'PUT', { totalDeposits: usdAmount });
                  await api('/users/'+id+'/total-deposits', 'PUT', { totalDeposits: usdAmount });
                  await syncUser();
                  showMsg('Total Deposits overwritten');
                }, 'Set Deposits (Overwrite)', <Shield size={12}/>)}

                {btn(async () => {
                  if (!window.confirm("Reset total deposits to 0?")) return;
                  await api('/users/'+id+'/stats', 'PUT', { totalDeposits: 0 });
                  await api('/users/'+id+'/total-deposits', 'PUT', { totalDeposits: 0 });
                  await syncUser();
                  showMsg("Deposits reset to 0");
                }, "Reset to 0", <RotateCcw size={12}/>, 'reset_dep', '#ef4444')}
              </div>
            </Section>
          </div>
          {/* Column 2: Withdrawal Controls, Security & Messaging */}
          <div>
            <Section title="Withdrawal Limits & Security Code" icon={<Shield size={14} color="#a855f7"/>} t={t}>
              <div style={{ color: '#0ea5e9', fontSize: '12px', marginBottom: '8px', padding: '10px', background: 'rgba(14,165,233,0.1)', borderRadius: '8px', fontWeight: '800' }}>
                Current Limit: {formatAmountWithUSD(user.minimumWithdrawal || 100, user.currency)}
              </div>
              <div style={{ fontSize: '10px', color: t.subText, marginBottom: '4px' }}>Set Limit ({getCurrencyCode(user.currency)})</div>
              <input ref={minWRef} defaultValue={Number(convertAmount(user.minimumWithdrawal || 100, user.currency)).toLocaleString()} type="text" inputMode="numeric" onInput={formatNumberInput} style={inp}/>
              {btn(async () => {
                const rawVal = parseFloat(String(minWRef.current?.value || '0').replace(/,/g, ''));
                if (!rawVal || rawVal <= 0) return showMsg('Enter valid limit');
                const usdVal = toUSD(rawVal, user.currency);
                await api('/users/' + id + '/minimum-withdrawal', 'PUT', { withdrawalLimit: usdVal, minimumWithdrawal: usdVal });
                await syncUser();
                showMsg('Withdrawal limit updated');
              }, 'Update Limit', <ArrowUpCircle size={12}/>)}

              <div style={{ padding: '12px', background: user.withdrawalCodeRequired ? 'rgba(99,102,241,0.08)' : 'rgba(255,255,255,0.02)', border: `1px solid ${user.withdrawalCodeRequired ? '#6366f1' : t.border}`, borderRadius: '8px', marginTop: '12px', marginBottom: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontSize: '11px', fontWeight: '800', color: user.withdrawalCodeRequired ? '#818cf8' : t.subText }}>
                    {user.withdrawalCodeRequired ? 'CODE REQUIRED ON WITHDRAWAL' : 'NO CODE REQUIRED'}
                  </span>
                </div>
                {user.withdrawalCode ? (
                  <div style={{ background: 'rgba(0,0,0,0.3)', border: '1px dashed #6366f1', borderRadius: '6px', padding: '10px', textAlign: 'center', margin: '8px 0' }}>
                    <div style={{ fontSize: '9px', color: t.subText, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '2px' }}>Current Withdrawal Code</div>
                    <div style={{ color: '#818cf8', fontSize: '22px', fontWeight: '900', letterSpacing: '6px' }}>{user.withdrawalCode}</div>
                  </div>
                ) : (
                  <div style={{ fontSize: '11px', color: t.subText, margin: '6px 0' }}>
                    No withdrawal code generated. Click below to generate one.
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {btn(async () => {
                  const res = await api('/users/' + id + '/withdrawal-code', 'PUT', { withdrawalCodeRequired: true, generate: true });
                  await syncUser();
                  showMsg(res.message || 'Withdrawal code generated');
                }, user.withdrawalCode ? 'Generate New Code' : 'Generate Code', <Shield size={12}/>)}

                {user.withdrawalCodeRequired && btn(async () => {
                  await api('/users/' + id + '/withdrawal-code', 'PUT', { withdrawalCodeRequired: false });
                  await syncUser();
                  showMsg('Withdrawal code disabled');
                }, 'Disable Code Requirement', <X size={12}/>, 'dis_code', '#ef4444')}
              </div>
            </Section>

            <Section title="Account Access & Controls" icon={<Lock size={14} color="#ef4444"/>} t={t}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
                {btn(async()=>{await api('/users/'+id+'/block','PUT');await syncUser();showMsg('Access updated');}, user.isBlocked?'Unblock User':'Block User', user.isBlocked?<Unlock size={12}/>:<Lock size={12}/>, 'block', user.isBlocked ? '#22c55e' : '#ef4444')}
                {btn(async()=>{await api('/users/'+id+'/withdrawal-block','PUT');await syncUser();showMsg('Withdrawal status updated');}, user.withdrawalBlocked?'Allow Withdrawals':'Block Withdrawals', user.withdrawalBlocked?<CheckCircle size={12}/>:<Ban size={12}/>, 'wblock', user.withdrawalBlocked ? '#22c55e' : '#ef4444')}
              </div>
              <button
                type="button"
                onClick={()=>setShowEmailModal(true)}
                style={{ width: '100%', padding: '10px', background: 'transparent', border: `1.5px solid ${t.border}`, color: t.text, fontSize: '11px', fontWeight: '700', cursor: 'pointer', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
              >
                <Mail size={14}/> Send Direct Email Notification
              </button>
            </Section>

            <Section title="Direct User Dashboard Alert Banner" icon={<Send size={14} color="#6366f1"/>} t={t}>
              <textarea ref={msgTextRef} defaultValue={user.adminMessage||''} rows={3} style={{ ...inp, resize: 'vertical' }} placeholder="Message to display directly on trader dashboard..."/>
              <div style={{ display: 'flex', gap: '8px' }}>
                {btn(async()=>{const v=msgTextRef.current?.value||'';await api('/users/'+id+'/message','POST',{message:v});await syncUser();showMsg('Message posted to dashboard');}, 'Post Banner Alert', <Send size={12}/>, 'send_msg', '#6366f1')}
                {btn(async()=>{await api('/users/'+id+'/message','DELETE');await syncUser();if(msgTextRef.current)msgTextRef.current.value='';showMsg('Banner cleared');}, 'Clear Alert', <X size={12}/>, 'clear_msg')}
              </div>
            </Section>
          </div>
        </div>
      </main>

      {/* Direct Email Modal */}
      {showEmailModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', backdropFilter: 'blur(4px)' }}>
          <div style={{ background: t.cardBg, border: `1px solid ${t.border}`, borderRadius: '16px', padding: '24px', maxWidth: '500px', width: '100%', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ fontWeight: '800', fontSize: '14px', color: t.text }}>Email: {user.email}</div>
              <button type="button" onClick={() => setShowEmailModal(false)} style={{ background: 'none', border: 'none', color: t.subText, cursor: 'pointer' }}><X size={18}/></button>
            </div>
            <input
              placeholder="Subject..."
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              style={inp}
            />
            <textarea
              placeholder="Message body..."
              rows={5}
              value={emailMessage}
              onChange={(e) => setEmailMessage(e.target.value)}
              style={{ ...inp, resize: 'vertical' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
              <button
                type="button"
                onClick={() => setShowEmailModal(false)}
                style={{ padding: '8px 16px', background: 'transparent', border: `1px solid ${t.border}`, color: t.text, borderRadius: '8px', fontSize: '11px', cursor: 'pointer', fontWeight: '700' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={emailSending}
                onClick={async () => {
                  if (!emailSubject || !emailMessage) return showMsg('Fill out subject & message');
                  setEmailSending(true);
                  try {
                    await api(`/users/${id}/send-email`, 'POST', { subject: emailSubject, message: emailMessage });
                    showMsg('Email dispatched successfully');
                    setShowEmailModal(false);
                    setEmailSubject('');
                    setEmailMessage('');
                  } catch (e) {
                    showMsg('Failed to send email');
                  } finally {
                    setEmailSending(false);
                  }
                }}
                style={{ padding: '8px 18px', background: '#6366f1', border: 'none', color: '#fff', borderRadius: '8px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
              >
                {emailSending ? 'Sending...' : 'Send Email'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
