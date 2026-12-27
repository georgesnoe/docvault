import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { recordAuditLog } from '@/utils/audit';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { document } from '@/utils/db/schema';
import { downloadObject } from '@/utils/storage';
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
  )
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  let bytes: Uint8Array;
  try {
    bytes = await downloadObject(record.storageKey);
  } catch {
    return NextResponse.json(
      { error: 'File content is unavailable.' },
      { status: 404 },
    );
  }
  const disposition =
    new URL(_request.url).searchParams.get('disposition') === 'inline'
      ? 'inline'
      : 'attachment';
  await recordAuditLog({
    actorId: session.user.id,
    organizationId: record.organizationId,
    action: 'document.downloaded',
    resourceType: 'document',
    resourceId: record.id,
  }); // eslint-disable-next-line no-useless-escape
  const safeName = record.name.replace(/[\r\n\"]/g, '_');
  return new Response(Uint8Array.from(bytes).buffer, {
    headers: {
      'Content-Type': record.mimeType ?? 'application/octet-stream',
      'Content-Length': String(bytes.byteLength),
      'Content-Disposition': `${disposition}; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(record.name)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
