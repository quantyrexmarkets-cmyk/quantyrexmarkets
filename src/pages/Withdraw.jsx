import { useState, useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useNavigate, useLocation } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import { createWithdrawal, getWithdrawals } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatAmountWithCode, formatAmount, getCurrencySymbol } from '../utils/currency';
import InlineLoader from '../components/InlineLoader';
import { useCurrency } from '../context/CurrencyContext';

const methods = [
  { id: 'crypto', label: 'Crypto (Recommended)', desc: 'Withdraw your funds to your cryptocurrency wallet.', select: 'Select Crypto', icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
  { id: 'bank', label: 'Bank Transfer', desc: 'Transfer your funds directly to your bank account.', select: 'Select Bank Transfer', icon: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z' },
  { id: 'cashapp', label: 'Cashapp', desc: 'Withdraw your funds to your Cashapp account.', select: 'Select Cashapp', icon: 'M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z' },
  { id: 'paypal', label: 'Paypal', desc: 'Withdraw your funds via Paypal Account.', select: 'Select Paypal', icon: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z' },
  { id: 'westernunion', label: 'Western Union', desc: 'Withdraw your funds via Western Union.', select: 'Select Western Union', icon: 'M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z' },
  { id: 'moneygram', label: 'Money Gram', desc: 'Withdraw your funds via Money Gram service.', select: 'Select Money Gram', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
];

export default function Withdraw() {
  const { format, toUSD, symbol: currencySymbol, code: currencyCode } = useCurrency();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();

  // Auto-refresh user data on mount to get latest minimumWithdrawal
  useEffect(() => { if(refreshUser) refreshUser(); }, []);
  const { current: t } = useTheme();
  const [showMethodSelector, setShowMethodSelector] = useState(false);
  const [selected, setSelected] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const location = useLocation();
  const [withdrawals, setWithdrawals] = useState([]);
  const [page, setPage] = useState(1);
  
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [show, setShow] = useState(10);
  const perPage = show;
  const [error, setError] = useState('');
  const [feePopup, setFeePopup] = useState(null);
  const [feeSuccess, setFeeSuccess] = useState(null);
  const feeSuccessRef = useRef(null);
  const feePopupRef = useRef(null);
  // Track dismissed fees so we don't reopen them after user closes
  const dismissedFeesRef = useRef(new Set());
  const [payingFee, setPayingFee] = useState(false);
  const [userFees, setUserFees] = useState([]);
  const prevFeesRef = useRef([]);
  const [amount, setAmount] = useState('');
  const [address, setAddress] = useState('');
  const [coin, setCoin] = useState('USDT');
  const [network, setNetwork] = useState('TRC20');
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [swiftCode, setSwiftCode] = useState('');
  const [receiverName, setReceiverName] = useState('');
  const [receiverAddress, setReceiverAddress] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [withdrawalCode, setWithdrawalCode] = useState('');

  const inputStyle = { width: '100%', background: t.inputBg, border: `1px solid ${t.border}`, color: t.text, fontSize: '10px', padding: '10px 12px', outline: 'none', boxSizing: 'border-box' };
  const labelStyle = { color: t.subText, fontSize: '9px', display: 'block', marginBottom: '6px', fontWeight: '600' };

  const FEE_LABELS = {
    commission: 'Commission Fee',
    processing: 'Withdrawal Processing Fee',
    tax: 'Tax / Compliance Fee',
    conversion: 'Asset Conversion Fee',
    inactivity: 'Inactivity Fee',
    maintenance: 'Account Maintenance Fee',
    registration: 'Registration Fee',
  };

  const FEE_DESCRIPTIONS = {
    commission: 'Your withdrawal requires a Commission Fee to be settled before your profit and funds can be released. This fee covers platform brokerage, trade execution, and asset clearing services.',
    processing: 'Your withdrawal has been initiated successfully, however a one-time Withdrawal Processing Fee is required to securely complete the transaction. This fee covers identity verification, fraud prevention, and payment gateway processing costs. Once settled, your funds will be released to your designated wallet.',
    tax: 'Your withdrawal is currently on compliance hold. International financial regulations require a mandatory Tax & Compliance Fee to be settled before cross-border funds can be released. This fee ensures full compliance with applicable tax authorities and protects your withdrawal from regulatory delays.',
    conversion: 'Your withdrawal requires asset conversion at the current market rate before funds can be released. An Asset Conversion Fee is required to cover liquidity provider costs, network transaction fees, and exchange spread. Settling this fee ensures your funds are converted accurately and credited at the best available rate.',
    inactivity: 'Your account has been temporarily frozen due to an extended period of inactivity. To restore full account access including withdrawals, deposits, and platform features, a one-time Reactivation Fee is required. This fee covers security re-verification and the restoration of your trading privileges.',
    maintenance: 'Your withdrawal cannot be released until your Account Maintenance Fee is settled. This recurring fee covers continuous security monitoring, server infrastructure, regulatory audits, and dedicated account support. Settling this fee ensures uninterrupted access to all platform services.',
    registration: 'Your account requires a one-time Registration Fee to be fully activated. This step enables withdrawals, advanced trading features, and full investment access. It also supports identity verification and ensures regulatory compliance for international transactions. Completion is required before any withdrawal requests can be processed.',
  };

  // Distinct visual theme per fee type
  const FEE_THEMES = {
    commission: {
      color: '#10b981',
      bgTint: 'rgba(16,185,129,0.1)',
      badgeText: 'COMMISSION FEE REQUIRED',
      title: 'Commission Fee Required',
      subtitle: 'Pay the broker commission fee to release your funds',
      bannerTitle: 'Withdrawal Pending Commission Fee',
      bannerBody: 'A Commission Fee must be settled before your withdrawal can be processed.',
      icon: (
        <svg width='28' height='28' fill='none' stroke='#10b981' viewBox='0 0 24 24' strokeWidth='2'>
          <circle cx='12' cy='12' r='10'/>
          <path d='M12 8v8M8 12h8'/>
        </svg>
      )
    },
    processing: {
      color: '#f59e0b',
      bgTint: 'rgba(245,158,11,0.1)',
      badgeText: 'UNABLE TO PROCESS WITHDRAWAL',
      title: 'Withdrawal Processing Fee Required',
      subtitle: 'Pay the processing fee to release your funds',
      bannerTitle: 'Withdrawal Pending Processing Fee',
      bannerBody: 'Your withdrawal request cannot be processed until the Processing Fee is settled.',
      icon: (
        <svg width='28' height='28' fill='none' stroke='#f59e0b' viewBox='0 0 24 24' strokeWidth='2'>
          <circle cx='12' cy='12' r='10'/>
          <polyline points='12 6 12 12 16 14'/>
        </svg>
      )
    },
    tax: {
      color: '#3b82f6',
      bgTint: 'rgba(59,130,246,0.1)',
      badgeText: 'COMPLIANCE HOLD',
      title: 'Tax & Compliance Fee Required',
      subtitle: 'Required by international financial regulations',
      bannerTitle: 'Withdrawal On Compliance Hold',
      bannerBody: 'A mandatory Tax & Compliance Fee must be paid to release your withdrawal.',
      icon: (
        <svg width='28' height='28' fill='none' stroke='#3b82f6' viewBox='0 0 24 24' strokeWidth='2'>
          <path d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z'/>
          <polyline points='14 2 14 8 20 8'/>
          <line x1='9' y1='15' x2='15' y2='15'/>
          <line x1='9' y1='11' x2='15' y2='11'/>
        </svg>
      )
    },
    conversion: {
      color: '#a855f7',
      bgTint: 'rgba(168,85,247,0.1)',
      badgeText: 'CONVERSION PENDING',
      title: 'Asset Conversion Fee Required',
      subtitle: 'Required to convert your holdings at market rate',
      bannerTitle: 'Withdrawal Pending Conversion',
      bannerBody: 'An Asset Conversion Fee must be settled to complete your withdrawal.',
      icon: (
        <svg width='28' height='28' fill='none' stroke='#a855f7' viewBox='0 0 24 24' strokeWidth='2'>
          <polyline points='17 1 21 5 17 9'/>
          <path d='M3 11V9a4 4 0 0 1 4-4h14'/>
          <polyline points='7 23 3 19 7 15'/>
          <path d='M21 13v2a4 4 0 0 1-4 4H3'/>
        </svg>
      )
    },
    inactivity: {
      color: '#6b7280',
      bgTint: 'rgba(107,114,128,0.1)',
      badgeText: 'ACCOUNT FROZEN',
      title: 'Account Deactivated',
      subtitle: 'Reactivation fee required to restore access',
      bannerTitle: 'Account Currently Frozen',
      bannerBody: 'A Reactivation Fee is required to restore full account access including withdrawals.',
      icon: (
        <svg width='28' height='28' fill='none' stroke='#6b7280' viewBox='0 0 24 24' strokeWidth='2'>
          <rect x='3' y='11' width='18' height='11' rx='2' ry='2'/>
          <path d='M7 11V7a5 5 0 0 1 10 0v4'/>
        </svg>
      )
    },
    maintenance: {
      color: '#10b981',
      bgTint: 'rgba(16,185,129,0.1)',
      badgeText: 'MAINTENANCE DUE',
      title: 'Account Maintenance Fee Required',
      subtitle: 'Required to keep your account in active standing',
      bannerTitle: 'Account Maintenance Required',
      bannerBody: 'An Account Maintenance Fee must be settled to continue using platform services.',
      icon: (
        <svg width='28' height='28' fill='none' stroke='#10b981' viewBox='0 0 24 24' strokeWidth='2'>
          <path d='M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z'/>
        </svg>
      )
    },
    registration: {
      color: '#ef4444',
      bgTint: 'rgba(239,68,68,0.1)',
      badgeText: 'ACCOUNT NOT ACTIVATED',
      title: 'Account Activation Required',
      subtitle: 'Complete activation to unlock withdrawals',
      bannerTitle: 'Withdrawals Temporarily Unavailable',
      bannerBody: 'Complete the Registration Fee to activate your account and enable withdrawals.',
      icon: (
        <svg width='28' height='28' fill='none' stroke='#ef4444' viewBox='0 0 24 24' strokeWidth='2.5' strokeLinecap='round'>
          <line x1='18' y1='6' x2='6' y2='18'/>
          <line x1='6' y1='6' x2='18' y2='18'/>
        </svg>
      )
    }
  };


  const fetchUserFees = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('https://quantyrexmarkets-backend.vercel.app/api/user/fees', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.fees) {
        const prevFees = prevFeesRef.current;
        const prevUnpaidIds = prevFees.filter(f => !f.paid && f.type !== 'registration').map(f => String(f._id));
        const currentUnpaid = data.fees.find(f => !f.paid && f.type !== 'registration');
        const lastPaid = [...data.fees].filter(f => f.paid).pop();

        setUserFees(data.fees);
        prevFeesRef.current = data.fees;

        // Don't interrupt if user is viewing success popup
        if (feeSuccessRef.current) return;
        // Don't reopen if popup is already showing for the same fee
        if (feePopupRef.current && currentUnpaid && String(feePopupRef.current._id) === String(currentUnpaid._id)) return;

        // Detect newly-paid fees by comparing previous unpaid IDs to now
        const newlyPaid = prevFees.find(pf =>
          !pf.paid &&
          pf.type !== 'registration' &&
          data.fees.some(nf => String(nf._id) === String(pf._id) && nf.paid)
        );

        if (currentUnpaid) {
          const feeIdStr = String(currentUnpaid._id);
          const isNewFee = !prevUnpaidIds.includes(feeIdStr);
          const wasDismissed = dismissedFeesRef.current.has(feeIdStr);

          // Case A: Admin marked a fee paid AND a new fee is now unpaid
          if (newlyPaid && isNewFee && prevFees.length > 0 && !wasDismissed) {
            setFeeSuccess({ paidFee: newlyPaid, nextFee: currentUnpaid });
          }
          // Case B: Brand new fee added (no prior payment) - but skip if dismissed
          else if (isNewFee && prevFees.length > 0 && !wasDismissed) {
            setFeePopup(currentUnpaid);
          }
        } else if (newlyPaid && prevFees.length > 0) {
          // Case C: Admin marked the LAST fee paid - always show
          setFeeSuccess({ paidFee: newlyPaid, nextFee: null, allPaid: true });
          setUserFees([]);
        }
      }
    } catch {}
  };

  const handlePayFee = async (fee) => {
    setPayingFee(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`https://quantyrexmarkets-backend.vercel.app/api/user/pay-fee/${fee._id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.nextFee) {
        setFeeSuccess({ paidFee: fee, nextFee: data.nextFee });
        setFeePopup(null);
      } else if (data.allPaid) {
        setFeeSuccess({ paidFee: fee, nextFee: null, allPaid: true });
        setFeePopup(null);
        setUserFees([]);
      } else {
        setError(data.message || 'Payment failed');
        setFeePopup(null);
      }
    } catch (e) {
      setError('Fee payment failed. Please try again.');
    }
    setPayingFee(false);
  };

  useEffect(() => { feeSuccessRef.current = feeSuccess; }, [feeSuccess]);
  useEffect(() => { feePopupRef.current = feePopup; }, [feePopup]);

  useEffect(() => {
    if (location.state?.success) {
      setShowSuccess(true);
      window.history.replaceState({}, document.title);
    }
    fetchUserFees();
    // Poll every 10 seconds so new fees auto-appear without refresh
    const interval = setInterval(fetchUserFees, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    getWithdrawals().then(data => {
      if (Array.isArray(data)) setWithdrawals(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const validate = () => {
    const maxW = user?.minimumWithdrawal || 100;
    const amountUSD = toUSD(Number(amount));
    if (!amount || isNaN(amount) || amountUSD > maxW) { 
      const localMax = maxW * rate;
      setError(`Maximum withdrawal is ${currencySymbol}${localMax.toLocaleString('en-US', {minimumFractionDigits: 2})}. Upgrade for higher limits.`); 
      return false; 
    }
    if (selected === 'crypto' && (!address || address.length < 20)) { setError('Please enter a valid wallet address.'); return false; }
    if (selected === 'bank') {
      if (!bankName) { setError('Please enter your bank name.'); return false; }
      if (!accountName) { setError('Please enter your account name.'); return false; }
      if (!accountNumber || !/^\d+$/.test(accountNumber)) { setError('Please enter a valid account number.'); return false; }
      if (!swiftCode) { setError('Please enter your SWIFT/BIC code.'); return false; }
    }
    if (selected === 'cashapp' && (!address || address.length < 3)) { setError('Please enter a valid CashApp account.'); return false; }
    if (selected === 'paypal' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) { setError('Please enter a valid PayPal email.'); return false; }
    if (['westernunion','moneygram'].includes(selected)) {
      if (!receiverName) { setError("Please enter receiver's name."); return false; }
      if (!receiverAddress) { setError("Please enter receiver's address."); return false; }
    }
    setError(''); return true;
  };

  const handleConfirm = () => {
    setShowConfirm(false);
    const body = {
      amount: toUSD(parseFloat(amount)),
      method: selected,
      ...(selected === 'crypto' && { coin, network, walletAddress: address }),
      ...((selected === 'cashapp' || selected === 'paypal') && { accountEmail: address }),
      ...((selected === 'westernunion' || selected === 'moneygram') && { receiverName, receiverAddress, receiverPhone }),
      ...(selected === 'bank' && { bankName, accountName, accountNumber, routingNumber: swiftCode }),
    };
    navigate('/dashboard/withdraw/verify-code', { state: body });
  };

  const statusColor = s => s === 'approved' ? '#22c55e' : s === 'pending' ? '#f59e0b' : '#ef4444';
  const totalPages = Math.ceil(withdrawals.length / perPage);
  const filtered = withdrawals.filter(w =>
    w.method?.toLowerCase().includes(search.toLowerCase()) ||
    w.status?.toLowerCase().includes(search.toLowerCase())
  ).slice(0, show);

  return (
    <>
    <div style={{ minHeight: '100vh', background: t.bg, display: 'flex', flexDirection: 'column', fontFamily: "'Segoe UI', sans-serif", color: t.text }}>

      {/* Method Selector Modal */}
      {showMethodSelector && !showForm && (
        <>
          <div onClick={() => setShowMethodSelector(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 100 }} />
          <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', zIndex: 151, background: t.bg, padding: '20px', width: '340px', borderRadius: '4px', border: `1px solid ${t.border}`, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <span style={{ color: t.text, fontSize: '11px', fontWeight: '700' }}>Max Withdrawal: </span><span style={{ color: '#22c55e', fontSize: '11px', fontWeight: '700' }}>{currencySymbol}{(user?.minimumWithdrawal||100).toLocaleString()}</span>
                <span style={{ color: '#ef4444', fontSize: '11px', fontWeight: '700' }}>{format(100)}</span>
              </div>
              <button type="button" onClick={() => setShowMethodSelector(false)} style={{ background: 'none', border: 'none', color: t.subText, cursor: 'pointer', fontSize: '18px' }}>×</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {methods.map(m => (
                <div key={m.id} onClick={() => { setSelected(m.id); setShowForm(true); setError(''); }} style={{ background: t.cardBg, border: `1px solid ${t.border}`, padding: '12px', cursor: 'pointer' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '5px' }}>
                    <svg width="13" height="13" fill="none" stroke="#818cf8" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={m.icon} />
                    </svg>
                    <span style={{ color: t.text, fontSize: '8px', fontWeight: '700' }}>{m.label}</span>
                  </div>
                  <p style={{ color: t.subText, fontSize: '7px', lineHeight: '1.5', marginBottom: '8px' }}>{m.desc}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <div style={{ width: '11px', height: '11px', borderRadius: '50%', border: `2px solid ${t.border}` }} />
                    <span style={{ color: t.subText, fontSize: '7px' }}>{m.select}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Withdrawal Form Modal */}
      {showForm && (
        <>
          <div onClick={() => { setShowForm(false); setShowMethodSelector(false); }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 100 }} />
          <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', zIndex: 151, background: t.bg, padding: '20px', width: '320px', borderRadius: '4px', border: `1px solid ${t.border}`, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button type="button" onClick={() => { setShowForm(false); }} style={{ background: 'none', border: 'none', color: '#818cf8', fontSize: '9px', cursor: 'pointer' }}>← Back</button>
                <span style={{ color: t.text, fontSize: '11px', fontWeight: '700' }}>{methods.find(m => m.id === selected)?.label}</span>
              </div>
              <button type="button" onClick={() => { setShowForm(false); setShowMethodSelector(false); }} style={{ background: 'none', border: 'none', color: t.subText, cursor: 'pointer', fontSize: '18px' }}>×</button>
            </div>

            {selected === 'crypto' && (
              <>
                <div style={{ marginBottom: '12px' }}>
                  <label style={labelStyle}>Select Coin</label>
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                    {['BTC','ETH','USDT','BNB','XRP','SOL'].map(c => <button type="button" key={c} onClick={() => setCoin(c)} style={{ padding: '4px 8px', background: coin === c ? '#6366f1' : t.subtleBg, border: 'none', color: 'white', fontSize: '7px', fontWeight: '700', cursor: 'pointer' }}>{c}</button>)}
                  </div>
                </div>
                <div style={{ marginBottom: '12px' }}>
                  <label style={labelStyle}>Select Network</label>
                  <div style={{ display: 'flex', gap: '5px' }}>
                    {['TRC20','ERC20','BEP20'].map(n => <button type="button" key={n} onClick={() => setNetwork(n)} style={{ padding: '4px 8px', background: network === n ? '#6366f1' : t.subtleBg, border: 'none', color: 'white', fontSize: '7px', fontWeight: '700', cursor: 'pointer' }}>{n}</button>)}
                  </div>
                </div>
                <div style={{ marginBottom: '12px' }}>
                  <label style={labelStyle}>Wallet Address ({network})</label>
                  <input value={address} onChange={e => setAddress(e.target.value)} placeholder={'Enter your ' + coin + ' wallet address'} style={inputStyle} />
                </div>
              </>
            )}
            {selected === 'bank' && (
              <>
                {[['Bank Name', bankName, setBankName, 'Enter your bank name'],['Account Name', accountName, setAccountName, 'Enter account name'],['Account Number', accountNumber, setAccountNumber, 'Digits only'],['SWIFT / BIC Code', swiftCode, setSwiftCode, 'e.g. BOFAUS3N']].map(([lbl, val, set, ph]) => (
                  <div key={lbl} style={{ marginBottom: '10px' }}>
                    <label style={labelStyle}>{lbl}</label>
                    <input value={val} onChange={e => set(e.target.value)} placeholder={ph} style={inputStyle} />
                  </div>
                ))}
              </>
            )}
            {['cashapp','paypal'].includes(selected) && (
              <div style={{ marginBottom: '12px' }}>
                <label style={labelStyle}>{selected === 'cashapp' ? 'CashApp $Cashtag or Email' : 'PayPal Email'}</label>
                <input value={address} onChange={e => setAddress(e.target.value)} placeholder={selected === 'cashapp' ? 'Enter $cashtag or email' : 'Enter PayPal email'} style={inputStyle} />
              </div>
            )}
            {['westernunion','moneygram'].includes(selected) && (
              <>
                <div style={{ marginBottom: '10px' }}>
                  <label style={labelStyle}>Receiver's Full Name</label>
                  <input value={receiverName} onChange={e => setReceiverName(e.target.value)} placeholder="Full name" style={inputStyle} />
                </div>
                <div style={{ marginBottom: '10px' }}>
                  <label style={labelStyle}>Receiver's Address</label>
                  <textarea value={receiverAddress} onChange={e => setReceiverAddress(e.target.value)} placeholder="Street, city, country" style={{...inputStyle, height: '60px', resize: 'none'}} />
                </div>
                {selected === 'moneygram' && (
                  <div style={{ marginBottom: '10px' }}>
                    <label style={labelStyle}>Receiver's Phone</label>
                    <input value={receiverPhone} onChange={e => setReceiverPhone(e.target.value)} placeholder="Phone number" style={inputStyle} />
                  </div>
                )}
              </>
            )}

            <div style={{ marginBottom: '10px' }}>
              <label style={labelStyle}>Amount (USD)</label>
              <input 
              value={amount ? Number(amount.toString().replace(/,/g, '')).toLocaleString('en-US') : ''} 
              onChange={e => {
                const raw = e.target.value.replace(/,/g, '');
                if (raw === '' || /^\d*\.?\d*$/.test(raw)) setAmount(raw);
              }} 
              placeholder='Enter amount' 
              style={inputStyle} 
            />
            </div>
            <div style={{ color: t.faintText, fontSize: '7px', marginBottom: '8px' }}>Available balance: {formatAmount(user?.balance || 0, user?.currency)}</div>
            <div style={{ background: t.cardBg, border: `1px solid ${t.border}`, padding: '10px', marginBottom: '12px' }}>
              {[['Withdrawal Fee','1%'],['Maximum',format(user?.minimumWithdrawal||100)],['Processing','1-3 Business Days']].map(([k,v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ color: t.subText, fontSize: '8px' }}>{k}</span>
                  <span style={{ color: t.text, fontSize: '8px', fontWeight: '600' }}>{v}</span>
                </div>
              ))}
            </div>
            {error && <div style={{ color: '#ef4444', fontSize: '8px', marginBottom: '8px' }}>{error}</div>}
            <button type="button" onClick={() => { if (validate()) setShowConfirm(true); }} style={{ width: '100%', padding: '10px', background: '#6366f1', border: 'none', color: 'white', fontSize: '10px', fontWeight: '700', cursor: 'pointer' }}>
              REQUEST WITHDRAWAL
            </button>
          </div>
        </>
      )}

      {/* Confirm Modal */}
      {showConfirm && (
        <>
          <div onClick={() => setShowConfirm(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 200 }} />
          <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', zIndex: 201, background: 'white', padding: '24px 22px', width: '320px', maxHeight: '85vh', overflowY: 'auto', textAlign: 'center', borderRadius: '10px', fontFamily: 'inherit' }}>
            <div style={{ width: '52px', height: '52px', borderRadius: '50%', border: '2px solid #6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <svg width='22' height='22' fill='none' stroke='#6366f1' viewBox='0 0 24 24' strokeWidth='2'><path strokeLinecap='round' strokeLinejoin='round' d='M5 10l7-7m0 0l7 7m-7-7v18'/></svg>
            </div>
            <div style={{ color: '#111', fontSize: '14px', fontWeight: '700', marginBottom: '8px' }}>Confirm Withdrawal</div>
            <div style={{ color: '#555', fontSize: '9px', marginBottom: '4px' }}>Amount: <strong>{format(amount)}</strong></div>
            <div style={{ color: '#555', fontSize: '9px', marginBottom: '20px' }}>Method: <strong>{methods.find(m => m.id === selected)?.label}</strong></div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" onClick={() => setShowConfirm(false)} style={{ flex: 1, padding: '10px', background: t.subtleBg, border: `1px solid ${t.border}`, color: t.text, fontSize: '9px', fontWeight: '600', cursor: 'pointer' }}>Cancel</button>
              <button type="button" onClick={handleConfirm} style={{ flex: 1, padding: '10px', background: '#6366f1', border: 'none', color: 'white', fontSize: '9px', fontWeight: '600', cursor: 'pointer' }}>Confirm</button>
            </div>
          </div>
        </>
      )}

      {/* Success Modal */}
      {showSuccess && (
        <>
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 200 }} />
          <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', zIndex: 201, background: 'white', padding: '24px 22px', width: '320px', maxHeight: '85vh', overflowY: 'auto', textAlign: 'center', borderRadius: '10px', fontFamily: 'inherit' }}>
            <div style={{ width: '52px', height: '52px', borderRadius: '50%', border: '2px solid #22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <svg width='22' height='22' fill='none' stroke='#22c55e' viewBox='0 0 24 24' strokeWidth='2'><path strokeLinecap='round' strokeLinejoin='round' d='M5 13l4 4L19 7'/></svg>
            </div>
            <div style={{ color: '#111', fontSize: '16px', fontWeight: '800', marginBottom: '8px' }}>Withdrawal Request Submitted!</div>
            <div style={{ color: '#555', fontSize: '11px', marginBottom: '8px', lineHeight: '1.8' }}>
              Dear Investor, your withdrawal request has been successfully submitted and is currently <strong>pending review</strong> by our team.
            </div>
            <div style={{ background: '#e6e6e6', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px', marginBottom: '16px', textAlign: 'left' }}>
              <div style={{ color: '#888', fontSize: '9px', marginBottom: '6px', fontWeight: '600' }}>WHAT HAPPENS NEXT?</div>
              <div style={{ color: '#555', fontSize: '10px', lineHeight: '1.8' }}>
                1. Our team will review your request within 24-48 hours<br/>
                2. You will be notified via email once approved<br/>
                3. Funds will be sent to your provided details
              </div>
            </div>
            <div style={{ color: '#888', fontSize: '9px', marginBottom: '16px' }}>Check your withdrawal history for status updates.</div>
            <button type="button" onClick={() => setShowSuccess(false)} style={{ padding: '10px 28px', background: '#6366f1', border: 'none', color: 'white', fontSize: '11px', fontWeight: '700', cursor: 'pointer', borderRadius: '6px' }}>Check History</button>
          </div>
        </>
      )}

      {/* Header */}
      <PageHeader title="Withdraw" />
      {/* Fee Alert Banner - TOP */}
      {userFees.filter(f => !f.paid).length > 0 && (
        <div onClick={() => { const f = userFees.find(f => !f.paid); if (f) { dismissedFeesRef.current.delete(String(f._id)); setFeePopup(f); } }}
          style={{ margin: '10px 16px 0', background: (FEE_THEMES[userFees.find(f=>!f.paid)?.type] || FEE_THEMES.processing).bgTint, border: `1px solid ${(FEE_THEMES[userFees.find(f=>!f.paid)?.type] || FEE_THEMES.processing).color}66`, borderRadius: '8px', padding: '10px 16px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <svg width='16' height='16' fill='none' stroke={(FEE_THEMES[userFees.find(f=>!f.paid)?.type] || FEE_THEMES.processing).color} strokeWidth='2' viewBox='0 0 24 24' style={{ animation: 'feePulse 1.6s ease-in-out infinite' }}><path d='M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z'/><line x1='12' y1='9' x2='12' y2='13'/><line x1='12' y1='17' x2='12.01' y2='17'/></svg>
            <style>{`@keyframes feePulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.6; transform: scale(1.15); } }`}</style>
            <div>
              <div style={{ color: (FEE_THEMES[userFees.find(f=>!f.paid)?.type] || FEE_THEMES.processing).color, fontSize: '10px', fontWeight: '700' }}>{(FEE_THEMES[userFees.find(f=>!f.paid)?.type] || FEE_THEMES.processing).bannerTitle}</div>
              <div style={{ color: (FEE_THEMES[userFees.find(f=>!f.paid)?.type] || FEE_THEMES.processing).color, fontSize: '8px', opacity: 0.9 }}>{(FEE_THEMES[userFees.find(f=>!f.paid)?.type] || FEE_THEMES.processing).bannerBody}</div>
            </div>
          </div>

        </div>
      )}

      <div style={{ padding: '16px' }}>
        {/* Top Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <button type="button" onClick={() => {
                const regFee = userFees.find(f => f.type === 'registration' && !f.paid);
                if (regFee) { setFeePopup(regFee); return; }
                navigate('/dashboard/withdraw/new');
              }} style={{ background: '#6366f1', border: 'none', color: 'white', fontSize: '9px', fontWeight: '700', padding: '8px 14px', cursor: 'pointer' }}>
            + New Withdrawal
          </button>
          <span style={{ color: t.subText, fontSize: '9px' }}>Recent Withdrawals</span>
        </div>

        {/* Table */}
        <div style={{ background: t.cardBg, border: `1px solid ${t.subtleBorder}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderBottom: `1px solid ${t.border}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ color: t.subText, fontSize: '8px' }}>Show</span>
              <select value={show} onChange={e => setShow(Number(e.target.value))} style={{ background: t.border, border: `1px solid ${t.border}`, color: t.text, fontSize: '8px', padding: '2px 5px', outline: 'none' }}>
                <option>10</option><option>25</option><option>50</option>
              </select>
              <span style={{ color: t.subText, fontSize: '8px' }}>entries</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ color: t.subText, fontSize: '8px' }}>Search:</span>
              <input value={search} onChange={e => setSearch(e.target.value)} style={{ background: t.border, border: `1px solid ${t.border}`, color: t.text, fontSize: '8px', padding: '3px 8px', outline: 'none', width: '90px' }} />
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: t.tableHeaderBg }}>
                {['Amount','Method','Status','Date Created'].map((h,i) => (
                  <th key={i} style={{ color: t.subText, fontSize: '8px', fontWeight: '700', padding: '8px 10px', borderRight: '1px solid #6366f1', borderBottom: '1px solid #6366f1', textAlign: 'left' }}>{h} ↕</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={99}><InlineLoader text="Loading data..." compact /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan='4' style={{ padding: '24px', textAlign: 'center', color: t.faintText, fontSize: '8px' }}>No data available in table</td></tr>
              ) : filtered.map((w, i) => (
                <tr key={i} style={{ borderBottom: `1px solid ${t.tableRowBorder}`, background: i % 2 === 0 ? 'transparent' : t.subtleBg }}>
                  <td style={{ padding: '8px 10px', color: t.text, fontSize: '8px', fontWeight: '700', borderRight: `1px solid ${t.subtleBorder}` }}>-{formatAmount(w.amount, user?.currency)}</td>
                  <td style={{ padding: '8px 10px', color: t.subText, fontSize: '8px', borderRight: `1px solid ${t.subtleBorder}` }}>{w.method}</td>
                  <td style={{ padding: '8px 10px', borderRight: `1px solid ${t.subtleBorder}` }}>
                    <span style={{ background: statusColor(w.status) + '20', color: statusColor(w.status), fontSize: '7px', padding: '2px 6px', display: 'inline-block', textTransform: 'capitalize' }}>{w.status}</span>
                  </td>
                  <td style={{ padding: '8px 10px', color: t.subText, fontSize: '8px' }}>{new Date(w.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 10px', borderTop: `1px solid ${t.tableRowBorder}` }}>
            <span style={{ color: t.faintText, fontSize: '8px' }}>Showing {filtered.length} of {withdrawals.length} entries</span>
            <div style={{ display: 'flex', gap: '4px' }}>
              <button type="button" onClick={() => setPage(1)} disabled={page === 1} style={{ background: t.border, border: `1px solid ${t.border}`, color: page === 1 ? t.faintText : t.paginationText, fontSize: '8px', padding: '2px 6px', cursor: page === 1 ? 'default' : 'pointer' }}>«</button>
              <button type="button" onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1} style={{ background: t.border, border: `1px solid ${t.border}`, color: page === 1 ? t.faintText : t.paginationText, fontSize: '10px', padding: '2px 8px', cursor: page === 1 ? 'default' : 'pointer' }}>‹</button>
              <span style={{ color: t.subText, fontSize: '8px' }}>Page {page} of {totalPages || 1}</span>
              <button type="button" onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page >= totalPages} style={{ background: t.border, border: `1px solid ${t.border}`, color: page >= totalPages ? t.faintText : t.paginationText, fontSize: '10px', padding: '2px 8px', cursor: page >= totalPages ? 'default' : 'pointer' }}>›</button>
              <button type="button" onClick={() => setPage(totalPages)} disabled={page >= totalPages} style={{ background: t.border, border: `1px solid ${t.border}`, color: page >= totalPages ? t.faintText : t.paginationText, fontSize: '8px', padding: '2px 6px', cursor: page >= totalPages ? 'default' : 'pointer' }}>»</button>
            </div>
          </div>
        </div>
      </div>

      <div style={{ textAlign: "center", padding: "16px", color: t.faintText, fontSize: "7px", borderTop: `1px solid ${t.tableRowBorder}`, marginTop: 'auto' }}>2020-2026 &copy; Quantyrex Markets</div>

    </div>

      {/* Fee Block Popup */}
      {feePopup && (
        <>
          <div onClick={() => { if (feePopup) dismissedFeesRef.current.add(String(feePopup._id)); setFeePopup(null); }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 300 }}/>
          <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', zIndex: 301, background: 'white', width: '320px', maxHeight: '85vh', overflowY: 'auto', borderRadius: '14px', fontFamily: 'inherit', overflow: 'hidden' }}>
            {/* Themed header strip */}
            <div style={{ background: (FEE_THEMES[feePopup.type] || FEE_THEMES.processing).bgTint, padding: '20px 22px 16px', textAlign: 'center', borderBottom: `1px solid ${(FEE_THEMES[feePopup.type] || FEE_THEMES.processing).color}20` }}>
              <div style={{ display: 'inline-block', background: (FEE_THEMES[feePopup.type] || FEE_THEMES.processing).color, color: 'white', fontSize: '9px', fontWeight: '700', letterSpacing: '1.2px', padding: '3px 10px', borderRadius: '12px', marginBottom: '10px' }}>
                {(FEE_THEMES[feePopup.type] || FEE_THEMES.processing).badgeText}
              </div>
              <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'white', border: `2px solid ${(FEE_THEMES[feePopup.type] || FEE_THEMES.processing).color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', animation: 'feePopupCirclePop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)' }}>
                {(FEE_THEMES[feePopup.type] || FEE_THEMES.processing).icon}
                <style>{`
                  @keyframes feePopupCirclePop {
                    0% { transform: scale(0); opacity: 0; }
                    60% { transform: scale(1.15); opacity: 1; }
                    100% { transform: scale(1); opacity: 1; }
                  }
                `}</style>
              </div>
              <div style={{ color: '#111', fontSize: '15px', fontWeight: '700', marginBottom: '2px' }}>
                {(FEE_THEMES[feePopup.type] || FEE_THEMES.processing).title}
              </div>
              <div style={{ color: (FEE_THEMES[feePopup.type] || FEE_THEMES.processing).color, fontSize: '10px', fontWeight: '600', letterSpacing: '0.3px' }}>
                {(FEE_THEMES[feePopup.type] || FEE_THEMES.processing).subtitle}
              </div>
            </div>

            {/* Body */}
            <div style={{ padding: '16px 22px 20px', textAlign: 'center' }}>
              <div style={{ color: '#555', fontSize: '11px', marginBottom: '14px', lineHeight: '1.55' }}>
                {FEE_DESCRIPTIONS[feePopup.type] || FEE_DESCRIPTIONS.processing}
              </div>

              <div style={{ color: '#ef4444', fontSize: '10px', fontWeight: '600', marginBottom: '16px', lineHeight: '1.55', padding: '10px 12px', background: 'rgba(239,68,68,0.08)', borderRadius: '8px', border: '1px solid rgba(239,68,68,0.2)' }}>
                {feePopup.type === 'commission' && 'Dear Investor, your withdrawal cannot be processed until the Commission Fee is settled. Please contact support to complete this payment and release your funds.'}
                {feePopup.type === 'processing' && 'Dear Investor, your withdrawal cannot be processed until the Processing Fee is settled. Please contact support to complete this payment and release your funds.'}
                {feePopup.type === 'tax' && 'Dear Investor, your withdrawal is on compliance hold and cannot be released until the Tax & Compliance Fee is paid. Please contact support to resolve this and unlock your transaction.'}
                {feePopup.type === 'conversion' && 'Dear Investor, your funds cannot be converted and released until the Asset Conversion Fee is settled. Please contact support to complete this payment.'}
                {feePopup.type === 'inactivity' && 'Dear Investor, your account is currently frozen due to inactivity. You cannot perform any transactions until the Reactivation Fee is settled. Please contact support to restore access.'}
                {feePopup.type === 'maintenance' && 'Dear Investor, you cannot withdraw funds until the Account Maintenance Fee is settled. Please contact support to complete this payment and continue using the platform.'}
                {feePopup.type === 'registration' && 'Dear Investor, your withdrawal cannot be processed until your account is fully activated by paying the Registration Fee. Please contact support to complete activation and unlock withdrawals.'}
                {!['commission','processing','tax','conversion','inactivity','maintenance','registration'].includes(feePopup.type) && 'Dear Investor, you cannot perform this action until the required payment is settled. Please contact support to proceed.'}
              </div>
              <button type="button" onClick={() => { if (feePopup) dismissedFeesRef.current.add(String(feePopup._id)); setFeePopup(null); window.dispatchEvent(new Event('openLiveChat')); }}
                style={{ width: '100%', padding: '11px', background: (FEE_THEMES[feePopup.type] || FEE_THEMES.processing).color, border: 'none', color: 'white', fontSize: '12px', fontWeight: '600', cursor: 'pointer', marginBottom: '8px', borderRadius: '10px' }}>
                Contact Support
              </button>
              <button type="button" onClick={() => { if (feePopup) dismissedFeesRef.current.add(String(feePopup._id)); setFeePopup(null); }}
                style={{ width: '100%', padding: '10px', background: 'transparent', border: '1px solid #e2e8f0', color: '#888', fontSize: '11px', cursor: 'pointer', borderRadius: '10px' }}>
                Close
              </button>
            </div>
          </div>
        </>
      )}

      {/* Fee Success + Next Fee Popup */}
      {feeSuccess && (
        <>
          <div onClick={() => setFeeSuccess(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 300 }}/>
          <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', zIndex: 301, background: 'white', padding: '24px 22px', width: '320px', maxHeight: '85vh', overflowY: 'auto', textAlign: 'center', borderRadius: '10px', fontFamily: 'inherit' }}>
            {feeSuccess.allPaid ? (
              <>
                <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(34,197,94,0.1)', border: '2px solid #22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <svg width='24' height='24' fill='none' stroke='#22c55e' strokeWidth='2.5' viewBox='0 0 24 24'><polyline points='20 6 9 17 4 12'/></svg>
                </div>
                <div style={{ color: '#111', fontSize: '15px', fontWeight: '700', marginBottom: '4px' }}>Payment Successful</div>
                <div style={{ color: '#22c55e', fontSize: '11px', fontWeight: '600', marginBottom: '14px' }}>{FEE_LABELS[feeSuccess.paidFee.type] || feeSuccess.paidFee.label} · ${parseFloat(feeSuccess.paidFee.amount || 0).toFixed(2)} confirmed</div>
                <div style={{ color: '#555', fontSize: '11px', marginBottom: '12px', lineHeight: '1.65', textAlign: 'left' }}>
                  Dear Investor,
                </div>
                <div style={{ color: '#555', fontSize: '11px', marginBottom: '14px', lineHeight: '1.65', textAlign: 'left' }}>
                  We are pleased to inform you that your <b style={{ color: '#111' }}>{FEE_LABELS[feeSuccess.paidFee.type] || feeSuccess.paidFee.label}</b> has been successfully processed and confirmed. All outstanding requirements are now settled.
                </div>
                <div style={{ color: '#555', fontSize: '11px', marginBottom: '20px', lineHeight: '1.65', textAlign: 'left' }}>
                  Our team is actively processing your withdrawal request and your funds will be released to your designated account as soon as possible. You will receive a notification once the transaction is complete.
                </div>
                <button type="button" onClick={() => setFeeSuccess(null)}
                  style={{ width: '100%', padding: '11px', background: '#22c55e', border: 'none', color: 'white', fontSize: '12px', fontWeight: '600', cursor: 'pointer', borderRadius: '10px' }}>
                  Done
                </button>
              </>
            ) : (
              <>
                <div style={{ width: '52px', height: '52px', borderRadius: '50%', border: '2px solid #22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                  <svg width='22' height='22' fill='none' stroke='#22c55e' strokeWidth='2.5' viewBox='0 0 24 24'><polyline points='20 6 9 17 4 12'/></svg>
                </div>
                <div style={{ color: '#111', fontSize: '15px', fontWeight: '700', marginBottom: '4px' }}>Payment Successful</div>
                <div style={{ color: '#22c55e', fontSize: '11px', fontWeight: '600', marginBottom: '16px' }}>{FEE_LABELS[feeSuccess.paidFee.type] || feeSuccess.paidFee.label} · ${parseFloat(feeSuccess.paidFee.amount || 0).toFixed(2)} confirmed</div>
                <div style={{ color: '#555', fontSize: '11px', marginBottom: '12px', lineHeight: '1.65', textAlign: 'left' }}>
                  Dear Investor,
                </div>
                <div style={{ color: '#555', fontSize: '11px', marginBottom: '14px', lineHeight: '1.65', textAlign: 'left' }}>
                  We are pleased to inform you that your <b style={{ color: '#111' }}>{FEE_LABELS[feeSuccess.paidFee.type] || feeSuccess.paidFee.label}</b> has been successfully processed and confirmed. We are actively working on releasing your withdrawal.
                </div>
                <div style={{ color: '#ef4444', fontSize: '11px', fontWeight: '600', marginBottom: '18px', padding: '10px 12px', background: 'rgba(239,68,68,0.08)', borderRadius: '8px', border: '1px solid rgba(239,68,68,0.2)', lineHeight: '1.55', textAlign: 'left' }}>
                  However, an additional <b>{FEE_LABELS[feeSuccess.nextFee.type] || feeSuccess.nextFee.label}</b> is required before your funds can be released. Please complete this final payment to proceed.
                </div>
                <button type="button" onClick={() => { setFeePopup(feeSuccess.nextFee); setFeeSuccess(null); }}
                  style={{ width: '100%', padding: '11px', background: '#ef4444', border: 'none', color: 'white', fontSize: '12px', fontWeight: '600', cursor: 'pointer', marginBottom: '8px', borderRadius: '10px' }}>
                  Settle Next Fee
                </button>
                <button type="button" onClick={() => setFeeSuccess(null)}
                  style={{ width: '100%', padding: '10px', background: 'transparent', border: '1px solid #e2e8f0', color: '#888', fontSize: '11px', cursor: 'pointer', borderRadius: '10px' }}>
                  Close
                </button>
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}