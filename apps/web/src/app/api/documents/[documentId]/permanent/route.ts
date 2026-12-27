import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { document, documentVersion } from '@/utils/db/schema';
import { getOrganizationMembership } from '@/utils/organizations/access';
import { recordAuditLog } from '@/utils/audit';
import { removeObjects } from '@/utils/storage';

export const runtime = 'nodejs';
type RouteContext = { params: Promise<{ documentId: string }> };

export async function DELETE(_request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { documentId } = await params;
  const [record] = await db
    .select()
    .from(document)
    .where(eq(document.id, documentId))
    .limit(1);

  const membership = record
    ? await getOrganizationMembership(session.user.id, record.organizationId)
    : null;

  if (!record || !membership) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }
  if (membership.role !== 'owner' && membership.role !== 'admin') {
    return NextResponse.json(
      { error: 'Insufficient permissions' },
      { status: 403 },
    );
  }
  if (record.status !== 'deleted') {
    return NextResponse.json(
      { error: 'Move the document to Deleted before permanently deleting it.' },
      { status: 409 },
    );
  }

  const versions = await db
    .select({ storageKey: documentVersion.storageKey })
    .from(documentVersion)
    .where(eq(documentVersion.documentId, documentId));

  try {
    // Remove every stored version, not just the current object.
    await removeObjects([
      record.storageKey,
      ...versions.map((version) => version.storageKey),
    ]);
  } catch {
    return NextResponse.json(
      {
        error:
          'File content could not be removed. The document record was kept.',
      },
      { status: 502 },
    );
  }

  await db.delete(document).where(eq(document.id, documentId));
  await recordAuditLog({
    actorId: session.user.id,
    organizationId: record.organizationId,
    action: 'document.permanently_deleted',
    resourceType: 'document',
    resourceId: documentId,
    metadata: { name: record.name, versions: versions.length },
  });

  return NextResponse.json({ success: true });
}
