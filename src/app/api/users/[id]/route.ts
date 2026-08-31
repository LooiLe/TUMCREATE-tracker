import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { UserRole } from '@prisma/client';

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
    const { name, role, title, avatarUrl, bio, skills, location } = body;

    const data: any = {};
    if (name !== undefined) data.name = name.trim();
    if (role !== undefined) data.role = role as UserRole;
    if (title !== undefined) data.title = title ? title.trim() : null;
    if (avatarUrl !== undefined) data.avatarUrl = avatarUrl || null;
    if (bio !== undefined) data.bio = bio ? bio.trim() : null;
    if (skills !== undefined) data.skills = skills;
    if (location !== undefined) data.location = location || null;

    const updated = await prisma.user.update({
      where: { id },
      data,
    });

    const formatted = {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      institutionalId: updated.institutionalId,
      avatarUrl: updated.avatarUrl || undefined,
      role: updated.role,
      title: updated.title || undefined,
      location: updated.location || undefined,
      bio: updated.bio || undefined,
      skills: updated.skills || [],
    };

    return NextResponse.json({ success: true, data: formatted });
  } catch (err: any) {
    console.error('Error updating user:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
