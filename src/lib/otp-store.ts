import { prisma } from './prisma';
import crypto from 'crypto';

export interface OtpVerificationResult {
  valid: boolean;
  reason?: string;
  isSimulated?: boolean;
}

/**
 * Generates a cryptographically strong 6-digit numeric OTP.
 */
export function generateNumericOtp(): string {
  return crypto.randomInt(100000, 999999).toString();
}

/**
 * Checks if the user is rate-limited from requesting another OTP (minimum 60s cooldown).
 */
export async function getRemainingCooldown(email: string): Promise<number> {
  try {
    const cleanEmail = email.trim().toLowerCase();

    // Check hourly volume limit (max 5 OTPs per hour)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const countRows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT count(*) as total FROM otp_codes WHERE email = $1 AND created_at > $2`,
      cleanEmail,
      oneHourAgo
    );
    if (countRows && countRows[0] && Number(countRows[0].total) >= 5) {
      return 300; // 5-minute freeze if 5 or more codes requested in the past hour
    }

    const rows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT created_at FROM otp_codes WHERE email = $1 ORDER BY created_at DESC LIMIT 1`,
      cleanEmail
    );

    if (rows && rows.length > 0) {
      const lastCreated = new Date(rows[0].created_at).getTime();
      const elapsedSeconds = Math.floor((Date.now() - lastCreated) / 1000);
      const cooldownSeconds = 60;
      if (elapsedSeconds < cooldownSeconds) {
        return cooldownSeconds - elapsedSeconds;
      }
    }
  } catch (err) {
    console.error('[OTP Store] Failed to check cooldown:', err);
  }
  return 0;
}

/**
 * Stores a newly generated OTP in Supabase with a 10-minute expiration.
 * Automatically invalidates any existing unused OTPs for the same email.
 */
export async function storeOtp(email: string, code: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  const id = `otp_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

  try {
    // 1. Invalidate previous unused OTPs for this email
    await prisma.$executeRawUnsafe(
      `UPDATE otp_codes SET used = true WHERE email = $1 AND used = false`,
      cleanEmail
    );

    // 2. Insert new active OTP
    await prisma.$executeRawUnsafe(
      `INSERT INTO otp_codes (id, email, code, expires_at, used, attempts, created_at)
       VALUES ($1, $2, $3, $4, false, 0, NOW())`,
      id,
      cleanEmail,
      code,
      expiresAt
    );
  } catch (err) {
    console.error('[OTP Store] Failed to store OTP in Supabase:', err);
    throw new Error('Failed to record verification token in database.');
  }
}

/**
 * Validates a submitted OTP against Supabase.
 * Enforces single-use invalidation, expiration check, and max attempts.
 */
export async function verifyOtp(email: string, code: string): Promise<OtpVerificationResult> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanCode = code.trim();

  try {
    // Query the latest active (unused) OTP for this email
    const rows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT id, code, expires_at, attempts, used
       FROM otp_codes
       WHERE email = $1 AND used = false
       ORDER BY created_at DESC
       LIMIT 1`,
      cleanEmail
    );

    if (!rows || rows.length === 0) {
      return {
        valid: false,
        reason: 'No active verification code found for this email. Please request a new code.',
      };
    }

    const record = rows[0];

    // Check attempts limit (max 5)
    if (record.attempts >= 5) {
      await prisma.$executeRawUnsafe(`UPDATE otp_codes SET used = true WHERE id = $1`, record.id);
      return {
        valid: false,
        reason: 'Too many incorrect attempts. This code is now invalid. Please request a new code.',
      };
    }

    // Check expiration
    const expiresAt = new Date(record.expires_at).getTime();
    if (Date.now() > expiresAt) {
      await prisma.$executeRawUnsafe(`UPDATE otp_codes SET used = true WHERE id = $1`, record.id);
      return {
        valid: false,
        reason: 'Verification code has expired (valid for 10 minutes). Please request a new code.',
      };
    }

    // Check code match
    if (record.code !== cleanCode) {
      await prisma.$executeRawUnsafe(
        `UPDATE otp_codes SET attempts = attempts + 1 WHERE id = $1`,
        record.id
      );
      const remaining = 5 - (record.attempts + 1);
      return {
        valid: false,
        reason: `Incorrect verification code. ${remaining > 0 ? `${remaining} attempts remaining.` : 'Code locked.'}`,
      };
    }

    // Success: Mark code as used immediately (single-use security)
    await prisma.$executeRawUnsafe(
      `UPDATE otp_codes SET used = true WHERE id = $1`,
      record.id
    );

    return { valid: true };
  } catch (err: any) {
    console.error('[OTP Store] Error validating OTP:', err);
    return {
      valid: false,
      reason: 'Database error validating verification code. Please try again.',
    };
  }
}
