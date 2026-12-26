import { NextResponse } from 'next/server';
import { and, eq, isNull } from 'drizzle-orm';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { organizationInvitation } from '@/utils/db/schema';
import { getOrganizationMembership } from '@/utils/organizations/access';
import { recordAuditLog } from '@/utils/audit';

export async function DELETE(_request: Request, { params }: { params: Promise<{ organizationId: string; invitationId: string }> }) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { organizationId, invitationId } = await params;
  const membership = await getOrganizationMembership(session.user.id, organizationId);
  if (!membership || !['owner', 'admin'].includes(membership.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const [invitation] = await db.select({ id: organizationInvitation.id }).from(organizationInvitation).where(and(eq(organizationInvitation.id, invitationId), eq(organizationInvitation.organizationId, organizationId), isNull(organizationInvitation.acceptedAt), isNull(organizationInvitation.revokedAt))).limit(1);
  if (!invitation) return NextResponse.json({ error: 'Pending invitation not found.' }, { status: 404 });
  await db.update(organizationInvitation).set({ revokedAt: new Date() }).where(eq(organizationInvitation.id, invitationId));
  await recordAuditLog({ actorId: session.user.id, organizationId, action: 'organization.invitation.revoked', resourceType: 'organization_invitation', resourceId: invitationId });
  return NextResponse.json({ success: true });
}
