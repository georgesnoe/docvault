import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { organization, organizationInvitation, organizationMember, user } from '@/utils/db/schema';
import { getOrganizationMembership } from '@/utils/organizations/access';
import { sendEmail } from '@/utils/email';
import { env } from '@/utils/env';
import { recordAuditLog } from '@/utils/audit';

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);
}

export async function GET(_request: Request, { params }: { params: Promise<{ organizationId: string }> }) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { organizationId } = await params;
  const membership = await getOrganizationMembership(session.user.id, organizationId);
  if (!membership || !['owner', 'admin'].includes(membership.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const rows = await db.select({ id: organizationInvitation.id, email: organizationInvitation.email, role: organizationInvitation.role, expiresAt: organizationInvitation.expiresAt, acceptedAt: organizationInvitation.acceptedAt, revokedAt: organizationInvitation.revokedAt, createdAt: organizationInvitation.createdAt, invitedBy: user.name })
    .from(organizationInvitation).leftJoin(user, eq(user.id, organizationInvitation.invitedById))
    .where(eq(organizationInvitation.organizationId, organizationId)).orderBy(organizationInvitation.createdAt);
  const now = Date.now();
  const invitations = rows.map((row) => ({
    ...row,
    expired: row.expiresAt.getTime() <= now,
  }));
  return NextResponse.json({ invitations });
}

export async function POST(request: Request, { params }: { params: Promise<{ organizationId: string }> }) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!session.user.emailVerified) return NextResponse.json({ error: 'Verify your email before inviting members.' }, { status: 403 });
  const { organizationId } = await params;
  const membership = await getOrganizationMembership(session.user.id, organizationId);
  if (!membership || !['owner', 'admin'].includes(membership.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const body: unknown = await request.json().catch(() => null);
  const email = typeof body === 'object' && body !== null && 'email' in body && typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const role = typeof body === 'object' && body !== null && 'role' in body && body.role === 'admin' ? 'admin' : 'member';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  if (role === 'admin' && membership.role !== 'owner') return NextResponse.json({ error: 'Only the organization owner can invite administrators.' }, { status: 403 });
  const [org] = await db.select({ name: organization.name }).from(organization).where(eq(organization.id, organizationId)).limit(1);
  if (!org) return NextResponse.json({ error: 'Organization not found.' }, { status: 404 });
  const [existingUser] = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
  if (existingUser) {
    const [existingMember] = await db.select({ id: organizationMember.id }).from(organizationMember).where(and(eq(organizationMember.organizationId, organizationId), eq(organizationMember.userId, existingUser.id))).limit(1);
    if (existingMember) return NextResponse.json({ error: 'This person is already a member.' }, { status: 409 });
  }
  const now = new Date();
  const [pending] = await db.select({ id: organizationInvitation.id }).from(organizationInvitation).where(and(eq(organizationInvitation.organizationId, organizationId), eq(organizationInvitation.email, email), isNull(organizationInvitation.acceptedAt), isNull(organizationInvitation.revokedAt), gt(organizationInvitation.expiresAt, now))).limit(1);
  if (pending) return NextResponse.json({ error: 'An active invitation already exists for this email.' }, { status: 409 });
  const token = randomBytes(32).toString('base64url');
  const id = randomUUID();
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  await db.insert(organizationInvitation).values({ id, organizationId, email, role, tokenHash: createHash('sha256').update(token).digest('hex'), invitedById: session.user.id, expiresAt });
  const acceptUrl = new URL(`/invitations/accept?token=${encodeURIComponent(token)}`, env.authUrl()).toString();
  try {
    await sendEmail({ to: email, subject: `Invitation to join ${org.name} on DocVault`, html: `<p>You have been invited to join <strong>${escapeHtml(org.name)}</strong> on DocVault as a ${role}.</p><p><a href="${acceptUrl}">Accept invitation</a></p><p>This invitation expires in 7 days. If you were not expecting it, you can ignore this email.</p>` });
  } catch (error) {
    await db.delete(organizationInvitation).where(eq(organizationInvitation.id, id));
    console.error('Failed to send organization invitation email:', error);
    return NextResponse.json({ error: 'The invitation could not be emailed. Check the email delivery configuration and try again.' }, { status: 502 });
  }
  await recordAuditLog({ actorId: session.user.id, organizationId, action: 'organization.invitation.created', resourceType: 'organization_invitation', resourceId: id, metadata: { email, role } });
  return NextResponse.json({ id, email, role, expiresAt }, { status: 201 });
}
