export interface AuditLogInput {
  actorId?: string | null;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export type DocumentStatus = 'active' | 'archived' | 'deleted';

export interface DocumentSummary {
  id: string;
  name: string;
  mimeType: string | null;
  size: number;
  folderId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateFolderInput {
  name: string;
  parentId?: string | null;
}
