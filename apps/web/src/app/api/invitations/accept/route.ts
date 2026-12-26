import { createHash, randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { organizationInvitation, organizationMember } from '@/utils/db/schema';
import { recordAuditLog } from '@/utils/audit';

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Sign in to accept this invitation.' }, { status: 401 });
  if (!session.user.emailVerified) return NextResponse.json({ error: 'Verify your email before accepting an invitation.' }, { status: 403 });
  const body: unknown = await request.json().catch(() => null);
  const token = typeof body === 'object' && body !== null && 'token' in body && typeof body.token === 'string' ? body.token : '';
  if (token.length < 32 || token.length > 256) return NextResponse.json({ error: 'Invalid invitation link.' }, { status: 400 });
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const [invitation] = await db.select().from(organizationInvitation).where(and(eq(organizationInvitation.tokenHash, tokenHash), isNull(organizationInvitation.acceptedAt), isNull(organizationInvitation.revokedAt), gt(organizationInvitation.expiresAt, new Date()))).limit(1);
  if (!invitation) return NextResponse.json({ error: 'This invitation is invalid, expired, or has already been used.' }, { status: 404 });
  if (invitation.email.toLowerCase() !== session.user.email.toLowerCase()) return NextResponse.json({ error: `Sign in with ${invitation.email} to accept this invitation.` }, { status: 403 });
  const [existing] = await db.select({ id: organizationMember.id }).from(organizationMember).where(and(eq(organizationMember.organizationId, invitation.organizationId), eq(organizationMember.userId, session.user.id))).limit(1);
  if (existing) return NextResponse.json({ error: 'You are already a member of this organization.' }, { status: 409 });
  await db.transaction(async (tx) => {
    await tx.insert(organizationMember).values({ id: randomUUID(), organizationId: invitation.organizationId, userId: session.user.id, role: invitation.role === 'owner' ? 'member' : invitation.role });
    await tx.update(organizationInvitation).set({ acceptedAt: new Date() }).where(and(eq(organizationInvitation.id, invitation.id), isNull(organizationInvitation.acceptedAt), isNull(organizationInvitation.revokedAt)));
  });
  await recordAuditLog({ actorId: session.user.id, organizationId: invitation.organizationId, action: 'organization.invitation.accepted', resourceType: 'organization_invitation', resourceId: invitation.id });
  return NextResponse.json({ success: true, organizationId: invitation.organizationId });
}
