import { createHash, randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { desc, eq, max } from 'drizzle-orm';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { document, documentVersion } from '@/utils/db/schema';
import { getOrganizationMembership } from '@/utils/organizations/access';
import { recordAuditLog } from '@/utils/audit';
import {
  uploadObject,
  removeObject,
  SUPPORTED_DOCUMENT_MIME_TYPES,
} from '@/utils/storage';
export const runtime = 'nodejs';
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
type RouteContext = { params: Promise<{ documentId: string }> };
export async function GET(_request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { documentId } = await params;
  const [record] = await db
    .select()
    .from(document)
    .where(eq(document.id, documentId))
    .limit(1);
  if (
    !record ||
    record.status === 'deleted' ||
    !(await getOrganizationMembership(session.user.id, record.organizationId))
  )
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  const versions = await db
    .select()
    .from(documentVersion)
    .where(eq(documentVersion.documentId, documentId))
    .orderBy(desc(documentVersion.version));
  return NextResponse.json({
    versions: versions.map(({ storageKey, ...version }) => ({
      ...version,
      isCurrent: storageKey === record.storageKey,
    })),
  });
}
export async function POST(request: Request, { params }: RouteContext) {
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
  if (!record || !membership || record.status !== 'active')
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  if (membership.role !== 'owner' && membership.role !== 'admin')
    return NextResponse.json(
      { error: 'Insufficient permissions' },
      { status: 403 },
    );
  const file = (await request.formData()).get('file');
  if (!(file instanceof File))
    return NextResponse.json({ error: 'A file is required.' }, { status: 400 });
  if (file.size < 1 || file.size > MAX_UPLOAD_BYTES)
    return NextResponse.json(
      { error: 'File size must be between 1 byte and 25 MB.' },
      { status: 413 },
    );
  const mimeType = file.type || 'application/octet-stream';
  if (!SUPPORTED_DOCUMENT_MIME_TYPES.has(mimeType))
    return NextResponse.json(
      {
        error: 'Unsupported file type. Allowed: PDF, JPEG, PNG, WebP and CSV.',
      },
      { status: 415 },
    );
  const [latest] = await db
    .select({ version: max(documentVersion.version) })
    .from(documentVersion)
    .where(eq(documentVersion.documentId, documentId));
  const versionNumber = (latest?.version ?? 0) + 1;
  const versionId = randomUUID();
  const storageKey = `${record.organizationId}/${documentId}/versions/${versionId}`;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const checksum = createHash('sha256').update(bytes).digest('hex');
  await uploadObject(storageKey, bytes, mimeType);
  try {
    await db.transaction(async (tx) => {
      await tx.insert(documentVersion).values({
        id: versionId,
        documentId,
        version: versionNumber,
        name: file.name.slice(0, 255),
        mimeType,
        storageKey,
        size: bytes.byteLength,
        checksum,
        createdById: session.user.id,
      });
      await tx
        .update(document)
        .set({
          storageKey,
          size: bytes.byteLength,
          checksum,
          mimeType,
          name: file.name.slice(0, 255),
          updatedAt: new Date(),
        })
        .where(eq(document.id, documentId));
    });
  } catch (error) {
    await removeObject(storageKey).catch(() => undefined);
    throw error;
  }
  await recordAuditLog({
    actorId: session.user.id,
    organizationId: record.organizationId,
    action: 'document.version.created',
    resourceType: 'document',
    resourceId: documentId,
    metadata: {
      version: versionNumber,
      name: file.name,
      mimeType,
      size: bytes.byteLength,
    },
  });
  return NextResponse.json(
    {
      version: {
        id: versionId,
        version: versionNumber,
        size: bytes.byteLength,
        checksum,
        createdAt: new Date().toISOString(),
        isCurrent: true,
      },
    },
    { status: 201 },
  );
}
