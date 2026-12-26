import crypto from 'node:crypto';
import type { AuditLogInput } from '@docvault/shared';
import { db } from './db/config';
import { auditLog } from './db/schema';

export async function recordAuditLog(
  input: AuditLogInput & { organizationId?: string | null },
): Promise<void> {
  await db.insert(auditLog).values({
    id: crypto.randomUUID(),
    actorId: input.actorId ?? null,
    organizationId: input.organizationId ?? null,
    action: input.action,
    resourceType: input.resourceType,
    resourceId: input.resourceId,
    metadata: input.metadata ?? null,
    ipAddress: input.ipAddress ?? null,
    userAgent: input.userAgent ?? null,
  });
}
