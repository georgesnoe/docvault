import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import {
  auditLog,
  document,
  documentVersion,
  folder,
  organization,
  user,
} from '@/utils/db/schema';
import { getDocumentPermission } from '@/utils/documents/access';

type RouteContext = { params: Promise<{ documentId: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { documentId } = await params;
  const [record] = await db
    .select({
      id: document.id,
      organizationId: document.organizationId,
      organizationName: organization.name,
      folderId: document.folderId,
      folderName: folder.name,
      name: document.name,
      mimeType: document.mimeType,
      size: document.size,
      checksum: document.checksum,
      status: document.status,
      accessLevel: document.accessLevel,
      storageKey: document.storageKey,
      uploadedById: document.uploadedById,
      uploaderName: user.name,
      uploaderEmail: user.email,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    })
    .from(document)
    .innerJoin(organization, eq(organization.id, document.organizationId))
    .innerJoin(user, eq(user.id, document.uploadedById))
    .leftJoin(folder, eq(folder.id, document.folderId))
    .where(eq(document.id, documentId))
    .limit(1);

  const access = record ? await getDocumentPermission(session.user.id, record) : null;
  if (!record || !access) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  const versions = await db
    .select({
      id: documentVersion.id,
      version: documentVersion.version,
      name: documentVersion.name,
      mimeType: documentVersion.mimeType,
      size: documentVersion.size,
      checksum: documentVersion.checksum,
      createdAt: documentVersion.createdAt,
      createdById: documentVersion.createdById,
      creatorName: user.name,
      isCurrent: documentVersion.storageKey,
    })
    .from(documentVersion)
    .innerJoin(user, eq(user.id, documentVersion.createdById))
    .where(eq(documentVersion.documentId, documentId))
    .orderBy(desc(documentVersion.version));

  const activity = await db
    .select({
      id: auditLog.id,
      action: auditLog.action,
      metadata: auditLog.metadata,
      createdAt: auditLog.createdAt,
      actorName: user.name,
    })
    .from(auditLog)
    .leftJoin(user, eq(user.id, auditLog.actorId))
    .where(eq(auditLog.resourceId, documentId))
    .orderBy(desc(auditLog.createdAt))
    .limit(30);

  const { storageKey, ...safeRecord } = record;
  return NextResponse.json({
    document: safeRecord,
    permission: access.permission,
    versions: versions.map(({ isCurrent, ...version }) => ({
      ...version,
      isCurrent: isCurrent === storageKey,
    })),
    activity,
  });
}
