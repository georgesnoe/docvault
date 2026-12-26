import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { document } from '@/utils/db/schema';
import { getOrganizationMembership } from '@/utils/organizations/access';
import { recordAuditLog } from '@/utils/audit';
type RouteContext = { params: Promise<{ documentId: string }> };
export async function POST(_request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { documentId } = await params;
  const [record] = await db
    .select()
    .from(document)
    .where(eq(document.id, documentId))
    .limit(1);
  const membership = record
    ? await getOrganizationMembership(session.user.id, record.organizationId)
    : null;
  if (!record || !membership)
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  if (membership.role !== 'owner' && membership.role !== 'admin')
    return NextResponse.json(
      { error: 'Insufficient permissions' },
      { status: 403 },
    );
  if (record.status !== 'deleted')
    return NextResponse.json(
      { error: 'Only deleted documents can be restored.' },
      { status: 409 },
    );
  await db
    .update(document)
    .set({ status: 'active', updatedAt: new Date() })
    .where(eq(document.id, documentId));
  await recordAuditLog({
    actorId: session.user.id,
    organizationId: record.organizationId,
    action: 'document.restored',
    resourceType: 'document',
    resourceId: documentId,
  });
  return NextResponse.json({ success: true, status: 'active' });
}
