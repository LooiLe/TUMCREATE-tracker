import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { isAllowedInstitutionalEmail, extractEmailDomain, ALLOWED_INSTITUTIONAL_DOMAINS } from '@/lib/auth-config';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || typeof email !== 'string' || !email.trim()) {
      return NextResponse.json(
        { success: false, error: 'Please enter your institutional email address.' },
        { status: 400 }
      );
    }

    if (!password || typeof password !== 'string' || !password.trim()) {
      return NextResponse.json(
        { success: false, error: 'Please enter your password.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    // Check institutional email whitelist
    if (!isAllowedInstitutionalEmail(cleanEmail)) {
      const domain = extractEmailDomain(cleanEmail) || 'unrecognized';
      return NextResponse.json(
        {
          success: false,
          error: `Access Restricted: "@${domain}" is not an authorized domain. Allowed domains: @${ALLOWED_INSTITUTIONAL_DOMAINS.join(', @')}`,
        },
        { status: 403 }
      );
    }

    // Query user from Supabase PostgreSQL
    let dbUser: any = null;
    try {
      dbUser = await prisma.user.findUnique({
        where: { email: cleanEmail },
      });
    } catch {
      const rows = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM users WHERE LOWER(email) = $1 LIMIT 1`,
        cleanEmail
      );
      if (rows && rows.length > 0) {
        dbUser = rows[0];
      }
    }

    if (!dbUser) {
      return NextResponse.json(
        {
          success: false,
          error: `Account not found: No registered account exists for "${cleanEmail}". Please register in the Sign Up tab.`,
        },
        { status: 404 }
      );
    }

    // Check password
    const storedHash = dbUser.passwordHash || dbUser.password_hash;
    let isValidPassword = false;

    if (storedHash) {
      // User has a hashed password in the database
      isValidPassword = await bcrypt.compare(password, storedHash);
    } else {
      // Legacy seed / roster user with no password hash set yet
      // Default initial password is 'password123'
      if (password === 'password123') {
        isValidPassword = true;
        // Seamless auto-migration: Hash password and update database record
        try {
          const newHash = await bcrypt.hash(password, 10);
          await prisma.$executeRawUnsafe(
            `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE email = $2`,
            newHash,
            cleanEmail
          );
        } catch (updateErr) {
          console.error('Failed to auto-migrate legacy password hash to Supabase:', updateErr);
        }
      }
    }

    if (!isValidPassword) {
      return NextResponse.json(
        { success: false, error: 'Incorrect password. The password you entered does not match this account.' },
        { status: 401 }
      );
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const returnDate = dbUser.returnDate ?? dbUser.return_date;
    const isExpired = !!(returnDate && returnDate <= todayStr && (dbUser.availabilityStatus ?? dbUser.availability_status) !== 'active');

    const formattedUser = {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role,
      isAdministrator: dbUser.isAdministrator ?? dbUser.is_administrator ?? false,
      availabilityStatus: isExpired ? 'active' : (dbUser.availabilityStatus ?? dbUser.availability_status ?? 'active'),
      availabilityNote: isExpired ? '' : (dbUser.availabilityNote ?? dbUser.availability_note ?? ''),
      returnDate: isExpired ? undefined : (returnDate ?? undefined),
      avatarUrl: dbUser.avatarUrl ?? dbUser.avatar_url ?? undefined,
      title: dbUser.title ?? undefined,
      primaryWorkingAreaId: dbUser.primaryWorkingAreaId ?? dbUser.primary_working_area_id ?? undefined,
      workingAreaIds: dbUser.workingAreaIds ?? (dbUser.working_area_ids || (dbUser.primaryWorkingAreaId ? [dbUser.primaryWorkingAreaId] : ['general'])),
      isResigned: dbUser.isResigned ?? dbUser.is_resigned ?? false,
      resignedDate: dbUser.resignedDate ?? dbUser.resigned_date ?? undefined,
      resignationReason: dbUser.resignationReason ?? dbUser.resignation_reason ?? undefined,
      contributionsSummary: dbUser.contributionsSummary ?? dbUser.contributions_summary ?? undefined,
      createdAt: dbUser.createdAt ? new Date(dbUser.createdAt).toISOString() : undefined,
    };

    return NextResponse.json({ success: true, user: formattedUser });
  } catch (err: any) {
    console.error('Error in /api/auth/login:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
