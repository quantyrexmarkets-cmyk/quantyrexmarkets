const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const dotenv = require('dotenv');
const path = require('path');
const rateLimit = require('express-rate-limit');

dotenv.config();

const processBotProfits = require('./utils/botCron');
const processCopyTradeProfits = require('./utils/copyTradeCron');
const processStakeProfits = require('./utils/stakeCron');
const processTrades = require('./utils/tradeCron');
const processInvestments = require('./utils/investmentCron');

const BOT_CRON_INTERVAL = 30 * 60 * 1000;

// Cron jobs ONLY run on long-running servers, NOT on Vercel serverless
if (!process.env.VERCEL && !process.env.VERCEL_ENV) {
  setInterval(processBotProfits, BOT_CRON_INTERVAL);
  setInterval(processCopyTradeProfits, 4 * 60 * 60 * 1000);
  setInterval(processStakeProfits, BOT_CRON_INTERVAL);
  setInterval(processInvestments, 24 * 60 * 60 * 1000);
  setTimeout(processInvestments, 10 * 1000);
  setTimeout(processBotProfits, 60 * 1000);
  setTimeout(processStakeProfits, 90 * 1000);
  setInterval(processTrades, 15 * 1000);
  setTimeout(processTrades, 5 * 1000);
  console.log('Cron jobs enabled');
} else {
  console.log('Serverless mode - cron disabled');
}

const app = express();
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin']
}));
app.options('*', cors());
app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: false
}));
app.use(mongoSanitize());
app.use(xss());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/api/traders", require("./routes/traders"));

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    const p = req.path || '';
    return p.includes('/verify-email') || p.includes('/resend-verification') || p.includes('/verify');
  },
  message: { message: 'Too many requests, please try again later.' }
});
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many login attempts, please try again in 15 minutes.' } });
const adminLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50, message: { message: 'Too many admin requests.' } });

let cachedDb = null;
async function connectDB() {
  if (cachedDb && mongoose.connection.readyState === 1) return cachedDb;
  if (mongoose.connection.readyState === 2) {
    await new Promise(resolve => mongoose.connection.once('connected', resolve));
    return mongoose.connection;
  }
  if (mongoose.connection.readyState === 0) {
    const db = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 30000,
      socketTimeoutMS: 75000,
      connectTimeoutMS: 30000,
      maxPoolSize: 10,
    });
    cachedDb = db;
    console.log('✅ MongoDB connected');
    return db;
  }
  return mongoose.connection;
}

app.use(async (req, res, next) => {
  try { await connectDB(); } catch(e) { return res.status(500).json({ message: 'DB connection failed' }); }
  next();
});

app.use('/api/', globalLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/admin', adminLimiter);
app.use('/api/subscription', require('./routes/subscription'));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/utils', require('./routes/utils'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/user', require('./routes/user'));
app.use('/api/deposit', require('./routes/deposit'));
app.use('/api/withdraw', require('./routes/withdraw'));
app.use('/api/trade', require('./routes/trade'));
app.use('/api/copy-trade', require('./routes/copyTrade'));
app.use('/api/packages', require('./routes/packages'));
app.use('/api/kyc', require('./routes/kyc'));
app.use('/api/stake', require('./routes/stake'));
app.use('/api/bots', require('./routes/bot'));
app.use('/api/referral', require('./routes/referral'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/push', require('./routes/push'));

app.get('/api/health', (req, res) => res.json({ status: 'OK', message: 'QuantyRex Markets API running' }));
app.get('/', (req, res) => res.json({ name: 'QuantyRex Markets API', status: 'running' }));

connectDB();

if (!process.env.VERCEL && !process.env.VERCEL_ENV) {
  setInterval(() => {
    const https = require('https');
    https.get('https://quantyrexmarkets-backend.onrender.com/api/health', () => {}).on('error', () => {});
  }, 5 * 60 * 1000);
}

module.exports = app;

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
}

// Serve email assets
app.use('/email-assets', express.static(path.join(__dirname, 'public/assets')));
app.use('/api', require('./routes/test-email'));
// Tue Apr 14 21:50:08 WAT 2026


// cache bust 1779838985
// rebuild 1779863893
// 1779864284
// 1779864858
// 1779865462
// 1779866037
// 1779866451
// 1779985120
// 1779985474
// 1779986140
// 1779986408
// 1779986713
// 1779987133
// 1779988137
// 1779988526
// 1779988855
// 1779989196
// 1779989605
// 1779989956
// 1779990184
// 1779990544
// 1779990723
// 1780033816
// 1780034803



try {
  const webpush = require('web-push');
  const vapidSubject = process.env.VAPID_SUBJECT || 'mailto:support@quantyrexmarkets.trade';
  const vapidPublic = process.env.VAPID_PUBLIC_KEY || 'BHLg_ZWTQgU1Y2wMBGrDD6FFK_xzeiZOuHGw01_BDgJLYwKZoJ7_aoBy9bhNmPH_YcgYKPyvIfYGJxOAqK9yWdM';
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY || 'oF8K3-I72lG1V1YxJ4aI_S8rE1I3uQ0aW9qO2vB7x_4';
  
  if (vapidSubject && vapidPublic && vapidPrivate) {
    webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);
  }
} catch (vapidErr) {
  console.warn('WebPush VAPID setup skipped or failed gracefully:', vapidErr.message);
}
