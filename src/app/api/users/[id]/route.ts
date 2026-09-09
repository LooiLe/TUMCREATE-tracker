import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { UserRole, AvailabilityStatus } from '@prisma/client';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// GET /api/users/[id]
export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    let user: any;
    try {
      user = await prisma.user.findUnique({
        where: { id },
      });
    } catch {
      const rows = await prisma.$queryRawUnsafe<any[]>(
        `SELECT id, name, email, role, is_administrator, availability_status, availability_note, return_date, title, avatar_url, account_status, primary_working_area_id, is_resigned, resigned_date, resignation_reason, contributions_summary
         FROM users WHERE id = $1 LIMIT 1`,
        id
      );
      if (rows.length > 0) {
        const r = rows[0];
        user = {
          ...r,
          isAdministrator: r.is_administrator,
          availabilityStatus: r.availability_status,
          availabilityNote: r.availability_note,
          returnDate: r.return_date,
          avatarUrl: r.avatar_url,
          primaryWorkingAreaId: r.primary_working_area_id,
          isResigned: r.is_resigned,
          resignedDate: r.resigned_date,
          resignationReason: r.resignation_reason,
          contributionsSummary: r.contributions_summary,
        };
      }
    }

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const isExpired = !!(user.returnDate && user.returnDate <= todayStr && user.availabilityStatus !== 'active');
    const formatted = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isAdministrator: user.isAdministrator ?? user.is_administrator,
      availabilityStatus: isExpired ? 'active' : (user.availabilityStatus ?? user.availability_status),
      availabilityNote: isExpired ? '' : (user.availabilityNote ?? user.availability_note ?? ''),
      returnDate: isExpired ? undefined : (user.returnDate ?? user.return_date ?? undefined),
      avatarUrl: user.avatarUrl ?? user.avatar_url ?? undefined,
      title: user.title ?? undefined,
    };

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// PATCH /api/users/[id]
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const {
      name,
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
      isResigned,
      resignedDate,
      resignationReason,
      contributionsSummary,
      accountStatus,
    } = body;

    let passwordHash: string | null = null;
    if (password && typeof password === 'string' && password.trim()) {
      if (password.trim().length < 6) {
        return NextResponse.json(
          { success: false, error: 'Password must be at least 6 characters long' },
          { status: 400 }
        );
      }
      passwordHash = await bcrypt.hash(password.trim(), 10);
    }

    const data: any = {};
    if (name !== undefined) data.name = name.trim();
    if (passwordHash) data.passwordHash = passwordHash;
    if (role !== undefined) data.role = role as UserRole;
    if (isAdministrator !== undefined) data.isAdministrator = isAdministrator;
    if (availabilityStatus !== undefined) data.availabilityStatus = availabilityStatus as AvailabilityStatus;
    if (availabilityNote !== undefined) data.availabilityNote = availabilityNote;
    if (returnDate !== undefined) data.returnDate = returnDate;
    if (title !== undefined) data.title = title ? title.trim() : null;
    if (avatarUrl !== undefined) data.avatarUrl = avatarUrl || null;
    if (workingAreaIds !== undefined) {
      data.workingAreaIds = Array.isArray(workingAreaIds) ? workingAreaIds : [workingAreaIds];
      if (primaryWorkingAreaId === undefined && data.workingAreaIds.length > 0) {
        data.primaryWorkingAreaId = data.workingAreaIds[0];
      }
    }
    if (primaryWorkingAreaId !== undefined) {
      data.primaryWorkingAreaId = primaryWorkingAreaId || null;
      if (workingAreaIds === undefined && primaryWorkingAreaId) {
        data.workingAreaIds = [primaryWorkingAreaId];
      }
    }
    if (isResigned !== undefined) data.isResigned = !!isResigned;
    if (resignedDate !== undefined) data.resignedDate = resignedDate || null;
    if (resignationReason !== undefined) data.resignationReason = resignationReason || null;
    if (contributionsSummary !== undefined) data.contributionsSummary = contributionsSummary || null;
    if (accountStatus !== undefined) data.accountStatus = accountStatus;

    let updated: any;
    try {
      updated = await prisma.user.update({
        where: { id },
        data,
      });
    } catch {
      if (passwordHash) {
        await prisma.$executeRawUnsafe(
          `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
          passwordHash,
          id
        );
      }
      await prisma.$executeRawUnsafe(
        `UPDATE users SET
          name = COALESCE($1, name),
          role = COALESCE($2::"UserRole", role),
          is_administrator = COALESCE($3, is_administrator),
          availability_status = COALESCE($4::"AvailabilityStatus", availability_status),
          availability_note = COALESCE($5, availability_note),
          return_date = COALESCE($6, return_date),
          title = COALESCE($7, title),
          avatar_url = COALESCE($8, avatar_url),
          primary_working_area_id = COALESCE($9, primary_working_area_id),
          is_resigned = COALESCE($10, is_resigned),
          resigned_date = COALESCE($11, resigned_date),
          resignation_reason = COALESCE($12, resignation_reason),
          contributions_summary = COALESCE($13, contributions_summary),
          account_status = COALESCE($14, account_status),
          updated_at = NOW()
        WHERE id = $15`,
        name !== undefined ? name.trim() : null,
        role !== undefined ? role : null,
        isAdministrator !== undefined ? isAdministrator : null,
        availabilityStatus !== undefined ? availabilityStatus : null,
        availabilityNote !== undefined ? availabilityNote : null,
        returnDate !== undefined ? returnDate : null,
        title !== undefined ? (title ? title.trim() : null) : null,
        avatarUrl !== undefined ? (avatarUrl || null) : null,
        primaryWorkingAreaId !== undefined ? (primaryWorkingAreaId || null) : null,
        isResigned !== undefined ? !!isResigned : null,
        resignedDate !== undefined ? (resignedDate || null) : null,
        resignationReason !== undefined ? (resignationReason || null) : null,
        contributionsSummary !== undefined ? (contributionsSummary || null) : null,
        accountStatus !== undefined ? accountStatus : null,
        id
      );

      const rows = await prisma.$queryRawUnsafe<any[]>(
        `SELECT id, name, email, role, is_administrator, availability_status, availability_note, return_date, title, avatar_url, account_status, primary_working_area_id, is_resigned, resigned_date, resignation_reason, contributions_summary
         FROM users WHERE id = $1 LIMIT 1`,
        id
      );
      if (rows.length > 0) {
        const r = rows[0];
        updated = {
          ...r,
          isAdministrator: r.is_administrator,
          availabilityStatus: r.availability_status,
          availabilityNote: r.availability_note,
          returnDate: r.return_date,
          avatarUrl: r.avatar_url,
          primaryWorkingAreaId: r.primary_working_area_id,
          isResigned: r.is_resigned,
          resignedDate: r.resigned_date,
          resignationReason: r.resignation_reason,
          contributionsSummary: r.contributions_summary,
        };
      }
    }

    const formatted = {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
      isAdministrator: updated.isAdministrator ?? updated.is_administrator,
      availabilityStatus: updated.availabilityStatus ?? updated.availability_status,
      availabilityNote: updated.availabilityNote ?? updated.availability_note ?? '',
      returnDate: updated.returnDate ?? updated.return_date ?? undefined,
      avatarUrl: updated.avatarUrl ?? updated.avatar_url ?? undefined,
      title: updated.title ?? undefined,
      primaryWorkingAreaId: updated.primaryWorkingAreaId ?? updated.primary_working_area_id ?? undefined,
      workingAreaIds: updated.workingAreaIds ?? (updated.working_area_ids || (updated.primaryWorkingAreaId ? [updated.primaryWorkingAreaId] : ['general'])),
      isResigned: !!(updated.isResigned ?? updated.is_resigned),
      resignedDate: updated.resignedDate ?? updated.resigned_date ?? undefined,
      resignationReason: updated.resignationReason ?? updated.resignation_reason ?? undefined,
      contributionsSummary: updated.contributionsSummary ?? updated.contributions_summary ?? undefined,
    };

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    console.error('Error updating user:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

