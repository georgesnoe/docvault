import { and, eq } from 'drizzle-orm';
import { db } from '@/utils/db/config';
import { documentShare, organizationMember } from '@/utils/db/schema';

type DocumentAccessRecord = {
  id: string;
  organizationId: string;
  accessLevel: 'organization' | 'restricted';
  uploadedById: string;
};

export async function getDocumentPermission(userId: string, record: DocumentAccessRecord) {
  const [membership] = await db.select().from(organizationMember).where(and(
    eq(organizationMember.userId, userId),
    eq(organizationMember.organizationId, record.organizationId),
  )).limit(1);
  if (!membership) return null;

  const isManager = membership.role === 'owner' || membership.role === 'admin';
  if (isManager || record.uploadedById === userId) {
    return { membership, permission: 'manager' as const, canManage: true };
  }
  if (record.accessLevel === 'organization') {
    return { membership, permission: 'viewer' as const, canManage: false };
  }

  const [share] = await db.select({ permission: documentShare.permission })
    .from(documentShare)
    .where(and(eq(documentShare.documentId, record.id), eq(documentShare.userId, userId)))
    .limit(1);
  return share ? { membership, permission: share.permission, canManage: false } : null;
}
