import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { and, asc, eq } from 'drizzle-orm';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { folder } from '@/utils/db/schema';
import { recordAuditLog } from '@/utils/audit';
import { getOrganizationMembership } from '@/utils/organizations/access';

type RouteContext = { params: Promise<{ organizationId: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { organizationId } = await params;
  if (!(await getOrganizationMembership(session.user.id, organizationId))) {
    return NextResponse.json(
      { error: 'Organization not found' },
      { status: 404 },
    );
  }

  const rows = await db
    .select()
    .from(folder)
    .where(eq(folder.organizationId, organizationId))
    .orderBy(asc(folder.name));
  return NextResponse.json({ folders: rows });
}

export async function POST(request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { organizationId } = await params;
  const membership = await getOrganizationMembership(
    session.user.id,
    organizationId,
  );
  if (!membership)
    return NextResponse.json(
      { error: 'Organization not found' },
      { status: 404 },
    );
  if (membership.role !== 'owner' && membership.role !== 'admin') {
    return NextResponse.json(
      { error: 'Insufficient permissions' },
      { status: 403 },
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const name =
    typeof body === 'object' &&
    body !== null &&
    'name' in body &&
    typeof body.name === 'string'
      ? body.name.trim()
      : '';
  const parentId =
    typeof body === 'object' &&
    body !== null &&
    'parentId' in body &&
    typeof body.parentId === 'string'
      ? body.parentId
      : null;
  if (name.length < 1 || name.length > 255)
    return NextResponse.json(
      { error: 'Folder name must contain 1–255 characters.' },
      { status: 400 },
    );

  if (parentId) {
    const [parent] = await db
      .select({ id: folder.id })
      .from(folder)
      .where(
        and(eq(folder.id, parentId), eq(folder.organizationId, organizationId)),
      )
      .limit(1);
    if (!parent)
      return NextResponse.json(
        { error: 'Parent folder not found.' },
        { status: 404 },
      );
  }

  const id = randomUUID();
  await db.insert(folder).values({
    id,
    organizationId,
    parentId,
    name,
    createdById: session.user.id,
  });
  const [created] = await db
    .select()
    .from(folder)
    .where(eq(folder.id, id))
    .limit(1);
  await recordAuditLog({
    actorId: session.user.id,
    organizationId,
    action: 'folder.created',
    resourceType: 'folder',
    resourceId: id,
    metadata: { name, parentId },
  });
  return NextResponse.json({ folder: created }, { status: 201 });
}
