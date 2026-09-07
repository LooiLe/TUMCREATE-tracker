import nodemailer from 'nodemailer';

export interface SendOtpResult {
  success: boolean;
  simulated?: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Checks if production SMTP credentials are configured in environment variables.
 */
export function isSmtpConfigured(): boolean {
  return !!(
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  );
}

/**
 * Creates and returns a Nodemailer transporter instance.
 */
function getTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  const user = process.env.SMTP_USER;
  // Google app passwords frequently contain spaces (e.g. "usvg yzzz afbs uopg"); strip whitespace
  const pass = process.env.SMTP_PASS ? process.env.SMTP_PASS.replace(/\s+/g, '') : '';

  // If host is Gmail or user is @gmail.com, use Nodemailer's built-in 'gmail' service
  // This automatically resolves ports (587/465) and prevents ETIMEDOUT greeting errors
  if (host.includes('gmail') || (user && user.includes('@gmail.com'))) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user,
        pass,
      },
    });
  }

  // Fallback to custom SMTP host/port for institutional mail servers
  const secure = port === 465;
  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: process.env.NODE_ENV === 'production',
    },
  });
}

/**
 * Generates an accessible, branded HTML email template for TUMCREATE Progress OTP.
 */
function buildOtpEmailHtml(email: string, code: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TUMCREATE Progress Verification Code</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f6f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="min-width: 100%; background-color: #f4f6f9; padding: 40px 15px;">
    <tr>
      <td align="center">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 520px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05); overflow: hidden;">
          
          <!-- Header Banner -->
          <tr>
            <td style="background-color: #0f172a; padding: 28px 32px; text-align: left; border-bottom: 3px solid #2563eb;">
              <div style="font-size: 13px; font-weight: 700; color: #60a5fa; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 4px;">
                TUMCREATE Progress
              </div>
              <h1 style="margin: 0; font-size: 20px; font-weight: 700; color: #ffffff; line-height: 1.3;">
                Institutional Verification Code
              </h1>
            </td>
          </tr>

          <!-- Main Content Body -->
          <tr>
            <td style="padding: 32px 32px 24px 32px; text-align: left;">
              <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.5; color: #334155;">
                Hello,
              </p>
              <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                You recently requested access to the <strong>TUMCREATE Progress</strong> research workspace for <strong style="color: #0f172a;">${email}</strong>. Use the 6-digit one-time verification code below to complete your authentication:
              </p>

              <!-- OTP Code Display Card -->
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 24px;">
                <tr>
                  <td align="center" style="background-color: #f8fafc; border: 2px dashed #93c5fd; border-radius: 12px; padding: 20px;">
                    <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.15em; color: #2563eb; margin-bottom: 6px;">
                      Your One-Time Code
                    </div>
                    <div style="font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace; font-size: 34px; font-weight: 800; letter-spacing: 0.25em; color: #1e3a8a; padding: 4px 0;">
                      ${code}
                    </div>
                    <div style="font-size: 12px; color: #64748b; margin-top: 6px;">
                      ⏱ Expires in <strong>10 minutes</strong>
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Security Notice -->
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #eff6ff; border-left: 4px solid #3b82f6; border-radius: 6px; padding: 12px 16px; margin-bottom: 20px;">
                <tr>
                  <td style="font-size: 12px; color: #1e40af; line-height: 1.5;">
                    <strong>Security Reminder:</strong> Never share this code with anyone. TUMCREATE staff or administrators will never ask for your verification code.
                  </td>
                </tr>
              </table>

              <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #94a3b8;">
                If you did not request this verification code, please disregard this email. Your account remains secure.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 20px 32px; border-top: 1px solid #f1f5f9; text-align: center;">
              <p style="margin: 0 0 4px 0; font-size: 11px; color: #64748b; font-weight: 600;">
                TUMCREATE Progress Platform
              </p>
              <p style="margin: 0; font-size: 11px; color: #94a3b8;">
                CREATE Tower, 1 Create Way, Singapore 138602
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * Dispatches a 6-digit OTP code to the requested email.
 * If SMTP credentials are missing, falls back to simulated development mode.
 */
export async function sendOtpEmail(email: string, code: string): Promise<SendOtpResult> {
  const cleanEmail = email.trim().toLowerCase();

  // If SMTP is not yet configured, log to console and return simulated
  if (!isSmtpConfigured()) {
    console.warn('====================================================');
    console.warn('[TUMCREATE Progress AUTH] SMTP Not Configured in .env!');
    console.warn(`[TUMCREATE Progress AUTH] Target Email: ${cleanEmail}`);
    console.warn(`[TUMCREATE Progress AUTH] One-Time Password (OTP): >>> ${code} <<<`);
    console.warn('To enable real email dispatch, configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS in .env');
    console.warn('====================================================');

    return {
      success: true,
      simulated: true,
    };
  }

  try {
    const transporter = getTransporter();
    const fromAddress = process.env.EMAIL_FROM || `TUMCREATE Progress <${process.env.SMTP_USER}>`;

    const info = await transporter.sendMail({
      from: fromAddress,
      to: cleanEmail,
      subject: `Your TUMCREATE Progress Verification Code: ${code}`,
      text: `Your TUMCREATE Progress verification code is: ${code}\n\nThis code will expire in 10 minutes.\n\nIf you did not request this, please ignore this email.`,
      html: buildOtpEmailHtml(cleanEmail, code),
    });

    console.log(`[TUMCREATE Progress AUTH] OTP successfully sent to ${cleanEmail} (Message ID: ${info.messageId})`);

    return {
      success: true,
      simulated: false,
      messageId: info.messageId,
    };
  } catch (err: any) {
    console.error(`[TUMCREATE Progress AUTH] Failed to send OTP email to ${cleanEmail}:`, err);
    return {
      success: false,
      error: err.message || 'Failed to dispatch email via SMTP server.',
    };
  }
}
