const express = require('express');
const router = express.Router();
const sendEmail = require('../utils/sendEmail');

router.get('/test-email', async (req, res) => {
  const email = req.query.email;
  if (!email) return res.status(400).json({ error: 'Add ?email=you@example.com' });

  const result = await sendEmail({
    email,
    subject: 'Quantyrex test email',
    html: '<p>If you can read this, Resend is working.</p>',
  });

  res.status(result.success ? 200 : 500).json({
    keyConfigured: !!(process.env.RESEND_API_KEY || '').trim(),
    from: process.env.EMAIL_FROM || 'default (support@quantyrexmarkets.trade)',
    result,
  });
});

module.exports = router;
