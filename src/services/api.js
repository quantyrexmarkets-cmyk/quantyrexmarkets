import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'https://quantyrexmarkets-backend.vercel.app/api';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
});

api.interceptors.request.use(
  (config) => {
    const token = 
      localStorage.getItem('token') || 
      localStorage.getItem('quantyrex_token') || 
      localStorage.getItem('adminToken') ||
      localStorage.getItem('authToken');
      
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error)
);

// --- AUTH & USER ---
export const getMe = () => api.get('/auth/me');
export const login = (credentials) => api.post('/auth/login', credentials);
export const loginUser = (credentials) => api.post('/auth/login', credentials);
export const register = (userData) => api.post('/auth/register', userData);
export const registerUser = (userData) => api.post('/auth/register', userData);
export const logout = () => api.post('/auth/logout');
export const updateProfile = async (data) => api.put('/auth/profile', await shrink(data), data instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 } : {});
export const changePassword = (data) => api.put('/auth/password', data);
export const forgotPassword = (email) => api.post('/auth/forgot-password', { email });
export const resetPassword = (data) => api.post('/auth/reset-password', data);
export const verifyEmail = (token) => api.post('/auth/verify-email', { token });
export const resendVerification = () => api.post('/auth/resend-verification');
export const getDashboard = () => api.get('/dashboard');
export const getReferrals = () => api.get('/auth/referrals');

// --- SUBSCRIPTIONS & PLANS ---
export const getSubscription = () => api.get('/subscription');
export const getSubscriptionStatus = () => api.get('/subscription/status');
export const activateSubscription = (data) => api.post('/subscription/activate', data);
export const upgradeSubscription = (data) => api.post('/subscription/upgrade', data);
export const joinPlan = (data) => api.post('/plans/join', data);

// --- TRADERS & COPY TRADING ---
export const getTraders = (params) => api.get('/traders', { params });
export const getTraderById = (id) => api.get(`/traders/${id}`);
export const copyTrader = (id, data) => api.post(`/traders/${id}/copy`, data);
export const startCopyTrade = (id, data) => api.post(`/traders/${id}/copy`, data);
export const stopCopyingTrader = (id) => api.post(`/traders/${id}/stop`);
export const stopCopyTrade = (id) => api.post(`/traders/${id}/stop`);
export const getCopyTrades = (params) => api.get('/copy-trades', { params });
export const getCopiedTraders = () => api.get('/copy-trades/active');

// --- TRADES ---
export const getTrades = (params) => api.get('/trades', { params });
export const createTrade = (data) => api.post('/trades', data);
export const closeTrade = (id) => api.put(`/trades/${id}/close`);

// --- BOTS & AI INVESTMENTS ---
export const getBots = () => api.get('/bots');
export const startBot = (data) => api.post('/bots', data);
export const stopBot = (id) => api.put(`/bots/${id}/stop`);
export const cancelBot = (id) => api.put(`/bots/${id}/cancel`);
export const getInvestments = () => api.get('/investments');
export const createInvestment = (data) => api.post('/investments', data);

// --- STAKING ---
export const getStakes = () => api.get('/stakes');
export const createStake = (data) => api.post('/stakes', data);
export const unstake = (id) => api.put(`/stakes/${id}/unstake`);
export const cancelStake = (id) => api.put(`/stakes/${id}/cancel`);

// --- DEPOSITS & WITHDRAWALS ---
export const getDeposits = () => api.get('/deposits');
export const createDeposit = (data) => api.post('/deposits', data);
export const getDepositMethods = () => api.get('/deposits/methods');
export const getWithdrawals = () => api.get('/withdrawals');
export const createWithdrawal = (data) => api.post('/withdrawals', data);
export const getWithdrawalMethods = () => api.get('/withdrawals/methods');

// --- TRANSACTIONS & WALLETS ---
export const getTransactions = (params) => api.get('/transactions', { params });
export const getWalletBalance = () => api.get('/wallet/balance');
export const getWallets = () => api.get('/wallet');

// --- KYC ---
export const getKycStatus = () => api.get('/kyc/status');
export const submitKyc = async (formData) => api.post('/kyc/submit', await shrink(formData), {
  headers: { 'Content-Type': 'multipart/form-data' },
  timeout: 120000
});

// --- NOTIFICATIONS & PUSH ---
export const getNotifications = () => api.get('/notifications');
export const markNotificationRead = (id) => api.put(`/notifications/${id}/read`);
export const markAllNotificationsRead = () => api.put('/notifications/read-all');
export const subscribePush = (subscription) => api.post('/push/subscribe', subscription);

// --- FEES ---
export const getFees = () => api.get('/fees');
export const payFee = (id, data) => api.post(`/fees/${id}/pay`, data);

// --- MARKETS ---
export const getMarketOverview = () => api.get('/markets/overview');
export const getCryptoPrices = () => api.get('/markets/crypto');

export default api;

async function shrink(data) {
  if (!(data instanceof FormData)) return data;
  const out = new FormData();
  for (const [key, val] of data.entries()) {
    let file = val;
    if (val instanceof File && val.type.startsWith('image/')) {
      try {
        const img = await createImageBitmap(val);
        const r = Math.min(1, 1600 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * r);
        c.height = Math.round(img.height * r);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8));
        if (blob && blob.size < val.size)
          file = new File([blob], val.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
      } catch {}
    }
    out.append(key, file);
  }
  return out;
}
