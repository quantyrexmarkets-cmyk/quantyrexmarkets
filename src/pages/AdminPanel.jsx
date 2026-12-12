import React, { useState, useEffect, useCallback } from 'react';
import { 
  Menu, 
  RefreshCw, 
  Shield, 
  AlertCircle, 
  CheckCircle2
} from 'lucide-react';
import api from '../services/api';
import AdminSidebar from '../components/admin/AdminSidebar';
import AdminOverview from '../components/admin/AdminOverview';
import AdminUserTable from '../components/admin/AdminUserTable';
import AdminUserModal from '../components/admin/AdminUserModal';
import AdminActionViews from '../components/admin/AdminActionViews';

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState(null);

  // Platform Data State
  const [users, setUsers] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [kycList, setKycList] = useState([]);
  const [trades, setTrades] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);

  const fetchAdminData = useCallback(async () => {
    setLoading(true);
    setSyncError(null);
    try {
      const [usersRes, depRes, withRes, kycRes, tradeRes] = await Promise.allSettled([
        api.get('/admin/users'),
        api.get('/admin/deposits'),
        api.get('/admin/withdrawals'),
        api.get('/admin/kyc'),
        api.get('/admin/trades')
      ]);

      if (usersRes.status === 'fulfilled') {
        setUsers(usersRes.value.data?.users || usersRes.value.data || []);
      }

      if (depRes.status === 'fulfilled') {
        setDeposits(depRes.value.data?.deposits || depRes.value.data || []);
      }

      if (withRes.status === 'fulfilled') {
        setWithdrawals(withRes.value.data?.withdrawals || withRes.value.data || []);
      }

      if (kycRes.status === 'fulfilled') {
        setKycList(kycRes.value.data?.kyc || kycRes.value.data?.submissions || kycRes.value.data || []);
      }

      if (tradeRes.status === 'fulfilled') {
        setTrades(tradeRes.value.data?.trades || tradeRes.value.data || []);
      }

      if (usersRes.status === 'rejected' && depRes.status === 'rejected') {
        throw new Error('Unable to connect to live backend node. Retrying...');
      }
    } catch (err) {
      console.error('Admin sync error:', err);
      setSyncError(err.response?.data?.message || err.message || 'Failed to sync with backend');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  const handleUserUpdated = (updatedUser) => {
    setUsers((prev) => prev.map((u) => u._id === updatedUser._id ? { ...u, ...updatedUser } : u));
    if (selectedUser && selectedUser._id === updatedUser._id) {
      setSelectedUser((prev) => ({ ...prev, ...updatedUser }));
    }
  };

  const stats = {
    totalUsers: users.length,
    pendingDeposits: deposits.filter(d => d.status === 'pending').length,
    pendingWithdrawals: withdrawals.filter(w => w.status === 'pending').length,
    pendingKyc: kycList.length > 0 
      ? kycList.filter(k => k.status === 'pending' || k.status === 'submitted').length
      : users.filter(u => u.kycStatus === 'submitted' || u.kycStatus === 'pending').length
  };

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif] antialiased">
      
      {/* Sidebar: Desktop Persistent & Mobile Drawer */}
      <AdminSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        stats={stats}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Main Content Area */}
      <div className="lg:pl-72 flex-1 flex flex-col min-w-0">
        
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-8 py-3.5 bg-[#080B11]/90 backdrop-blur-xl border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              aria-label="Open Navigation Drawer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm sm:text-base tracking-tight text-white uppercase">
                {activeTab.replace('-', ' ')}
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse hidden sm:inline-block" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchAdminData}
              disabled={loading}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition disabled:opacity-50 active:scale-95 shadow-md"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
              <span className="hidden sm:inline">Sync Live</span>
            </button>
          </div>
        </header>

        {/* Global Sync Error Alert */}
        {syncError && (
          <div className="mx-4 sm:mx-8 mt-4 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between text-xs text-rose-300 shadow-lg">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{syncError}</span>
            </div>
            <button
              onClick={fetchAdminData}
              className="px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] transition whitespace-nowrap ml-2 shadow"
            >
              Retry Sync
            </button>
          </div>
        )}

        {/* Dynamic Tab Router */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {activeTab === 'overview' && (
            <AdminOverview
              users={users}
              deposits={deposits}
              withdrawals={withdrawals}
              kycList={kycList}
              onSelectUser={setSelectedUser}
              onNavigateTab={setActiveTab}
              onRefresh={fetchAdminData}
              loading={loading}
            />
          )}

          {activeTab === 'users' && (
            <AdminUserTable
              users={users}
              onSelectUser={setSelectedUser}
              onRefresh={fetchAdminData}
            />
          )}

          {['deposits', 'withdrawals', 'kyc', 'broadcast'].includes(activeTab) && (
            <AdminActionViews
              activeTab={activeTab}
              deposits={deposits}
              withdrawals={withdrawals}
              kycList={kycList}
              trades={trades}
              users={users}
              onRefresh={fetchAdminData}
              loading={loading}
            />
          )}

          {activeTab === 'fees' && (
            <AdminUserTable
              users={users}
              onSelectUser={setSelectedUser}
              onRefresh={fetchAdminData}
            />
          )}

          {activeTab === 'trades' && (
            <AdminActionViews
              activeTab={activeTab}
              deposits={deposits}
              withdrawals={withdrawals}
              kycList={kycList}
              trades={trades}
              users={users}
              onRefresh={fetchAdminData}
              loading={loading}
            />
          )}

          {/* User Command Modal */}
          {selectedUser && (
            <AdminUserModal
              user={selectedUser}
              onClose={() => setSelectedUser(null)}
              onUserUpdated={handleUserUpdated}
            />
          )}
        </main>
      </div>
    </div>
  );
}
