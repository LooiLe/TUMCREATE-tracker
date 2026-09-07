import { NextRequest, NextResponse } from 'next/server';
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
    const user = await prisma.user.findUnique({
      where: { id },
    });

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
      isAdministrator: user.isAdministrator,
      availabilityStatus: isExpired ? 'active' : user.availabilityStatus,
      availabilityNote: isExpired ? '' : (user.availabilityNote || ''),
      returnDate: isExpired ? undefined : (user.returnDate || undefined),
      avatarUrl: user.avatarUrl || undefined,
      institutionalId: user.institutionalId || undefined,
      title: user.title || undefined,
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
      role,
      isAdministrator,
      availabilityStatus,
      availabilityNote,
      returnDate,
      title,
      avatarUrl,
      primaryWorkingAreaId,
      isResigned,
      resignedDate,
      resignationReason,
      contributionsSummary,
      accountStatus,
    } = body;

    const data: any = {};
    if (name !== undefined) data.name = name.trim();
    if (role !== undefined) data.role = role as UserRole;
    if (isAdministrator !== undefined) data.isAdministrator = isAdministrator;
    if (availabilityStatus !== undefined) data.availabilityStatus = availabilityStatus as AvailabilityStatus;
    if (availabilityNote !== undefined) data.availabilityNote = availabilityNote;
    if (returnDate !== undefined) data.returnDate = returnDate;
    if (title !== undefined) data.title = title ? title.trim() : null;
    if (avatarUrl !== undefined) data.avatarUrl = avatarUrl || null;
    if (primaryWorkingAreaId !== undefined) data.primaryWorkingAreaId = primaryWorkingAreaId || null;
    if (isResigned !== undefined) data.isResigned = !!isResigned;
    if (resignedDate !== undefined) data.resignedDate = resignedDate || null;
    if (resignationReason !== undefined) data.resignationReason = resignationReason || null;
    if (contributionsSummary !== undefined) data.contributionsSummary = contributionsSummary || null;
    if (accountStatus !== undefined) data.accountStatus = accountStatus;

    const updated = await prisma.user.update({
      where: { id },
      data,
    });

    const formatted = {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
      isAdministrator: updated.isAdministrator,
      availabilityStatus: updated.availabilityStatus,
      availabilityNote: updated.availabilityNote || '',
      returnDate: updated.returnDate || undefined,
      avatarUrl: updated.avatarUrl || undefined,
      institutionalId: updated.institutionalId || undefined,
      title: updated.title || undefined,
    };

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    console.error('Error updating user:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

