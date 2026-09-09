import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { UserRole, AvailabilityStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

// GET /api/users
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const role = searchParams.get('role') as UserRole | null;
    const status = searchParams.get('status') as AvailabilityStatus | null;

    const where: any = {};
    if (role) where.role = role;
    if (status) where.availabilityStatus = status;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { availabilityNote: { contains: search, mode: 'insensitive' } },
      ];
    }

    let users: any[];
    try {
      users = await prisma.user.findMany({
        where,
        orderBy: { createdAt: 'asc' },
      });
    } catch {
      let rawSql = `SELECT id, name, email, role, is_administrator, availability_status, availability_note, return_date, title, avatar_url, account_status, primary_working_area_id, is_resigned, resigned_date, resignation_reason, contributions_summary, created_at
                    FROM users WHERE 1=1`;
      const params: any[] = [];
      let pIdx = 1;
      if (role) {
        rawSql += ` AND role = $${pIdx++}::"UserRole"`;
        params.push(role);
      }
      if (status) {
        rawSql += ` AND availability_status = $${pIdx++}::"AvailabilityStatus"`;
        params.push(status);
      }
      if (search) {
        rawSql += ` AND (name ILIKE $${pIdx} OR email ILIKE $${pIdx} OR availability_note ILIKE $${pIdx})`;
        params.push(`%${search}%`);
        pIdx++;
      }
      rawSql += ` ORDER BY created_at ASC`;
      const rows = await prisma.$queryRawUnsafe<any[]>(rawSql, ...params);
      users = rows.map((r) => ({
        ...r,
        isAdministrator: r.is_administrator,
        availabilityStatus: r.availability_status,
        availabilityNote: r.availability_note,
        returnDate: r.return_date,
        avatarUrl: r.avatar_url,
        primaryWorkingAreaId: r.primary_working_area_id,
        workingAreaIds: r.working_area_ids || (r.primary_working_area_id ? [r.primary_working_area_id] : ['general']),
        isResigned: r.is_resigned,
        resignedDate: r.resigned_date,
        resignationReason: r.resignation_reason,
        contributionsSummary: r.contributions_summary,
      }));
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const formatted = users.map((u) => {
      const isExpired = !!(u.returnDate && u.returnDate <= todayStr && u.availabilityStatus !== 'active');
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        isAdministrator: u.isAdministrator ?? u.is_administrator,
        availabilityStatus: isExpired ? 'active' : (u.availabilityStatus ?? u.availability_status),
        availabilityNote: isExpired ? '' : (u.availabilityNote ?? u.availability_note ?? ''),
        returnDate: isExpired ? undefined : (u.returnDate ?? u.return_date ?? undefined),
        avatarUrl: u.avatarUrl ?? u.avatar_url ?? undefined,
        title: u.title ?? undefined,
        primaryWorkingAreaId: u.primaryWorkingAreaId ?? u.primary_working_area_id ?? undefined,
        workingAreaIds: u.workingAreaIds ?? (u.working_area_ids || (u.primaryWorkingAreaId ? [u.primaryWorkingAreaId] : ['general'])),
      };
    });

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST /api/users - Register or create user in Supabase
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      id,
      name,
      email,
      password,
      role,
      isAdministrator,
      availabilityStatus,
      availabilityNote,
      returnDate,
      title,
      avatarUrl,
      primaryWorkingAreaId,
      workingAreaIds,
    } = body;

    if (!name || !email) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: name, email' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    const userRole = role || 'research_fellow';
    const userTitle = title ? title.trim() : (userRole === 'intern' ? 'Research Intern' : 'Research Associate');
    const userId = id || `user_${Date.now()}`;
    const finalWorkingAreaIds = Array.isArray(workingAreaIds) && workingAreaIds.length > 0
      ? workingAreaIds
      : (primaryWorkingAreaId ? [primaryWorkingAreaId] : ['general']);
    const finalPrimaryWorkingAreaId = primaryWorkingAreaId || finalWorkingAreaIds[0] || null;

    let passwordHash: string | null = null;
    if (password && typeof password === 'string' && password.trim()) {
      passwordHash = await bcrypt.hash(password.trim(), 10);
    }

    let user: any;
    try {
      user = await prisma.user.upsert({
        where: { email: cleanEmail },
        update: {
          name: cleanName,
          ...(passwordHash ? { passwordHash } : {}),
          role: (userRole as any) || undefined,
          isAdministrator: typeof isAdministrator === 'boolean' ? isAdministrator : undefined,
          availabilityStatus: (availabilityStatus as any) || undefined,
          availabilityNote: availabilityNote !== undefined ? availabilityNote : undefined,
          returnDate: returnDate !== undefined ? returnDate : undefined,
          title: userTitle || undefined,
          avatarUrl: avatarUrl || undefined,
          primaryWorkingAreaId: finalPrimaryWorkingAreaId || undefined,
          workingAreaIds: finalWorkingAreaIds,
        },
        create: {
          id: userId,
          name: cleanName,
          email: cleanEmail,
          passwordHash: passwordHash || null,
          role: (userRole as any) || 'research_fellow',
          isAdministrator: !!isAdministrator,
          availabilityStatus: (availabilityStatus as any) || 'active',
          availabilityNote: availabilityNote || '',
          returnDate: returnDate || null,
          title: userTitle || null,
          avatarUrl: avatarUrl || null,
          primaryWorkingAreaId: finalPrimaryWorkingAreaId,
          workingAreaIds: finalWorkingAreaIds,
        },
      });
    } catch (upsertErr) {
      // Direct raw PostgreSQL upsert for seamless newly-added enum / column support
      if (passwordHash) {
        await prisma.$executeRawUnsafe(
          `INSERT INTO users (id, name, email, password_hash, role, is_administrator, availability_status, availability_note, return_date, title, avatar_url, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5::"UserRole", $6, $7::"AvailabilityStatus", $8, $9, $10, $11, NOW(), NOW())
           ON CONFLICT (email) DO UPDATE SET
             name = EXCLUDED.name,
             role = EXCLUDED.role,
             password_hash = COALESCE(EXCLUDED.password_hash, users.password_hash),
             title = COALESCE(EXCLUDED.title, users.title),
             avatar_url = COALESCE(EXCLUDED.avatar_url, users.avatar_url),
             updated_at = NOW()`,
          userId,
          cleanName,
          cleanEmail,
          passwordHash,
          userRole,
          !!isAdministrator,
          availabilityStatus || 'active',
          availabilityNote || '',
          returnDate || null,
          userTitle || null,
          avatarUrl || null
        );
      } else {
        await prisma.$executeRawUnsafe(
          `INSERT INTO users (id, name, email, role, is_administrator, availability_status, availability_note, return_date, title, avatar_url, created_at, updated_at)
           VALUES ($1, $2, $3, $4::"UserRole", $5, $6::"AvailabilityStatus", $7, $8, $9, $10, NOW(), NOW())
           ON CONFLICT (email) DO UPDATE SET
             name = EXCLUDED.name,
             role = EXCLUDED.role,
             title = COALESCE(EXCLUDED.title, users.title),
             avatar_url = COALESCE(EXCLUDED.avatar_url, users.avatar_url),
             updated_at = NOW()`,
          userId,
          cleanName,
          cleanEmail,
          userRole,
          !!isAdministrator,
          availabilityStatus || 'active',
          availabilityNote || '',
          returnDate || null,
          userTitle || null,
          avatarUrl || null
        );
      }

      const rows = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM users WHERE email = $1 LIMIT 1`,
        cleanEmail
      );
      user = rows[0];
    }

    const formatted = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isAdministrator: user.isAdministrator ?? user.is_administrator,
      availabilityStatus: user.availabilityStatus ?? user.availability_status,
      availabilityNote: user.availabilityNote ?? user.availability_note ?? '',
      returnDate: user.returnDate ?? user.return_date ?? undefined,
      avatarUrl: user.avatarUrl ?? user.avatar_url ?? undefined,
      title: user.title ?? undefined,
      primaryWorkingAreaId: user.primaryWorkingAreaId ?? user.primary_working_area_id ?? undefined,
      workingAreaIds: user.workingAreaIds ?? (user.working_area_ids || (user.primaryWorkingAreaId ? [user.primaryWorkingAreaId] : ['general'])),
    };

    return NextResponse.json({ success: true, data: formatted }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating/upserting user:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

