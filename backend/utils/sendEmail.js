const { Resend } = require('resend');

const welcomeEmail = require('../templates/email/welcome');
const verifyEmailTemplate = require('../templates/email/verifyEmail');
const passwordResetEmail = require('../templates/email/passwordReset');
const depositPendingEmail = require('../templates/email/depositPending');
const depositConfirmedEmail = require('../templates/email/depositConfirmed');
const depositRejectedEmail = require('../templates/email/depositRejected');
const withdrawalPendingEmail = require('../templates/email/withdrawalPending');
const investmentConfirmedEmail = require('../templates/email/investmentConfirmed');
const investmentMaturedEmail = require('../templates/email/investmentMatured');
const withdrawalApprovedEmail = require('../templates/email/withdrawalApproved');
const withdrawalRejectedEmail = require('../templates/email/withdrawalRejected');
const kycApprovedEmail = require('../templates/email/kycApproved');
const kycRejectedEmail = require('../templates/email/kycRejected');
const twoFactorOTPEmail = require('../templates/email/twoFactorOTP');
const tradeResultEmail = require('../templates/email/tradeResult');
const botProfitEmail = require('../templates/email/botProfit');
const stakeProfitEmail = require('../templates/email/stakeProfit');
const adminMessageEmail = require('../templates/email/adminMessage');
const planUpgradeEmail = require('../templates/email/planUpgrade');
const registrationFeeEmail = require('../templates/email/registrationFee');
const registrationFeePaidEmail = require('../templates/email/registrationFeePaid');
const feeRequiredEmail = require('../templates/email/feeRequired');
const upgradePromoEmail = require('../templates/email/upgradePromo');
const withdrawalCodeEmail = require('../templates/email/withdrawalCode');

let resend = null;
if (process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim() !== '') {
  try {
    resend = new Resend(process.env.RESEND_API_KEY.trim());
    console.log('Resend initialized successfully');
  } catch (e) {
    console.warn('Resend initialization failed:', e.message);
    resend = null;
  }
}

const SUFFIX = ' - Quantyrex Markets';

