import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { document } from '@/utils/db/schema';
import { getOrganizationMembership } from '@/utils/organizations/access';
import { recordAuditLog } from '@/utils/audit';
type RouteContext = { params: Promise<{ documentId: string }> };
async function access(userId: string, documentId: string) {
  const [record] = await db
    .select()
    .from(document)
    .where(eq(document.id, documentId))
    .limit(1);
  if (!record) return null;
  const membership = await getOrganizationMembership(
    userId,
    record.organizationId,
  );
  return membership ? { record, membership } : null;
}
export async function PATCH(request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { documentId } = await params;
  const found = await access(session.user.id, documentId);
  if (!found)
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  if (found.membership.role !== 'owner' && found.membership.role !== 'admin')
    return NextResponse.json(
      { error: 'Insufficient permissions' },
      { status: 403 },
    );
  const body: unknown = await request.json().catch(() => null);
  const status =
    typeof body === 'object' && body !== null && 'status' in body
      ? body.status
      : null;
  if (status !== 'active' && status !== 'archived')
    return NextResponse.json(
      { error: 'Status must be active or archived.' },
      { status: 400 },
    );
  if (found.record.status === 'deleted')
    return NextResponse.json(
      { error: 'Restore the document before changing its status.' },
      { status: 409 },
    );
  await db
    .update(document)
    .set({ status, updatedAt: new Date() })
    .where(eq(document.id, documentId));
  await recordAuditLog({
    actorId: session.user.id,
    organizationId: found.record.organizationId,
    action: status === 'archived' ? 'document.archived' : 'document.unarchived',
    resourceType: 'document',
    resourceId: documentId,
  });
  return NextResponse.json({ success: true, status });
}
export async function DELETE(_request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { documentId } = await params;
  const found = await access(session.user.id, documentId);
  if (!found)
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  if (found.membership.role !== 'owner' && found.membership.role !== 'admin')
    return NextResponse.json(
      { error: 'Insufficient permissions' },
      { status: 403 },
    );
  if (found.record.status === 'deleted')
    return NextResponse.json({ success: true });
  await db
    .update(document)
    .set({ status: 'deleted', updatedAt: new Date() })
    .where(eq(document.id, documentId));
  await recordAuditLog({
    actorId: session.user.id,
    organizationId: found.record.organizationId,
    action: 'document.deleted',
    resourceType: 'document',
    resourceId: documentId,
  });
  return NextResponse.json({ success: true, status: 'deleted' });
}
