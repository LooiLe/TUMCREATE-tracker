import { NextRequest, NextResponse } from 'next/server';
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

    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: 'asc' },
    });

    const todayStr = new Date().toISOString().split('T')[0];
    const formatted = users.map((u) => {
      const isExpired = !!(u.returnDate && u.returnDate <= todayStr && u.availabilityStatus !== 'active');
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        isAdministrator: u.isAdministrator,
        availabilityStatus: isExpired ? 'active' : u.availabilityStatus,
        availabilityNote: isExpired ? '' : (u.availabilityNote || ''),
        returnDate: isExpired ? undefined : (u.returnDate || undefined),
        avatarUrl: u.avatarUrl || undefined,
        institutionalId: u.institutionalId || undefined,
        title: u.title || undefined,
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
      institutionalId,
      role,
      isAdministrator,
      availabilityStatus,
      availabilityNote,
      returnDate,
      title,
      avatarUrl,
    } = body;

    if (!name || !email) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: name, email' },
        { status: 400 }
      );
    }

    const userId = id || `user_${Date.now()}`;
    const instId = institutionalId || `TUM-${Math.floor(1000 + Math.random() * 9000)}`;

    const user = await prisma.user.upsert({
      where: { email: email.trim().toLowerCase() },
      update: {
        name: name.trim(),
        role: (role as UserRole) || undefined,
        isAdministrator: typeof isAdministrator === 'boolean' ? isAdministrator : undefined,
        availabilityStatus: (availabilityStatus as AvailabilityStatus) || undefined,
        availabilityNote: availabilityNote !== undefined ? availabilityNote : undefined,
        returnDate: returnDate !== undefined ? returnDate : undefined,
        title: title ? title.trim() : undefined,
        avatarUrl: avatarUrl || undefined,
      },
      create: {
        id: userId,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        institutionalId: instId,
        role: (role as UserRole) || 'research_fellow',
        isAdministrator: !!isAdministrator,
        availabilityStatus: (availabilityStatus as AvailabilityStatus) || 'active',
        availabilityNote: availabilityNote || '',
        returnDate: returnDate || null,
        title: title ? title.trim() : null,
        avatarUrl: avatarUrl || null,
      },
    });

    const formatted = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isAdministrator: user.isAdministrator,
      availabilityStatus: user.availabilityStatus,
      availabilityNote: user.availabilityNote || '',
      returnDate: user.returnDate || undefined,
      avatarUrl: user.avatarUrl || undefined,
      institutionalId: user.institutionalId || undefined,
      title: user.title || undefined,
    };

    return NextResponse.json({ success: true, data: formatted }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating/upserting user:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

