import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  ArrowDownLeft, 
  ArrowUpRight, 
  TrendingUp, 
  ShieldCheck, 
  Receipt, 
  Mail, 
  Shield, 
  X, 
  ChevronRight
} from 'lucide-react';

export default function AdminSidebar({ 
  activeTab, 
  setActiveTab, 
  stats = {}, 
  mobileOpen, 
  setMobileOpen 
}) {
  const navigate = useNavigate();
  const navItems = [
    { id: 'users', label: 'User Directory', icon: Users, badge: stats.totalUsers || 0 },
    { id: 'deposits', label: 'Deposit Requests', icon: ArrowDownLeft, badge: stats.pendingDeposits || 0, badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
    { id: 'withdrawals', label: 'Withdrawal Approvals', icon: ArrowUpRight, badge: stats.pendingWithdrawals || 0, badgeColor: 'bg-rose-500/20 text-rose-400 border-rose-500/30' },
    { id: 'kyc', label: 'KYC Verification', icon: ShieldCheck, badge: stats.pendingKyc || 0, badgeColor: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
    { id: 'broadcast', label: 'Email Broadcast', icon: Mail },
  ];

  const handleNav = (id) => {
    setActiveTab(id);
    if (setMobileOpen) setMobileOpen(false);
  };

  const Content = () => (
    <div className="flex flex-col h-full bg-[#080B11] text-slate-100 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800/80 flex items-center justify-between bg-[#0B0E17]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-600/30 border border-indigo-400/20">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-sm sm:text-base tracking-tight text-white">QUANTYREX</span>
              <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-400 rounded border border-indigo-500/30">HQ</span>
            </div>
            <p className="text-[10px] font-medium text-slate-400 tracking-wider uppercase">Master Control</p>
          </div>
        </div>

        {/* Mobile Close Button */}
        {setMobileOpen && (
          <button 
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
          Platform Modules
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 group ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-600/30 border border-indigo-400/30'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 transition-transform group-hover:scale-110 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-indigo-400'}`} />
                <span className="tracking-tight">{item.label}</span>
              </div>
              
              {item.badge !== undefined && item.badge > 0 ? (
                <span className={`px-2 py-0.5 text-[11px] font-bold rounded-full border ${item.badgeColor || 'bg-slate-800 text-slate-300 border-slate-700'}`}>
                  {item.badge}
                </span>
              ) : (
                isActive && <ChevronRight className="w-3.5 h-3.5 text-white/70" />
              )}
            </button>
          );
        })}
      </div>

      <div className="px-3 pb-3">
        <button
          onClick={() => navigate('/dashboard')}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition"
        >
          <LayoutDashboard className="w-4 h-4" /> Back to User Dashboard
        </button>
      </div>

      {/* Footer System Status */}
      <div className="p-4 border-t border-slate-800/80 bg-[#06080D]">
        <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse ring-4 ring-emerald-500/20" />
            <div>
              <p className="text-xs font-semibold text-slate-200">Mainnet Engine</p>
              <p className="text-[10px] text-slate-500">Node Sync Active</p>
            </div>
          </div>
          <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-1 rounded">v2.4.0</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* DESKTOP ONLY SIDEBAR (Hidden on all screens below lg 1024px) */}
      <aside className="hidden lg:flex w-72 flex-col fixed inset-y-0 left-0 z-30 border-r border-slate-800/80 shadow-2xl">
        <Content />
      </aside>

      {/* MOBILE SLIDE-OUT DRAWER */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div 
            className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-4/5 max-w-xs flex-1 flex flex-col z-10 border-r border-slate-800 shadow-2xl animate-in slide-in-from-left duration-200">
            <Content />
          </div>
        </div>
      )}
    </>
  );
}
