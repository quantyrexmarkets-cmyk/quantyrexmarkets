import { Resend } from 'resend';

const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    console.warn('?? RESEND_API_KEY is not set in environment variables.');
    return null;
  }
  return new Resend(apiKey.trim());
};

const sendEmail = async (options) => {
  const resend = getResendClient();

  if (!resend) {
    console.error('? Cannot send email: RESEND_API_KEY is missing.');
    return { success: false, error: 'Email service unconfigured' };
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

    console.log('? Email sent successfully via Resend:', data?.id);
    return { success: true, data };
  } catch (err) {
    console.error('? Resend Exception:', err.message);
    return { success: false, error: err.message };
  }
};

export default sendEmail;
