import { NextRequest, NextResponse } from 'next/server';
import { isAllowedInstitutionalEmail, extractEmailDomain, ALLOWED_INSTITUTIONAL_DOMAINS } from '@/lib/auth-config';
import { generateNumericOtp, storeOtp, getRemainingCooldown } from '@/lib/otp-store';
import { sendOtpEmail } from '@/lib/email';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { success: false, error: 'A valid email address is required.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    // 1. Institutional domain whitelist validation
    if (!isAllowedInstitutionalEmail(cleanEmail)) {
      const domain = extractEmailDomain(cleanEmail) || 'unrecognized';
      return NextResponse.json(
        {
          success: false,
          error: `Access Restricted: "@${domain}" is not an authorized institutional domain. Permitted domains: @${ALLOWED_INSTITUTIONAL_DOMAINS.join(', @')}`,
        },
        { status: 403 }
      );
    }

    // 2. Cooldown / Rate-limiting check (60 seconds)
    const remainingCooldown = await getRemainingCooldown(cleanEmail);
    if (remainingCooldown > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Please wait ${remainingCooldown}s before requesting another verification code.`,
          retryAfter: remainingCooldown,
        },
        { status: 429 }
      );
    }

    // 3. Generate 6-digit numeric OTP
    const code = generateNumericOtp();

    // 4. Record OTP in Supabase with 10-minute expiration
    await storeOtp(cleanEmail, code);

    // 5. Dispatch email via Nodemailer SMTP (or simulated fallback)
    const emailResult = await sendOtpEmail(cleanEmail, code);

    if (!emailResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: emailResult.error || 'Failed to send verification email. Please try again.',
        },
        { status: 500 }
      );
    }

    // 6. Return response
    return NextResponse.json(
      {
        success: true,
        simulated: emailResult.simulated ?? false,
        message: emailResult.simulated
          ? `Verification code generated (simulated mode — check console).`
          : `Verification code dispatched to ${cleanEmail}. Please check your inbox.`,
        // In simulated/development mode without SMTP, expose code so user is never locked out
        devCode: emailResult.simulated ? code : undefined,
      },
      { status: 200 }
    );
  } catch (err: any) {
    console.error('[API /api/auth/send-otp] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Internal server error processing OTP.' },
      { status: 500 }
    );
  }
}
