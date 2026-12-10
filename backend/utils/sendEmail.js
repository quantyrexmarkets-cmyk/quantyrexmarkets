const { Resend } = require('resend');

let resend = null;
if (process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim() !== '') {
  try {
    resend = new Resend(process.env.RESEND_API_KEY.trim());
    console.log('?? Resend initialized successfully');
  } catch (e) {
    console.warn('?? Resend initialization failed:', e.message);
    resend = null;
  }
}

const sendEmail = async (options) => {
  if (!resend) {
    console.warn('?? Email send skipped: RESEND_API_KEY is not configured.');
    return { success: false, message: 'RESEND_API_KEY missing' };
  }

  const fromEmail = process.env.EMAIL_FROM || 'Quantyrex <support@quantyrexmarkets.trade>';

  try {
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: Array.isArray(options.email) ? options.email : [options.email],
      subject: options.subject,
      html: options.html || options.message,
    });

    if (error) {
      console.error('? Resend API Error:', error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (err) {
    console.error('? Resend Exception:', err.message);
    return { success: false, error: err.message };
  }
};

module.exports = sendEmail;
