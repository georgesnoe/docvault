import { createHash, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { document, folder } from '@/utils/db/schema';
import { env } from '@/utils/env';
import { getOrganizationMembership } from '@/utils/organizations/access';
import { recordAuditLog } from '@/utils/audit';

export const runtime = 'nodejs';
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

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
    .select({
      id: document.id,
      name: document.name,
      mimeType: document.mimeType,
      size: document.size,
      folderId: document.folderId,
      status: document.status,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    })
    .from(document)
    .where(
      and(
        eq(document.organizationId, organizationId),
        eq(document.status, 'active'),
      ),
    )
    .orderBy(desc(document.updatedAt))
    .limit(100);

  return NextResponse.json({ documents: rows });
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
  if (!membership) {
    return NextResponse.json(
      { error: 'Organization not found' },
      { status: 404 },
    );
  }
  if (membership.role !== 'owner' && membership.role !== 'admin') {
    return NextResponse.json(
      { error: 'Insufficient permissions' },
      { status: 403 },
    );
  }

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > MAX_UPLOAD_BYTES + 1024 * 1024) {
    return NextResponse.json(
      { error: 'Upload exceeds the 25 MB limit.' },
      { status: 413 },
    );
  }

  const form = await request.formData();
  const file = form.get('file');
  const folderIdValue = form.get('folderId');
  const folderId =
    typeof folderIdValue === 'string' && folderIdValue ? folderIdValue : null;
  if (!(file instanceof File))
    return NextResponse.json({ error: 'A file is required.' }, { status: 400 });
  if (file.size < 1 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: 'File size must be between 1 byte and 25 MB.' },
      { status: 413 },
    );
  }

  if (folderId) {
    const [targetFolder] = await db
      .select({ id: folder.id })
      .from(folder)
      .where(
        and(eq(folder.id, folderId), eq(folder.organizationId, organizationId)),
      )
      .limit(1);
    if (!targetFolder)
      return NextResponse.json({ error: 'Folder not found.' }, { status: 404 });
  }

  const id = randomUUID();
  const storageKey = `${organizationId}/${id}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const checksum = createHash('sha256').update(bytes).digest('hex');
  const root = path.resolve(env.storageDir());
  const destination = path.resolve(root, storageKey);
  if (!destination.startsWith(root + path.sep))
    return NextResponse.json(
      { error: 'Invalid storage path.' },
      { status: 400 },
    );

  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, bytes, { flag: 'wx' });

  try {
    await db.insert(document).values({
      id,
      organizationId,
      folderId,
      name: file.name.slice(0, 255),
      mimeType: file.type || 'application/octet-stream',
      size: bytes.byteLength,
      storageKey,
      checksum,
      uploadedById: session.user.id,
    });
  } catch (error) {
    const { unlink } = await import('node:fs/promises');
    await unlink(destination).catch(() => undefined);
    throw error;
  }

  await recordAuditLog({
    actorId: session.user.id,
    organizationId,
    action: 'document.uploaded',
    resourceType: 'document',
    resourceId: id,
    metadata: { name: file.name, size: bytes.byteLength, mimeType: file.type },
  });

  return NextResponse.json(
    {
      document: {
        id,
        name: file.name,
        mimeType: file.type,
        size: bytes.byteLength,
        folderId,
        checksum,
      },
    },
    { status: 201 },
  );
}
