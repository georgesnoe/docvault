import { eq, and } from 'drizzle-orm';
import { db } from '@/utils/db/config';
import { organizationMember } from '@/utils/db/schema';

export async function getOrganizationMembership(
  userId: string,
  organizationId: string,
) {
  const [membership] = await db
    .select()
    .from(organizationMember)
    .where(
      and(
        eq(organizationMember.userId, userId),
        eq(organizationMember.organizationId, organizationId),
      ),
    )
    .limit(1);

  return membership ?? null;
}
