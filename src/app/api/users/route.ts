import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { UserRole } from '@prisma/client';

export const dynamic = 'force-dynamic';

// GET /api/users
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const role = searchParams.get('role') as UserRole | null;

    const where: any = {};
    if (role) where.role = role;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { skills: { has: search } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: 'asc' },
    });

    const formatted = users.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      institutionalId: u.institutionalId,
      avatarUrl: u.avatarUrl || undefined,
      role: u.role,
      title: u.title || undefined,
      location: u.location || undefined,
      bio: u.bio || undefined,
      skills: u.skills || [],
    }));

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST /api/users - Register or create user in Supabase
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, email, institutionalId, role, title, avatarUrl, bio, skills, location } = body;

    if (!name || !email) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: name, email' },
        { status: 400 }
      );
    }

    const userId = id || `user-${Date.now()}`;
    const instId = institutionalId || `TUM-${Math.floor(1000 + Math.random() * 9000)}`;

    const user = await prisma.user.upsert({
      where: { email: email.trim().toLowerCase() },
      update: {
        name: name.trim(),
        role: (role as UserRole) || undefined,
        title: title ? title.trim() : undefined,
        avatarUrl: avatarUrl || undefined,
        bio: bio ? bio.trim() : undefined,
        skills: skills || undefined,
        location: location || undefined,
      },
      create: {
        id: userId,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        institutionalId: instId,
        role: (role as UserRole) || ('research_fellow' as UserRole),
        title: title ? title.trim() : null,
        avatarUrl: avatarUrl || null,
        bio: bio ? bio.trim() : null,
        skills: skills || [],
        location: location || null,
      },
    });

    const formatted = {
      id: user.id,
      name: user.name,
      email: user.email,
      institutionalId: user.institutionalId,
      avatarUrl: user.avatarUrl || undefined,
      role: user.role,
      title: user.title || undefined,
      location: user.location || undefined,
      bio: user.bio || undefined,
      skills: user.skills || [],
    };

    return NextResponse.json({ success: true, data: formatted }, { status: 201 });
  } catch (err: any) {
    console.error('Error creating/upserting user:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
