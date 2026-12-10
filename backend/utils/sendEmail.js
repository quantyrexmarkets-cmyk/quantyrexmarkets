import nodemailer from 'nodemailer';
let Resend;
try {
  const resendModule = await import('resend');
  Resend = resendModule.Resend;
} catch (e) {
  // Resend module optional
}

// Safely initialize Resend only if key is present
let resend = null;
if (Resend && process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim() !== '') {
  try {
    console.log('?? Initializing Resend API Client...');
    resend = new Resend(process.env.RESEND_API_KEY.trim());
  } catch (error) {
    console.warn('?? Could not initialize Resend client:', error.message);
    resend = null;
  }
} else {
  console.log('?? RESEND_API_KEY not configured. Using Zoho SMTP Nodemailer.');
}

const sendEmail = async (options) => {
  // Try Resend if configured
  if (resend) {
    try {
      const data = await resend.emails.send({
        from: process.env.EMAIL_FROM || 'Quantyrex <support@quantyrexmarkets.trade>',
        to: options.email,
        subject: options.subject,
        html: options.html || options.message,
      });
      return { success: true, data };
    } catch (err) {
      console.error('Resend failed, falling back to Nodemailer:', err.message);
    }
  }

  // Fallback to Nodemailer (Zoho SMTP)
  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.zoho.com',
    port: parseInt(process.env.EMAIL_PORT || '465', 10),
    secure: true,
    auth: {
      user: process.env.EMAIL_USER || 'support@quantyrexmarkets.trade',
      pass: process.env.EMAIL_PASSWORD,
    },
  });

  const mailOptions = {
    from: `"${process.env.EMAIL_FROM_NAME || 'Quantyrex Markets'}" <${process.env.EMAIL_USER || 'support@quantyrexmarkets.trade'}>`,
    to: options.email,
    subject: options.subject,
    html: options.html || options.message,
  };

  return await transporter.sendMail(mailOptions);
};

export default sendEmail;
