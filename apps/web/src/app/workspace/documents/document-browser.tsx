'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import Link from 'next/link';
import {
  IconArrowDown,
  IconArrowUp,
  IconChevronRight,
  IconFile,
  IconFileText,
  IconFolder,
  IconFolderPlus,
  IconHome,
  IconLoader2,
  IconSearch,
  IconUpload,
} from '@tabler/icons-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { DocumentActions } from '../document-actions';

type Status = 'active' | 'archived' | 'deleted';
type SortField = 'name' | 'size' | 'createdAt' | 'updatedAt';
type DocumentRow = {
  id: string;
  name: string;
  mimeType: string | null;
  size: number;
  folderId: string | null;
  status: Status;
  createdAt: string;
  updatedAt: string;
};
type FolderRow = {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
};

const PAGE_SIZE = 25;

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 * 1024 * 1024)
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
}
function fileKind(mimeType: string | null) {
  if (mimeType === 'application/pdf') return 'PDF';
  if (mimeType?.startsWith('image/')) return 'Image';
  if (mimeType === 'text/csv') return 'CSV';
  return 'File';
}

export function DocumentBrowser({
  organizationId,
  canManage,
  initialStatus,
}: {
  organizationId: string;
  canManage: boolean;
  initialStatus: string;
}) {
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [folders, setFolders] = useState<FolderRow[]>([]);
  const [total, setTotal] = useState(0);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [status, setStatus] = useState(initialStatus);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortField>('updatedAt');
  const [direction, setDirection] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [notice, setNotice] = useState('');
  const uploadRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(search.trim());
      setPage(0);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadFolders = useCallback(async () => {
    const response = await fetch(
      `/api/organizations/${organizationId}/folders`,
      { cache: 'no-store' },
    );
    const result = await response.json();
    if (!response.ok)
      throw new Error(result.error ?? 'Could not load folders.');
    setFolders(result.folders ?? []);
  }, [organizationId]);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        status,
        folderId: folderId ?? 'root',
        q: query,
        sort,
        direction,
        limit: String(PAGE_SIZE),
        offset: String(page * PAGE_SIZE),
      });
      const response = await fetch(
        `/api/organizations/${organizationId}/documents?${params}`,
        { cache: 'no-store' },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error ?? 'Could not load documents.');
      setDocuments(result.documents ?? []);
      setTotal(result.total ?? 0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load documents.',
      );
    } finally {
      setLoading(false);
    }
  }, [organizationId, status, folderId, query, sort, direction, page]);

  useEffect(() => {
    // Fetching server data is the external synchronization this effect owns.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadFolders().catch((err) =>
      setError(err instanceof Error ? err.message : 'Could not load folders.'),
    );
  }, [loadFolders]);
  useEffect(() => {
    // Fetching server data is the external synchronization this effect owns.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadDocuments();
  }, [loadDocuments]);

  const folderMap = useMemo(
    () => new Map(folders.map((item) => [item.id, item])),
    [folders],
  );
  const currentFolder = folderId ? folderMap.get(folderId) : null;
  const breadcrumbs = useMemo(() => {
    const result: FolderRow[] = [];
    let current = currentFolder;
    const seen = new Set<string>();
    while (current && !seen.has(current.id)) {
      seen.add(current.id);
      result.unshift(current);
      current = current.parentId ? folderMap.get(current.parentId) : undefined;
    }
    return result;
  }, [currentFolder, folderMap]);
  const childFolders = folders.filter((item) => item.parentId === folderId);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function navigateFolder(nextId: string | null) {
    setFolderId(nextId);
    setPage(0);
  }
  function changeSort(next: SortField) {
    if (sort === next)
      setDirection((value) => (value === 'asc' ? 'desc' : 'asc'));
    else {
      setSort(next);
      setDirection(next === 'name' ? 'asc' : 'desc');
    }
    setPage(0);
  }
  async function createFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!folderName.trim()) return;
    setBusy(true);
    setNotice('');
    try {
      const response = await fetch(
        `/api/organizations/${organizationId}/folders`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: folderName.trim(), parentId: folderId }),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error ?? 'Could not create folder.');
      setFolderName('');
      setNotice('Folder created.');
      await loadFolders();
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : 'Could not create folder.',
      );
    } finally {
      setBusy(false);
    }
  }
  async function uploadFile(file?: File) {
    if (!file) return;
    setBusy(true);
    setNotice('');
    try {
      const form = new FormData();
      form.set('file', file);
      if (folderId) form.set('folderId', folderId);
      const response = await fetch(
        `/api/organizations/${organizationId}/documents`,
        { method: 'POST', body: form },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Upload failed.');
      setNotice('Document uploaded.');
      await loadDocuments();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
      if (uploadRef.current) uploadRef.current.value = '';
    }
  }

  return (
    <div className='mx-auto w-full max-w-[1500px] space-y-6 p-4 md:p-6 lg:p-8'>
      <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
        <div>
          <div className='mb-2 flex items-center gap-2 text-sm text-muted-foreground'>
            <Link
              href='/workspace'
              className='hover:text-foreground'
            >
              Workspace
            </Link>
            <IconChevronRight className='size-3.5' />
            <span className='text-foreground'>Documents</span>
          </div>
          <h1 className='text-2xl font-semibold tracking-tight md:text-3xl'>
            Documents
          </h1>
          <p className='mt-1 text-sm text-muted-foreground'>
            Browse, search and organize every file in this workspace.
          </p>
        </div>
        <div className='flex flex-wrap gap-2'>
          {canManage && (
            <form
              onSubmit={createFolder}
              className='flex gap-2'
            >
              <Input
                aria-label='Folder name'
                placeholder='New folder name'
                value={folderName}
                maxLength={255}
                onChange={(event) => setFolderName(event.target.value)}
                className='w-44'
              />
              <Button
                type='submit'
                variant='outline'
                disabled={busy || !folderName.trim()}
              >
                <IconFolderPlus data-icon='inline-start' />
                New folder
              </Button>
            </form>
          )}
          {canManage && (
            <Button
              disabled={busy}
              onClick={() => uploadRef.current?.click()}
            >
              <IconUpload data-icon='inline-start' />
              Upload
            </Button>
          )}
          <input
            ref={uploadRef}
            type='file'
            accept='.pdf,.jpg,.jpeg,.png,.webp,.csv'
            className='hidden'
            onChange={(event) => void uploadFile(event.target.files?.[0])}
          />
        </div>
      </div>

      <Card>
        <CardHeader className='gap-4 border-b sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <CardTitle className='text-base'>File library</CardTitle>
            <CardDescription>
              {total.toLocaleString()} {total === 1 ? 'item' : 'items'} in this
              view
            </CardDescription>
          </div>
          <div className='flex flex-col gap-2 sm:flex-row'>
            <div className='relative sm:w-72'>
              <IconSearch className='absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder='Search file names or types…'
                className='pl-9'
                aria-label='Search documents'
              />
            </div>
            <Select
              value={status}
              onValueChange={(value) => {
                if (value) {
                  setStatus(value);
                  setPage(0);
                }
              }}
            >
              <SelectTrigger className='w-full sm:w-36'>
                <SelectValue placeholder='Status' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='active'>Active</SelectItem>
                <SelectItem value='archived'>Archived</SelectItem>
                <SelectItem value='deleted'>Trash</SelectItem>
                <SelectItem value='all'>All statuses</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className='space-y-4 p-0'>
          <div className='flex flex-wrap items-center gap-1 px-4 pt-4 text-sm'>
            <Button
              variant='ghost'
              size='sm'
              onClick={() => navigateFolder(null)}
              className='h-8 px-2'
            >
              <IconHome className='mr-1 size-4' />
              Root
            </Button>
            {breadcrumbs.map((item) => (
              <div
                key={item.id}
                className='flex items-center gap-1'
              >
                <IconChevronRight className='size-3.5 text-muted-foreground' />
                <Button
                  variant={item.id === folderId ? 'secondary' : 'ghost'}
                  size='sm'
                  className='h-8 px-2'
                  onClick={() => navigateFolder(item.id)}
                >
                  {item.name}
                </Button>
              </div>
            ))}
          </div>

          {notice && (
            <p
              role='status'
              className='px-4 text-sm text-muted-foreground'
            >
              {notice}
            </p>
          )}
          {error && (
            <div
              role='alert'
              className='mx-4 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive'
            >
              {error}
              <Button
                variant='link'
                size='sm'
                onClick={() => {
                  void loadFolders();
                  void loadDocuments();
                }}
              >
                Retry
              </Button>
            </div>
          )}

          {childFolders.length > 0 &&
            status !== 'deleted' &&
            status !== 'archived' &&
            status !== 'all' && (
              <div className='grid gap-2 px-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
                {childFolders.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => navigateFolder(item.id)}
                    className='flex min-w-0 items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-muted/50'
                  >
                    <span className='flex size-9 shrink-0 items-center justify-center rounded-md bg-muted'>
                      <IconFolder className='size-5 text-muted-foreground' />
                    </span>
                    <span className='min-w-0 flex-1 truncate text-sm font-medium'>
                      {item.name}
                    </span>
                    <IconChevronRight className='size-4 text-muted-foreground' />
                  </button>
                ))}
              </div>
            )}

          <div className='overflow-x-auto'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='min-w-64 pl-6'>
                    <button
                      className='inline-flex items-center gap-1 font-medium'
                      onClick={() => changeSort('name')}
                    >
                      Name{' '}
                      {sort === 'name' &&
                        (direction === 'asc' ? (
                          <IconArrowUp className='size-3.5' />
                        ) : (
                          <IconArrowDown className='size-3.5' />
                        ))}
                    </button>
                  </TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>
                    <button
                      className='inline-flex items-center gap-1 font-medium'
                      onClick={() => changeSort('size')}
                    >
                      Size{' '}
                      {sort === 'size' &&
                        (direction === 'asc' ? (
                          <IconArrowUp className='size-3.5' />
                        ) : (
                          <IconArrowDown className='size-3.5' />
                        ))}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      className='inline-flex items-center gap-1 font-medium'
                      onClick={() => changeSort('updatedAt')}
                    >
                      Modified{' '}
                      {sort === 'updatedAt' &&
                        (direction === 'asc' ? (
                          <IconArrowUp className='size-3.5' />
                        ) : (
                          <IconArrowDown className='size-3.5' />
                        ))}
                    </button>
                  </TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className='w-16 pr-4 text-right'> </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className='h-40 text-center'
                    >
                      <IconLoader2 className='mx-auto size-5 animate-spin text-muted-foreground' />
                      <span className='mt-2 block text-sm text-muted-foreground'>
                        Loading documents…
                      </span>
                    </TableCell>
                  </TableRow>
                ) : documents.length ? (
                  documents.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className='max-w-[420px] pl-6'>
                        <div className='flex min-w-0 items-center gap-3'>
                          <span className='flex size-9 shrink-0 items-center justify-center rounded-md bg-muted'>
                            <IconFileText className='size-4 text-muted-foreground' />
                          </span>
                          <div className='min-w-0'>
                            <Link href={`/workspace/documents/${item.id}`} className='block truncate font-medium hover:underline'>
                              {item.name}
                            </Link>
                            <p className='truncate text-xs text-muted-foreground'>
                              {item.id.slice(0, 8)}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant='outline'>
                          {fileKind(item.mimeType)}
                        </Badge>
                      </TableCell>
                      <TableCell className='whitespace-nowrap text-muted-foreground'>
                        {formatSize(item.size)}
                      </TableCell>
                      <TableCell className='whitespace-nowrap text-muted-foreground'>
                        {new Date(item.updatedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.status === 'active'
                              ? 'default'
                              : item.status === 'archived'
                                ? 'secondary'
                                : 'outline'
                          }
                          className='capitalize'
                        >
                          {item.status === 'deleted' ? 'Trash' : item.status}
                        </Badge>
                      </TableCell>
                      <TableCell className='pr-4'>
                        <div className='flex items-center justify-end gap-1'>
                          {item.status === 'active' && (
                            <a
                              href={`/api/documents/${item.id}/download?disposition=inline`}
                              target='_blank'
                              rel='noreferrer'
                              className='inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground'
                              aria-label={`Preview ${item.name}`}
                              title='Preview'
                            >
                              <IconFile className='size-4' />
                            </a>
                          )}
                          <DocumentActions
                            documentId={item.id}
                            status={item.status}
                            canManage={canManage}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className='h-40 text-center'
                    >
                      <IconFolder className='mx-auto size-7 text-muted-foreground' />
                      <p className='mt-2 font-medium'>No documents found</p>
                      <p className='mt-1 text-sm text-muted-foreground'>
                        {query
                          ? 'Try a different search.'
                          : 'Upload a file or choose another folder.'}
                      </p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className='flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between'>
            <p className='text-xs text-muted-foreground'>
              Showing {total === 0 ? 0 : page * PAGE_SIZE + 1}–
              {Math.min((page + 1) * PAGE_SIZE, total)} of {total}
            </p>
            <div className='flex items-center gap-2'>
              <Button
                variant='outline'
                size='sm'
                disabled={page === 0 || loading}
                onClick={() => setPage((value) => Math.max(0, value - 1))}
              >
                Previous
              </Button>
              <span className='min-w-16 text-center text-xs text-muted-foreground'>
                Page {page + 1} of {pageCount}
              </span>
              <Button
                variant='outline'
                size='sm'
                disabled={page + 1 >= pageCount || loading}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
