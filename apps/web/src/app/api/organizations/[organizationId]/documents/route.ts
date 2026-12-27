import { createHash, randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { and, asc, count, desc, eq, ilike, inArray, isNull, or } from 'drizzle-orm';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { document, documentShare, documentVersion, folder } from '@/utils/db/schema';
import {
  uploadObject,
  removeObject,
  SUPPORTED_DOCUMENT_MIME_TYPES,
} from '@/utils/storage';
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
  const membership = await getOrganizationMembership(session.user.id, organizationId);
  if (!membership) {
    return NextResponse.json(
      { error: 'Organization not found' },
      { status: 404 },
    );
  }

  const url = new URL(_request.url);
  const requestedStatus = url.searchParams.get('status') ?? 'active';
  const allowedStatuses = ['active', 'archived', 'deleted'] as const;
  if (
    requestedStatus !== 'all' &&
    !allowedStatuses.includes(
      requestedStatus as (typeof allowedStatuses)[number],
    )
  ) {
    return NextResponse.json(
      { error: 'Invalid document status filter.' },
      { status: 400 },
    );
  }
  const search = (url.searchParams.get('q') ?? '').trim().slice(0, 200);
  const folderFilter = url.searchParams.get('folderId');
  const sortField = url.searchParams.get('sort') ?? 'updatedAt';
  const sortDirection =
    url.searchParams.get('direction') === 'asc' ? 'asc' : 'desc';
  const sortColumn =
    sortField === 'name'
      ? document.name
      : sortField === 'size'
        ? document.size
        : sortField === 'createdAt'
          ? document.createdAt
          : document.updatedAt;
  const parsedLimit = Number(url.searchParams.get('limit') ?? 25);
  const parsedOffset = Number(url.searchParams.get('offset') ?? 0);
  const limit = Number.isInteger(parsedLimit)
    ? Math.min(Math.max(parsedLimit, 1), 100)
    : 50;
  const offset = Number.isInteger(parsedOffset) ? Math.max(parsedOffset, 0) : 0;

  const sharedDocumentIds = membership.role === 'owner' || membership.role === 'admin'
    ? []
    : (await db.select({ documentId: documentShare.documentId }).from(documentShare).where(eq(documentShare.userId, session.user.id))).map((share) => share.documentId);
  const visibilityFilter = membership.role === 'owner' || membership.role === 'admin'
    ? undefined
    : or(
        eq(document.accessLevel, 'organization'),
        eq(document.uploadedById, session.user.id),
        ...(sharedDocumentIds.length ? [inArray(document.id, sharedDocumentIds)] : []),
      );

  const filters = [
    eq(document.organizationId, organizationId),
    ...(visibilityFilter ? [visibilityFilter] : []),
    ...(requestedStatus === 'all'
      ? []
      : [
          eq(
            document.status,
            requestedStatus as (typeof allowedStatuses)[number],
          ),
        ]),
    ...(folderFilter === null
      ? []
      : folderFilter === 'root'
        ? [isNull(document.folderId)]
        : folderFilter
          ? [eq(document.folderId, folderFilter)]
          : []),
    ...(search
      ? [
          or(
            ilike(document.name, `%${search}%`),
            ilike(document.mimeType, `%${search}%`),
          )!,
        ]
      : []),
  ];
  const whereClause = and(...filters);
  const [{ total }] = await db
    .select({ total: count() })
    .from(document)
    .where(whereClause);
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
    .where(whereClause)
    .orderBy(sortDirection === 'asc' ? asc(sortColumn) : desc(sortColumn))
    .limit(limit)
    .offset(offset);

  return NextResponse.json({ documents: rows, total, limit, offset });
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

  const mimeType = file.type || 'application/octet-stream';
  if (!SUPPORTED_DOCUMENT_MIME_TYPES.has(mimeType)) {
    return NextResponse.json(
      {
        error: 'Unsupported file type. Allowed: PDF, JPEG, PNG, WebP and CSV.',
      },
      { status: 415 },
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
  const bytes = new Uint8Array(await file.arrayBuffer());
  const checksum = createHash('sha256').update(bytes).digest('hex');

  await uploadObject(storageKey, bytes, mimeType);
  try {
    await db.transaction(async (tx) => {
      await tx.insert(document).values({
        id,
        organizationId,
        folderId,
        name: file.name.slice(0, 255),
        mimeType,
        size: bytes.byteLength,
        storageKey,
        checksum,
        uploadedById: session.user.id,
      });
      await tx.insert(documentVersion).values({
        id: randomUUID(),
        documentId: id,
        version: 1,
        name: file.name.slice(0, 255),
        mimeType,
        storageKey,
        size: bytes.byteLength,
        checksum,
        createdById: session.user.id,
      });
    });
  } catch (error) {
    await removeObject(storageKey).catch(() => undefined);
    throw error;
  }

  await recordAuditLog({
    actorId: session.user.id,
    organizationId,
    action: 'document.uploaded',
    resourceType: 'document',
    resourceId: id,
    metadata: { name: file.name, size: bytes.byteLength, mimeType },
  });

  return NextResponse.json(
    {
      document: {
        id,
        name: file.name,
        mimeType,
        size: bytes.byteLength,
        folderId,
        checksum,
      },
    },
    { status: 201 },
  );
}
