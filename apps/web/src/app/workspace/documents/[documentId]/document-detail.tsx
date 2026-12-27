'use client';

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  IconArrowLeft,
  IconCheck,
  IconClock,
  IconDownload,
  IconFile,
  IconFileText,
  IconHistory,
  IconLoader2,
  IconRefresh,
  IconUpload,
} from '@tabler/icons-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

type DocumentRecord = {
  id: string; organizationId: string; organizationName: string;
  folderId: string | null; folderName: string | null; name: string;
  mimeType: string | null; size: number; checksum: string | null;
  status: 'active' | 'archived' | 'deleted'; uploadedById: string;
  uploaderName: string; uploaderEmail: string;
  createdAt: string; updatedAt: string;
};
type Version = {
  id: string; version: number; name: string; mimeType: string | null;
  size: number; checksum: string | null; createdAt: string;
  createdById: string; creatorName: string; isCurrent: boolean;
};
type Activity = {
  id: string; action: string; metadata: Record<string, unknown> | null;
  createdAt: string; actorName: string | null;
};
type Payload = { document: DocumentRecord; versions: Version[]; activity: Activity[] };

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 ** 3) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return (bytes / (1024 ** 3)).toFixed(2) + ' GB';
}
function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}
function actionLabel(action: string) {
  const labels: Record<string, string> = {
    'document.uploaded': 'Uploaded document',
    'document.downloaded': 'Downloaded document',
    'document.archived': 'Archived document',
    'document.unarchived': 'Restored document',
    'document.deleted': 'Moved document to trash',
    'document.restored': 'Restored document from trash',
    'document.version.created': 'Uploaded a new version',
    'document.version.restored': 'Restored an earlier version',
  };
  return labels[action] ?? action.replaceAll('.', ' ');
}

