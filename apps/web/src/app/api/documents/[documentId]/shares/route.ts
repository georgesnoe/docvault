import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { document, documentShare, organizationMember, user } from '@/utils/db/schema';
import { recordAuditLog } from '@/utils/audit';
import { getOrganizationMembership } from '@/utils/organizations/access';

type RouteContext = { params: Promise<{ documentId: string }> };
async function loadDocument(documentId: string) {
  const [record] = await db.select().from(document).where(eq(document.id, documentId)).limit(1);
  return record ?? null;
}
async function canManageShares(userId: string, record: NonNullable<Awaited<ReturnType<typeof loadDocument>>>) {
  const membership = await getOrganizationMembership(userId, record.organizationId);
  return !!membership && (membership.role === 'owner' || membership.role === 'admin' || record.uploadedById === userId);
}

export async function GET(_request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const record = await loadDocument((await params).documentId);
  if (!record) return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  if (!(await canManageShares(session.user.id, record))) return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });

  const [members, shares] = await Promise.all([
    db.select({ userId: user.id, name: user.name, email: user.email, role: organizationMember.role })
      .from(organizationMember).innerJoin(user, eq(user.id, organizationMember.userId))
      .where(eq(organizationMember.organizationId, record.organizationId)),
    db.select({ id: documentShare.id, userId: documentShare.userId, name: user.name, email: user.email, permission: documentShare.permission, createdAt: documentShare.createdAt })
      .from(documentShare).innerJoin(user, eq(user.id, documentShare.userId))
      .where(eq(documentShare.documentId, record.id)),
  ]);
  return NextResponse.json({ accessLevel: record.accessLevel, members: members.filter((m) => m.userId !== session.user.id), shares });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const record = await loadDocument((await params).documentId);
  if (!record) return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  if (!(await canManageShares(session.user.id, record))) return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
  const body = await request.json().catch(() => null) as { accessLevel?: string } | null;
  if (body?.accessLevel !== 'organization' && body?.accessLevel !== 'restricted') return NextResponse.json({ error: 'Invalid access level.' }, { status: 400 });
  await db.update(document).set({ accessLevel: body.accessLevel, updatedAt: new Date() }).where(eq(document.id, record.id));
  await recordAuditLog({ actorId: session.user.id, organizationId: record.organizationId, action: 'document.access.updated', resourceType: 'document', resourceId: record.id, metadata: { accessLevel: body.accessLevel } });
  return NextResponse.json({ accessLevel: body.accessLevel });
}

export async function POST(request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const record = await loadDocument((await params).documentId);
  if (!record) return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  if (!(await canManageShares(session.user.id, record))) return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
  const body = await request.json().catch(() => null) as { userId?: string; permission?: string } | null;
  if (!body?.userId || (body.permission !== 'viewer' && body.permission !== 'editor')) return NextResponse.json({ error: 'Choose a member and a valid permission.' }, { status: 400 });
  const [target] = await db.select({ userId: organizationMember.userId }).from(organizationMember)
    .where(and(eq(organizationMember.organizationId, record.organizationId), eq(organizationMember.userId, body.userId))).limit(1);
  if (!target) return NextResponse.json({ error: 'That user is not a member of this organization.' }, { status: 400 });
  if (target.userId === session.user.id) return NextResponse.json({ error: 'You already have access to this document.' }, { status: 400 });
  const [existing] = await db.select({ id: documentShare.id }).from(documentShare)
    .where(and(eq(documentShare.documentId, record.id), eq(documentShare.userId, target.userId))).limit(1);
  if (existing) {
    await db.update(documentShare).set({ permission: body.permission }).where(eq(documentShare.id, existing.id));
  } else {
    await db.insert(documentShare).values({ id: randomUUID(), documentId: record.id, userId: target.userId, permission: body.permission, sharedById: session.user.id });
  }
  await db.update(document).set({ accessLevel: 'restricted', updatedAt: new Date() }).where(eq(document.id, record.id));
  await recordAuditLog({ actorId: session.user.id, organizationId: record.organizationId, action: 'document.shared', resourceType: 'document', resourceId: record.id, metadata: { userId: target.userId, permission: body.permission } });
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const record = await loadDocument((await params).documentId);
  if (!record) return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  if (!(await canManageShares(session.user.id, record))) return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
  const body = await request.json().catch(() => null) as { userId?: string } | null;
  if (!body?.userId) return NextResponse.json({ error: 'A user is required.' }, { status: 400 });
  await db.delete(documentShare).where(and(eq(documentShare.documentId, record.id), eq(documentShare.userId, body.userId)));
  await recordAuditLog({ actorId: session.user.id, organizationId: record.organizationId, action: 'document.unshared', resourceType: 'document', resourceId: record.id, metadata: { userId: body.userId } });
  return NextResponse.json({ success: true });
}
