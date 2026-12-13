import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Eye,
  FileText,
  User,
  Clock,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  CreditCard,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  Hash,
  X,
  ZoomIn,
  Image as ImageIcon
} from 'lucide-react';

// Helper to extract display name
export const getDisplayName = (user) => {
  if (!user) return 'Trader';
  if (user.firstName || user.lastName) {
    return `${user.firstName || ''} ${user.lastName || ''}`.trim();
  }
  if (user.name) return user.name;
  if (user.email) return user.email.split('@')[0];
  return 'Trader';
};

// Document Image Lightbox Modal
const ImageLightbox = ({ src, title, onClose }) => {
  if (!src) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md animate-fadeIn">
      <div className="relative max-w-4xl max-h-[90vh] w-full flex flex-col items-center">
        <div className="w-full flex items-center justify-between pb-3 text-white">
          <span className="font-semibold text-lg flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-indigo-400" />
            {title || 'Document Preview'}
          </span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="overflow-auto max-h-[80vh] rounded-xl border border-slate-700 bg-slate-950 p-2 flex items-center justify-center shadow-2xl">
          <img
            src={src}
            alt={title || 'Document'}
            className="max-h-[75vh] w-auto object-contain rounded-lg"
          />
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 1. KYC VERIFICATION QUEUE
// ==========================================
export const AdminKYCView = ({ kycList = [], onApprove, onReject, loading }) => {
  const [lightboxImg, setLightboxImg] = useState(null);
  const [rejectPromptId, setRejectPromptId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const handleConfirmReject = (id) => {
    onReject(id, rejectReason || 'Document unreadable or invalid');
    setRejectPromptId(null);
    setRejectReason('');
  };

  return (
    <div className="space-y-6">
      {lightboxImg && (
        <ImageLightbox
          src={lightboxImg.src}
          title={lightboxImg.title}
          onClose={() => setLightboxImg(null)}
        />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-indigo-400" />
            KYC Verification Queue
          </h2>
          <p className="text-sm text-slate-400">
            Review identity documents, selfies, and personal data submitted by traders.
          </p>
        </div>
        <div className="text-xs px-3 py-1.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-medium w-fit">
          {kycList.length} Pending Review
        </div>
      </div>

      {kycList.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 flex flex-col items-center justify-center">
          <ShieldCheck className="w-12 h-12 text-slate-600 mb-3" />
          <h3 className="text-base font-semibold text-slate-300 mb-1">KYC Queue is Clean</h3>
          <p className="text-sm text-slate-500 max-w-sm">
            All submitted identity verifications have been reviewed and processed.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {kycList.map((item) => {
            const user = item.user || item;
            const kyc = item.kycData || user.kycData || {};
            const fullName = getDisplayName(user);
            const userId = user._id || item._id;
            const status = user.kycStatus || item.status || 'submitted';

            return (
              <div
                key={userId}
                className="bg-slate-900/80 border border-slate-800 hover:border-slate-700/80 rounded-2xl p-6 transition duration-200 shadow-xl space-y-6"
              >
                {/* Header: User Profile & Status */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white font-bold text-lg shadow-lg overflow-hidden shrink-0">
                      {user.avatar ? (
                        <img src={user.avatar} alt={fullName} className="w-full h-full object-cover" />
                      ) : (
                        fullName.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        {fullName}
                      </h3>
                      <p className="text-xs text-slate-400">{user.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`text-xs px-3 py-1 rounded-full font-semibold uppercase tracking-wider ${
                        status === 'approved'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : status === 'rejected'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}
                    >
                      {status}
                    </span>
                    {kyc.submittedAt && (
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(kyc.submittedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>

                {/* Document Information Meta */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs">
                  <div>
                    <span className="text-slate-500 block mb-0.5">Document Type</span>
                    <span className="font-semibold text-slate-200 capitalize">
                      {kyc.idType || 'National ID / Passport'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-0.5">Document ID Number</span>
                    <span className="font-semibold text-slate-200">
                      {kyc.idNumber || 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-0.5">Nationality / Region</span>
                    <span className="font-semibold text-slate-200">
                      {user.country || kyc.country || 'Global'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-0.5">Submission Date</span>
                    <span className="font-semibold text-slate-200">
                      {kyc.submittedAt ? new Date(kyc.submittedAt).toLocaleString() : 'Recent'}
                    </span>
                  </div>
                </div>

                {/* Document Photo Previews */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                    Attached Verification Documents
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* ID Front */}
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex flex-col justify-between">
                      <span className="text-xs text-slate-400 font-medium mb-2 flex items-center justify-between">
                        <span>Front of ID</span>
                        {kyc.idFront && <ZoomIn className="w-3.5 h-3.5 text-indigo-400" />}
                      </span>
                      {kyc.idFront ? (
                        <div
                          onClick={() => setLightboxImg({ src: kyc.idFront, title: `${fullName} - Front ID` })}
                          className="relative h-36 rounded-lg overflow-hidden border border-slate-800 group cursor-pointer bg-slate-900"
                        >
                          <img
                            src={kyc.idFront}
                            alt="Front ID"
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                            <span className="text-xs text-white bg-indigo-600 px-2 py-1 rounded-md font-medium">Click to Enlarge</span>
                          </div>
                        </div>
                      ) : (
                        <div className="h-36 rounded-lg bg-slate-900/50 border border-dashed border-slate-800 flex items-center justify-center text-xs text-slate-500">
                          Not Provided
                        </div>
                      )}
                    </div>

                    {/* ID Back */}
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex flex-col justify-between">
                      <span className="text-xs text-slate-400 font-medium mb-2 flex items-center justify-between">
                        <span>Back of ID</span>
                        {kyc.idBack && <ZoomIn className="w-3.5 h-3.5 text-indigo-400" />}
                      </span>
                      {kyc.idBack ? (
                        <div
                          onClick={() => setLightboxImg({ src: kyc.idBack, title: `${fullName} - Back ID` })}
                          className="relative h-36 rounded-lg overflow-hidden border border-slate-800 group cursor-pointer bg-slate-900"
                        >
                          <img
                            src={kyc.idBack}
                            alt="Back ID"
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                            <span className="text-xs text-white bg-indigo-600 px-2 py-1 rounded-md font-medium">Click to Enlarge</span>
                          </div>
                        </div>
                      ) : (
                        <div className="h-36 rounded-lg bg-slate-900/50 border border-dashed border-slate-800 flex items-center justify-center text-xs text-slate-500">
                          Not Provided / Single Sided
                        </div>
                      )}
                    </div>

                    {/* Selfie Photo */}
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex flex-col justify-between">
                      <span className="text-xs text-slate-400 font-medium mb-2 flex items-center justify-between">
                        <span>Holding ID Selfie</span>
                        {kyc.selfie && <ZoomIn className="w-3.5 h-3.5 text-indigo-400" />}
                      </span>
                      {kyc.selfie ? (
                        <div
                          onClick={() => setLightboxImg({ src: kyc.selfie, title: `${fullName} - Selfie ID` })}
                          className="relative h-36 rounded-lg overflow-hidden border border-slate-800 group cursor-pointer bg-slate-900"
                        >
                          <img
                            src={kyc.selfie}
                            alt="Holding ID Selfie"
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                            <span className="text-xs text-white bg-indigo-600 px-2 py-1 rounded-md font-medium">Click to Enlarge</span>
                          </div>
                        </div>
                      ) : (
                        <div className="h-36 rounded-lg bg-slate-900/50 border border-dashed border-slate-800 flex items-center justify-center text-xs text-slate-500">
                          Not Provided
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Reject Reason Input (Expandable) */}
                {rejectPromptId === userId && (
                  <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 space-y-3 animate-fadeIn">
                    <label className="text-xs font-semibold text-rose-300 block">
                      Reason for Rejection (sent to trader):
                    </label>
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="e.g. Document image is blurry or expired"
                      className="w-full bg-slate-900 border border-rose-500/30 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-rose-500"
                    />
                    <div className="flex items-center gap-2 justify-end">
                      <button
                        onClick={() => setRejectPromptId(null)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleConfirmReject(userId)}
                        className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition shadow-lg"
                      >
                        Confirm Rejection
                      </button>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                  <button
                    onClick={() => setRejectPromptId(userId)}
                    disabled={loading}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-500/30 hover:bg-rose-500/10 text-rose-400 font-semibold text-xs transition disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    Reject KYC
                  </button>
                  <button
                    onClick={() => onApprove(userId)}
                    disabled={loading}
                    className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition shadow-lg shadow-emerald-600/20 disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Approve KYC
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ==========================================
// 2. DEPOSIT APPROVALS QUEUE
// ==========================================
export const AdminDepositsView = ({ deposits = [], onApprove, onReject, loading }) => {
  const [lightboxImg, setLightboxImg] = useState(null);

  return (
    <div className="space-y-6">
      {lightboxImg && (
        <ImageLightbox
          src={lightboxImg.src}
          title={lightboxImg.title}
          onClose={() => setLightboxImg(null)}
        />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <ArrowDownLeft className="w-6 h-6 text-emerald-400" />
            Pending Deposits Queue
          </h2>
          <p className="text-sm text-slate-400">
            Verify wire transfers, crypto deposits, and proof-of-payment receipts.
          </p>
        </div>
        <div className="text-xs px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-medium w-fit">
          {deposits.length} Pending Deposits
        </div>
      </div>

      {deposits.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 flex flex-col items-center justify-center">
          <CreditCard className="w-12 h-12 text-slate-600 mb-3" />
          <h3 className="text-base font-semibold text-slate-300 mb-1">No Pending Deposits</h3>
          <p className="text-sm text-slate-500 max-w-sm">
            All deposit requests have been confirmed and credited to user balances.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {deposits.map((item) => {
            const user = item.user || {};
            const fullName = getDisplayName(user);
            const amountFormatted = Number(item.amount || 0).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
            });

            return (
              <div
                key={item._id}
                className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 transition duration-200 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
                    <ArrowDownLeft className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-white">{fullName}</span>
                      <span className="text-xs text-slate-400">({user.email || 'N/A'})</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span>Method: <strong className="text-slate-200 uppercase">{item.method || 'Deposit'}</strong></span>
                      <span>Ref / Hash: <strong className="text-slate-200 font-mono">{item.transactionHash || item.reference || 'N/A'}</strong></span>
                      <span>Date: <strong className="text-slate-200">{new Date(item.createdAt || Date.now()).toLocaleDateString()}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 justify-between md:justify-end">
                  <div className="text-right">
                    <div className="text-lg font-black text-emerald-400">
                      +{item.currency === 'EUR' ? '€' : item.currency === 'GBP' ? '£' : '$'}
                      {amountFormatted}
                    </div>
                    <span className="text-xs text-slate-500">{item.currency || 'USD'}</span>
                  </div>

                  {item.proofUrl && (
                    <button
                      onClick={() => setLightboxImg({ src: item.proofUrl, title: `Deposit Receipt - ${fullName}` })}
                      className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-indigo-500 text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1.5 transition"
                    >
                      <Eye className="w-3.5 h-3.5 text-indigo-400" />
                      View Receipt
                    </button>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onReject(item._id)}
                      disabled={loading}
                      className="p-2 rounded-xl border border-rose-500/30 hover:bg-rose-500/10 text-rose-400 transition"
                      title="Reject Deposit"
                    >
                      <XCircle className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => onApprove(item._id)}
                      disabled={loading}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition shadow-lg shadow-emerald-600/20 flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Approve & Credit
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ==========================================
// 3. WITHDRAWAL APPROVALS QUEUE
// ==========================================
export const AdminWithdrawalsView = ({ withdrawals = [], onApprove, onReject, loading }) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <ArrowUpRight className="w-6 h-6 text-rose-400" />
            Pending Withdrawals Queue
          </h2>
          <p className="text-sm text-slate-400">
            Review and execute client payout requests to external crypto wallets or bank accounts.
          </p>
        </div>
        <div className="text-xs px-3 py-1.5 rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/20 font-medium w-fit">
          {withdrawals.length} Pending Payouts
        </div>
      </div>

      {withdrawals.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 flex flex-col items-center justify-center">
          <ArrowUpRight className="w-12 h-12 text-slate-600 mb-3" />
          <h3 className="text-base font-semibold text-slate-300 mb-1">No Pending Withdrawals</h3>
          <p className="text-sm text-slate-500 max-w-sm">
            All payout requests have been reviewed, approved, and settled.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {withdrawals.map((item) => {
            const user = item.user || {};
            const fullName = getDisplayName(user);
            const amountFormatted = Number(item.amount || 0).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
            });

            return (
              <div
                key={item._id}
                className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 transition duration-200 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0 mt-0.5">
                    <ArrowUpRight className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-white">{fullName}</span>
                      <span className="text-xs text-slate-400">({user.email || 'N/A'})</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span>Method: <strong className="text-slate-200 uppercase">{item.method || 'Crypto'}</strong></span>
                      <span>Destination Address: <strong className="text-slate-200 font-mono break-all">{item.address || item.bankDetails?.accountNumber || item.destination || 'N/A'}</strong></span>
                      <span>Date: <strong className="text-slate-200">{new Date(item.createdAt || Date.now()).toLocaleDateString()}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 justify-between md:justify-end">
                  <div className="text-right">
                    <div className="text-lg font-black text-rose-400">
                      -{item.currency === 'EUR' ? '€' : item.currency === 'GBP' ? '£' : '$'}
                      {amountFormatted}
                    </div>
                    <span className="text-xs text-slate-500">{item.currency || 'USD'}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onReject(item._id)}
                      disabled={loading}
                      className="p-2 rounded-xl border border-rose-500/30 hover:bg-rose-500/10 text-rose-400 transition"
                      title="Reject Withdrawal"
                    >
                      <XCircle className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => onApprove(item._id)}
                      disabled={loading}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition shadow-lg shadow-indigo-600/20 flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Approve Payout
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
