import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { recordAuditLog } from '@/utils/audit';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { document } from '@/utils/db/schema';
import { env } from '@/utils/env';
import { getOrganizationMembership } from '@/utils/organizations/access';

export const runtime = 'nodejs';

type RouteContext = { params: Promise<{ documentId: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { documentId } = await params;

  const [record] = await db
    .select()
    .from(document)
    .where(and(eq(document.id, documentId), eq(document.status, 'active')))
    .limit(1);
  if (
    !record ||
    !(await getOrganizationMembership(session.user.id, record.organizationId))
  ) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  const root = path.resolve(env.storageDir());
  const filePath = path.resolve(root, record.storageKey);
  if (!filePath.startsWith(root + path.sep))
    return NextResponse.json({ error: 'Invalid storage key' }, { status: 500 });

  let bytes: Buffer;
  try {
    bytes = await readFile(filePath);
  } catch {
    return NextResponse.json(
      { error: 'File content is unavailable.' },
      { status: 404 },
    );
  }

  await recordAuditLog({
    actorId: session.user.id,
    organizationId: record.organizationId,
    action: 'document.downloaded',
    resourceType: 'document',
    resourceId: record.id,
  });

  const safeName = record.name.replace(/[\r\n"]/g, '_');
  const body = Uint8Array.from(bytes).buffer;
  return new Response(body, {
    headers: {
      'Content-Type': record.mimeType ?? 'application/octet-stream',
      'Content-Length': String(bytes.byteLength),
      'Content-Disposition': `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(record.name)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