const buildContent = (o) => {
  const {
    type, name = 'User', subject: customSubject, message,
    resetUrl, verifyUrl, amount, currency = 'USD', method, reason,
    newBalance, symbol, tradeType, result, profit, botName,
    stakePlan, totalEarned, code, otp, package: packageName, planDetails,
  } = o;

  // Raw email: no type, but html supplied
  if (!type && o.html) {
    return { subject: customSubject || 'Message from Quantyrex Markets', html: o.html };
  }

  let subject, html;

  switch (type) {
    case 'welcome':
      subject = 'Welcome to Quantyrex Markets!';
      html = welcomeEmail(name);
      break;
    case 'verifyEmail':
      subject = 'Verify Your Email' + SUFFIX;
      html = verifyEmailTemplate(name, verifyUrl);
      break;
    case 'passwordReset':
      subject = 'Reset Your Password' + SUFFIX;
      html = passwordResetEmail(name, resetUrl);
      break;
    case 'depositPending':
      subject = 'Deposit Received' + SUFFIX;
      html = depositPendingEmail(name, amount, currency, method);
      break;
    case 'depositConfirmed':
    case 'depositApproved':
      subject = 'Deposit Confirmed' + SUFFIX;
      html = depositConfirmedEmail(name, amount, currency, newBalance);
      break;
    case 'depositRejected':
      subject = 'Deposit Not Approved' + SUFFIX;
      html = depositRejectedEmail(name, amount, currency, reason);
      break;
    case 'withdrawalPending':
      subject = 'Withdrawal Request Received' + SUFFIX;
      html = withdrawalPendingEmail(name, amount, currency, method);
      break;
    case 'withdrawalApproved':
      subject = 'Withdrawal Approved' + SUFFIX;
      html = withdrawalApprovedEmail(name, amount, currency, method, newBalance);
      break;
    case 'withdrawalRejected':
      subject = 'Withdrawal Declined' + SUFFIX;
      html = withdrawalRejectedEmail(name, amount, currency, reason);
      break;
    case 'kycApproved':
      subject = 'KYC Verification Approved' + SUFFIX;
      html = kycApprovedEmail(name);
      break;
    case 'kycRejected':
      subject = 'KYC Verification Update' + SUFFIX;
      html = kycRejectedEmail(name, reason);
      break;
    case 'twoFactorOTP':
      subject = 'Your Login Code' + SUFFIX;
      html = twoFactorOTPEmail(name, code || otp);
      break;
    case 'tradeResult':
      subject = 'Trade ' + (result === 'win' ? 'Won' : 'Closed') + SUFFIX;
      html = tradeResultEmail(name, symbol, tradeType, amount, result, profit, newBalance, currency);
      break;
    case 'botProfit':
      subject = 'Bot Profit Earned' + SUFFIX;
      html = botProfitEmail(name, botName, profit, totalEarned, newBalance, currency);
      break;
    case 'stakeProfit':
      subject = 'Staking Reward Earned' + SUFFIX;
      html = stakeProfitEmail(name, stakePlan, profit, totalEarned, newBalance, currency);
      break;
    case 'planUpgrade':
      subject = 'Your Plan Has Been Upgraded' + SUFFIX;
      html = planUpgradeEmail(name, packageName, planDetails);
      break;
    case 'feeRequired': {
      const feeSubjects = {
        processing: 'Notice: Processing Fee for Your Account',
        tax: 'Notice: Withdrawal Tax Fee Update',
        conversion: 'Notice: Currency Conversion Fee',
        inactivity: 'Notice: Account Reactivation Required',
        maintenance: 'Notice: Account Maintenance Fee',
        custom: 'Notice: Outstanding Fee on Your Account',
      };
      subject = feeSubjects[o.feeType] || feeSubjects.custom;
      html = feeRequiredEmail(name, o.feeLabel, o.feeAmount, o.currency, o.feeType, null, o.localAmount, o.localCurrency);
      break;
    }
    case 'registrationFee':
      subject = 'Registration Fee Applied' + SUFFIX;
      html = registrationFeeEmail(name, amount, currency);
      break;
    case 'registrationFeePaid':
      subject = 'Payment Confirmed - Account Fully Activated' + SUFFIX;
      html = registrationFeePaidEmail(name, amount, currency);
      break;
    case 'upgradePromo':
      subject = 'Action Required: Upgrade Your Account to Continue';
      html = upgradePromoEmail(name);
      break;
    case 'investmentConfirmed':
      subject = customSubject || ('Your ' + o.plan + ' Investment is Now Active');
      html = investmentConfirmedEmail(name, o.plan, o.amount, o.dailyProfit, o.totalProfit, o.maturityAmount, o.roiRate, o.duration, o.startDate, o.maturityDate);
      break;
    case 'investmentMatured':
      subject = customSubject || ('Your ' + o.plan + ' Investment Has Matured!');
      html = investmentMaturedEmail(name, o.plan, o.amount, o.totalProfit, o.maturityAmount, o.roiRate, o.duration);
      break;
    case 'withdrawalCode':
      subject = 'Your Withdrawal Clearance PIN' + SUFFIX;
      html = withdrawalCodeEmail(name, code);
      break;
    case 'adminMessage':
    case 'custom':
    default:
      subject = customSubject || 'Message from Quantyrex Markets';
      html = adminMessageEmail(name, customSubject, message);
      break;
  }

  return { subject, html };
};

const sendEmail = async (options = {}) => {
  if (!resend) {
    console.warn('Email send skipped: RESEND_API_KEY is not configured.');
    return { success: false, message: 'RESEND_API_KEY missing' };
  }

  const recipient = options.to || options.email;
  if (!recipient) {
    console.error('sendEmail called without a recipient (to/email). type =', options.type);
    return { success: false, error: 'No recipient' };
  }

  const fromEmail = process.env.EMAIL_FROM || 'Quantyrex <support@quantyrexmarkets.trade>';

  try {
    const { subject, html } = buildContent(options);

    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: Array.isArray(recipient) ? recipient : [recipient],
      subject,
      html,
    });

    if (error) {
      console.error('Resend API Error [' + (options.type || 'raw') + ']:', JSON.stringify(error));
      return { success: false, error };
    }

    console.log('Email sent [' + (options.type || 'raw') + '] to', recipient, 'id:', data && data.id);
    return { success: true, data };
  } catch (err) {
    console.error('sendEmail exception [' + (options.type || 'raw') + ']:', err.message);
    return { success: false, error: err.message };
  }
};

module.exports = sendEmail;
