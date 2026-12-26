import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { organization, organizationMember } from '@/utils/db/schema';
import { recordAuditLog } from '@/utils/audit';

export async function GET() {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rows = await db
    .select({
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      role: organizationMember.role,
      createdAt: organization.createdAt,
    })
    .from(organizationMember)
    .innerJoin(
      organization,
      eq(organization.id, organizationMember.organizationId),
    )
    .where(eq(organizationMember.userId, session.user.id))
    .orderBy(desc(organization.createdAt));

  return NextResponse.json({ organizations: rows });
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const name =
    typeof body === 'object' &&
    body !== null &&
    'name' in body &&
    typeof body.name === 'string'
      ? body.name.trim()
      : '';

  if (name.length < 2 || name.length > 100) {
    return NextResponse.json(
      { error: 'Organization name must contain 2–100 characters.' },
      { status: 400 },
    );
  }

  const baseSlug =
    name
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 70) || 'organization';
  const id = randomUUID();
  const slug = `${baseSlug}-${id.slice(0, 8)}`;

  await db.transaction(async (tx) => {
    await tx
      .insert(organization)
      .values({ id, name, slug, createdById: session.user.id });
    await tx.insert(organizationMember).values({
      id: randomUUID(),
      organizationId: id,
      userId: session.user.id,
      role: 'owner',
    });
  });

  await recordAuditLog({
    actorId: session.user.id,
    organizationId: id,
    action: 'organization.created',
    resourceType: 'organization',
    resourceId: id,
  });

  return NextResponse.json({ id, name, slug, role: 'owner' }, { status: 201 });
}