export function DocumentDetail({ documentId, canManage }: { documentId: string; canManage: boolean }) {
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/documents/${documentId}`, { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not load document.');
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load document.');
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    // Keep the detail view synchronized with its server resource.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function uploadVersion(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setNotice('');
    try {
      const form = new FormData();
      form.set('file', file);
      const response = await fetch(`/api/documents/${documentId}/versions`, { method: 'POST', body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not upload version.');
      setNotice('New version uploaded.');
      await load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not upload version.');
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  }

  async function restoreVersion(version: Version) {
    if (!window.confirm(`Restore version ${version.version}? The current file will remain available in version history.`)) return;
    setBusy(true);
    setNotice('');
    try {
      const response = await fetch(`/api/documents/${documentId}/versions/${version.id}/restore`, { method: 'POST' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not restore version.');
      setNotice(`Version ${version.version} is now the current document.`);
      await load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not restore version.');
    } finally {
      setBusy(false);
    }
  }

  if (loading && !data) return <div className='mx-auto flex min-h-96 max-w-6xl items-center justify-center gap-2 text-sm text-muted-foreground'><IconLoader2 className='size-5 animate-spin' /> Loading document…</div>;
  if (error && !data) return <div className='mx-auto max-w-6xl p-6'><p role='alert' className='mb-3 text-sm text-destructive'>{error}</p><Button onClick={() => void load()}>Retry</Button></div>;
  if (!data) return null;

  const doc = data.document;
  const isPreviewable = doc.status === 'active' && (doc.mimeType === 'application/pdf' || doc.mimeType?.startsWith('image/'));
  const previewUrl = `/api/documents/${documentId}/download?disposition=inline`;

  return (
    <main className='mx-auto w-full max-w-[1500px] space-y-6 p-4 md:p-6 lg:p-8'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='min-w-0'>
          <Link href='/workspace/documents' className='mb-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground'><IconArrowLeft className='size-4' /> Back to documents</Link>
          <div className='flex flex-wrap items-center gap-2'>
            <h1 className='max-w-3xl break-words text-2xl font-semibold tracking-tight md:text-3xl'>{doc.name}</h1>
            <Badge variant={doc.status === 'active' ? 'default' : 'secondary'} className='capitalize'>{doc.status}</Badge>
          </div>
          <p className='mt-1 text-sm text-muted-foreground'>{doc.organizationName}{doc.folderName ? ` · ${doc.folderName}` : ''}</p>
        </div>
        <div className='flex flex-wrap gap-2'>
          <Button variant='outline' onClick={() => void load()} disabled={loading}><IconRefresh data-icon='inline-start' /> Refresh</Button>
          {doc.status === 'active' && <a href={`/api/documents/${documentId}/download`} className='inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90'><IconDownload className='size-4' /> Download</a>}
          {canManage && doc.status === 'active' && <>
            <Button variant='outline' onClick={() => fileRef.current?.click()} disabled={busy}><IconUpload data-icon='inline-start' /> Upload new version</Button>
            <input ref={fileRef} type='file' accept='.pdf,.jpg,.jpeg,.png,.webp,.csv' className='hidden' onChange={uploadVersion} />
          </>}
        </div>
      </div>

      {notice && <p role='status' className='text-sm text-muted-foreground'>{notice}</p>}
      {error && <p role='alert' className='text-sm text-destructive'>{error}</p>}

      <div className='grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]'>
        <div className='space-y-6'>
          <Card>
            <CardHeader><CardTitle className='text-base'>Preview</CardTitle><CardDescription>File content</CardDescription></CardHeader>
            <CardContent>
              {isPreviewable ? <div className='overflow-hidden rounded-lg border bg-muted/20'>
                {doc.mimeType?.startsWith('image/') ? <Image src={previewUrl} alt={doc.name} width={1600} height={1200} unoptimized className='mx-auto max-h-[760px] w-auto max-w-full object-contain' /> : <iframe src={previewUrl} title={doc.name} className='h-[min(75vh,900px)] w-full bg-background' />}
              </div> : <div className='flex min-h-56 flex-col items-center justify-center rounded-lg border border-dashed text-center'>
                <IconFileText className='size-10 text-muted-foreground' />
                <p className='mt-3 font-medium'>Preview unavailable</p>
                <p className='mt-1 text-sm text-muted-foreground'>Download this file to view its contents.</p>
                {doc.status === 'active' && <a href={`/api/documents/${documentId}/download`} className='mt-4 inline-flex h-9 items-center justify-center gap-2 rounded-md border bg-background px-4 text-sm font-medium hover:bg-muted'><IconDownload className='size-4' /> Download file</a>}
              </div>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><div className='flex items-center gap-2'><IconHistory className='size-5 text-muted-foreground' /><CardTitle className='text-base'>Version history</CardTitle></div><CardDescription>{data.versions.length} saved {data.versions.length === 1 ? 'version' : 'versions'}</CardDescription></CardHeader>
            <CardContent className='space-y-0'>
              {data.versions.length ? data.versions.map((version, index) => <div key={version.id}>
                {index > 0 && <Separator className='my-4' />}
                <div className='flex flex-wrap items-center justify-between gap-3'>
                  <div className='flex min-w-0 items-start gap-3'>
                    <span className='flex size-9 shrink-0 items-center justify-center rounded-md bg-muted'><IconFile className='size-4 text-muted-foreground' /></span>
                    <div className='min-w-0'>
                      <div className='flex flex-wrap items-center gap-2'><p className='font-medium'>Version {version.version}</p>{version.isCurrent && <Badge variant='secondary'><IconCheck className='mr-1 size-3' /> Current</Badge>}</div>
                      <p className='max-w-xl truncate text-sm text-muted-foreground'>{version.name}</p>
                      <p className='mt-1 text-xs text-muted-foreground'>{formatSize(version.size)} · {formatDate(version.createdAt)} · {version.creatorName}</p>
                    </div>
                  </div>
                  {canManage && !version.isCurrent && <Button size='sm' variant='outline' disabled={busy || doc.status === 'deleted'} onClick={() => void restoreVersion(version)}><IconRefresh data-icon='inline-start' /> Restore</Button>}
                </div>
              </div>) : <p className='py-6 text-center text-sm text-muted-foreground'>No version history available.</p>}
            </CardContent>
          </Card>
        </div>

        <aside className='space-y-6'>
          <Card>
            <CardHeader><CardTitle className='text-base'>File details</CardTitle></CardHeader>
            <CardContent className='space-y-4 text-sm'>
              <div><p className='text-muted-foreground'>File type</p><p className='mt-1 font-medium'>{doc.mimeType ?? 'Unknown'}</p></div>
              <div><p className='text-muted-foreground'>File size</p><p className='mt-1 font-medium'>{formatSize(doc.size)}</p></div>
              <div><p className='text-muted-foreground'>Uploaded by</p><p className='mt-1 font-medium'>{doc.uploaderName}</p><p className='text-xs text-muted-foreground'>{doc.uploaderEmail}</p></div>
              <div><p className='text-muted-foreground'>Uploaded</p><p className='mt-1 font-medium'>{formatDate(doc.createdAt)}</p></div>
              <div><p className='text-muted-foreground'>Last modified</p><p className='mt-1 font-medium'>{formatDate(doc.updatedAt)}</p></div>
              <div><p className='text-muted-foreground'>Checksum (SHA-256)</p><p className='mt-1 break-all font-mono text-xs'>{doc.checksum ?? 'Not available'}</p></div>
              <div><p className='text-muted-foreground'>Document ID</p><p className='mt-1 break-all font-mono text-xs'>{doc.id}</p></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><div className='flex items-center gap-2'><IconClock className='size-5 text-muted-foreground' /><CardTitle className='text-base'>Activity</CardTitle></div><CardDescription>Recent document events</CardDescription></CardHeader>
            <CardContent className='space-y-4'>
              {data.activity.length ? data.activity.map((item) => <div key={item.id} className='flex gap-3'>
                <span className='mt-1 size-2 shrink-0 rounded-full bg-muted-foreground/60' />
                <div className='min-w-0'><p className='text-sm font-medium'>{actionLabel(item.action)}</p><p className='text-xs text-muted-foreground'>{item.actorName ?? 'System'} · {formatDate(item.createdAt)}</p></div>
              </div>) : <p className='text-sm text-muted-foreground'>No activity recorded yet.</p>}
            </CardContent>
          </Card>
        </aside>
      </div>
    </main>
  );
}
