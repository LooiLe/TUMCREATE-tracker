import { NextRequest, NextResponse } from 'next/server';
import { verifyOtp } from '@/lib/otp-store';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, code } = body;

    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Email address is required.' },
        { status: 400 }
      );
    }

    if (!code || typeof code !== 'string') {
      return NextResponse.json(
        { success: false, error: '6-digit verification code is required.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = code.trim();

    if (cleanCode.length !== 6 || !/^\d{6}$/.test(cleanCode)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid 6-digit numeric verification code.' },
        { status: 400 }
      );
    }

    // Verify strictly against Supabase OTP database (no bypasses)
    const result = await verifyOtp(cleanEmail, cleanCode);

    if (!result.valid) {
      return NextResponse.json(
        {
          success: false,
          error: result.reason || 'Invalid verification code.',
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        verified: true,
        message: 'Verification code confirmed successfully.',
      },
      { status: 200 }
    );
  } catch (err: any) {
    console.error('[API /api/auth/verify-otp] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Internal server error verifying OTP.' },
      { status: 500 }
    );
  }
}
