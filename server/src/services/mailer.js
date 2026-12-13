// Sends the password-reset email.
// If SMTP is not configured (SMTP_HOST empty), the reset link is printed in the
// server terminal instead, so the feature can still be demonstrated locally.

export async function sendPasswordResetEmail(to, fullName, link) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;

  if (!SMTP_HOST) {
    console.log('\n[SpendSmart] Email is not configured. Password reset link for', to);
    console.log(link, '\n');
    return false;
  }

  try {
    const { default: nodemailer } = await import('nodemailer');
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: Number(SMTP_PORT) === 465,
      auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    });

    await transporter.sendMail({
      from: MAIL_FROM || SMTP_USER,
      to,
      subject: 'Reset your SpendSmart password',
      text:
        `Hi ${fullName},\n\n` +
        'We received a request to reset your SpendSmart password. ' +
        'Open the link below to choose a new one. It works for 1 hour.\n\n' +
        `${link}\n\n` +
        'If you did not ask for this, you can ignore this email.',
    });
    return true;
  } catch (err) {
    // Never break the request because of email problems; print the link as a fallback.
    console.error('[SpendSmart] Could not send the reset email:', err.message);
    console.log('Password reset link for', to, '\n' + link, '\n');
    return false;
  }
}