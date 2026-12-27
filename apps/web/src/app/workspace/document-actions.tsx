'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  IconArchive,
  IconDots,
  IconDownload,
  IconHistory,
  IconRefresh,
  IconTrash,
  IconUpload,
} from '@tabler/icons-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type Version = {
  id: string;
  version: number;
  name: string;
  size: number;
  checksum: string | null;
  createdAt: string;
  isCurrent: boolean;
};

export function DocumentActions({
  documentId,
  status,
  canManage,
}: {
  documentId: string;
  status: 'active' | 'archived' | 'deleted';
  canManage: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [versions, setVersions] = useState<Version[]>([]);
  const [message, setMessage] = useState('');

  async function request(url: string, init?: Parameters<typeof fetch>[1]) {
    const response = await fetch(url, init);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? 'The action failed.');
    return result;
  }
  async function action(run: () => Promise<void>) {
    setBusy(true);
    setMessage('');
    try {
      await run();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The action failed.');
    } finally {
      setBusy(false);
    }
  }
  const changeStatus = (next: 'active' | 'archived') =>
    action(async () => {
      await request(`/api/documents/${documentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next }),
      });
      router.refresh();
    });
  const deleteDocument = () =>
    action(async () => {
      if (
        !window.confirm(
          'Move this document to Deleted? It can be restored later.',
        )
      )
        return;
      await request(`/api/documents/${documentId}`, { method: 'DELETE' });
      router.refresh();
    });
  const restoreDocument = () =>
    action(async () => {
      await request(`/api/documents/${documentId}/restore`, { method: 'POST' });
      router.refresh();
    });
  const permanentlyDelete = () =>
    action(async () => {
      if (
        !window.confirm(
          'Permanently delete this document and every stored version? This cannot be undone.',
        )
      )
        return;
      await request(`/api/documents/${documentId}/permanent`, {
        method: 'DELETE',
      });
      router.refresh();
    });
  const loadVersions = () =>
    action(async () => {
      const result = await request(`/api/documents/${documentId}/versions`);
      setVersions(result.versions);
      setShowVersions(true);
    });
  async function uploadVersion(file?: File) {
    if (!file) return;
    await action(async () => {
      const data = new FormData();
      data.set('file', file);
      await request(`/api/documents/${documentId}/versions`, {
        method: 'POST',
        body: data,
      });
      setMessage('New version uploaded.');
      router.refresh();
      if (showVersions) {
        const result = await request(`/api/documents/${documentId}/versions`);
        setVersions(result.versions);
      }
    });
    if (inputRef.current) inputRef.current.value = '';
  }
  const restoreVersion = (versionId: string) =>
    action(async () => {
      if (!window.confirm('Restore this version as the current document?'))
        return;
      await request(
        `/api/documents/${documentId}/versions/${versionId}/restore`,
        { method: 'POST' },
      );
      const result = await request(`/api/documents/${documentId}/versions`);
      setVersions(result.versions);
      router.refresh();
    });

  return (
    <div className='flex items-center justify-end gap-2'>
      {status === 'active' && (
        <a
          className={buttonVariants({ variant: 'ghost', size: 'icon' })}
          href={`/api/documents/${documentId}/download`}
          aria-label='Download document'
          title='Download'
        >
          <IconDownload />
        </a>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant='ghost'
              size='icon'
              disabled={busy}
              aria-label='Document actions'
            >
              <IconDots />
            </Button>
          }
        />
        <DropdownMenuContent align='end'>
          {canManage && status === 'active' && (
            <DropdownMenuItem onSelect={() => void loadVersions()}>
              <IconHistory />
              Version history
            </DropdownMenuItem>
          )}
          {canManage && status === 'active' && (
            <DropdownMenuItem onSelect={() => inputRef.current?.click()}>
              <IconUpload />
              Upload new version
            </DropdownMenuItem>
          )}
          {canManage && status !== 'deleted' && (
            <DropdownMenuItem
              onSelect={() =>
                void changeStatus(status === 'archived' ? 'active' : 'archived')
              }
            >
              <IconArchive />
              {status === 'archived' ? 'Unarchive' : 'Archive'}
            </DropdownMenuItem>
          )}
          {canManage && status === 'deleted' && (
            <>
              <DropdownMenuItem onSelect={() => void restoreDocument()}>
                <IconRefresh />
                Restore
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant='destructive'
                onSelect={() => void permanentlyDelete()}
              >
                <IconTrash />
                Permanently delete
              </DropdownMenuItem>
            </>
          )}
          {canManage && status !== 'deleted' && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant='destructive'
                onSelect={() => void deleteDocument()}
              >
                <IconTrash />
                Move to deleted
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <input
        ref={inputRef}
        type='file'
        accept='.pdf,.jpg,.jpeg,.png,.webp,.csv'
        className='hidden'
        disabled={busy}
        onChange={(event) => void uploadVersion(event.target.files?.[0])}
      />
      {message && (
        <span
          role='status'
          className='sr-only'
        >
          {message}
        </span>
      )}
      <Dialog
        open={showVersions}
        onOpenChange={setShowVersions}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Version history</DialogTitle>
            <DialogDescription>
              Review previous uploads and restore a version when needed.
            </DialogDescription>
          </DialogHeader>
          <div className='max-h-80 divide-y overflow-y-auto'>
            {versions.length ? (
              versions.map((version) => (
                <div
                  key={version.id}
                  className='flex flex-wrap items-center justify-between gap-3 py-3 text-sm'
                >
                  <div>
                    <p className='font-medium'>
                      Version {version.version} · {version.name}
                    </p>
                    <p className='text-xs text-muted-foreground'>
                      {version.size.toLocaleString()} bytes ·{' '}
                      {new Date(version.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className='flex items-center gap-2'>
                    {version.isCurrent ? (
                      <Badge>Current</Badge>
                    ) : (
                      canManage && (
                        <Button
                          size='sm'
                          variant='outline'
                          disabled={busy}
                          onClick={() => void restoreVersion(version.id)}
                        >
                          Restore
                        </Button>
                      )
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className='py-6 text-sm text-muted-foreground'>
                No versions found.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant='outline'
              onClick={() => setShowVersions(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
