import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { document, documentVersion } from '@/utils/db/schema';
import { getOrganizationMembership } from '@/utils/organizations/access';
import { recordAuditLog } from '@/utils/audit';
type RouteContext = {
  params: Promise<{ documentId: string; versionId: string }>;
};
export async function POST(_request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { documentId, versionId } = await params;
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
  const [version] = await db
    .select()
    .from(documentVersion)
    .where(
      and(
        eq(documentVersion.id, versionId),
        eq(documentVersion.documentId, documentId),
      ),
    )
    .limit(1);
  if (!version)
    return NextResponse.json({ error: 'Version not found' }, { status: 404 });
  await db
    .update(document)
    .set({
      storageKey: version.storageKey,
      name: version.name,
      mimeType: version.mimeType,
      size: version.size,
      checksum: version.checksum,
      status: 'active',
      updatedAt: new Date(),
    })
    .where(eq(document.id, documentId));
  await recordAuditLog({
    actorId: session.user.id,
    organizationId: record.organizationId,
    action: 'document.version.restored',
    resourceType: 'document',
    resourceId: documentId,
    metadata: { version: version.version, versionId },
  });
  return NextResponse.json({ success: true, restoredVersion: version.version });
}
