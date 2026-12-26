'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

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

  async function changeStatus(nextStatus: 'active' | 'archived') {
    setBusy(true);
    setMessage('');
    try {
      await request(`/api/documents/${documentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The action failed.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteDocument() {
    if (
      !window.confirm(
        'Move this document to Deleted? It can be restored later.',
      )
    )
      return;
    setBusy(true);
    setMessage('');
    try {
      await request(`/api/documents/${documentId}`, { method: 'DELETE' });
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The action failed.');
    } finally {
      setBusy(false);
    }
  }

  async function restoreDocument() {
    setBusy(true);
    setMessage('');
    try {
      await request(`/api/documents/${documentId}/restore`, { method: 'POST' });
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The action failed.');
    } finally {
      setBusy(false);
    }
  }

  async function loadVersions() {
    setBusy(true);
    setMessage('');
    try {
      const result = await request(`/api/documents/${documentId}/versions`);
      setVersions(result.versions);
      setShowVersions(true);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Could not load versions.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function uploadVersion(file?: File) {
    if (!file) return;
    setBusy(true);
    setMessage('');
    try {
      const data = new FormData();
      data.set('file', file);
      await request(`/api/documents/${documentId}/versions`, {
        method: 'POST',
        body: data,
      });
      setMessage('New version uploaded.');
      router.refresh();
      if (showVersions) await loadVersions();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function restoreVersion(versionId: string) {
    if (!window.confirm('Restore this version as the current document?'))
      return;
    setBusy(true);
    setMessage('');
    try {
      await request(
        `/api/documents/${documentId}/versions/${versionId}/restore`,
        { method: 'POST' },
      );
      setMessage('Version restored.');
      await loadVersions();
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Could not restore version.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className='mt-2 flex flex-wrap items-center gap-2'>
      {status === 'active' && (
        <a
          href={`/api/documents/${documentId}/download`}
          className='text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline'
        >
          Download
        </a>
      )}
      {canManage && status !== 'deleted' && (
        <>
          <button
            disabled={busy}
            onClick={() =>
              void changeStatus(status === 'archived' ? 'active' : 'archived')
            }
            className='text-xs text-slate-600 dark:text-slate-300 underline disabled:opacity-50'
          >
            {status === 'archived' ? 'Unarchive' : 'Archive'}
          </button>
          <button
            disabled={busy}
            onClick={() => void deleteDocument()}
            className='text-xs text-red-600 dark:text-red-400 underline disabled:opacity-50'
          >
            Delete
          </button>
        </>
      )}
      {canManage && status === 'deleted' && (
        <button
          disabled={busy}
          onClick={() => void restoreDocument()}
          className='text-xs font-semibold text-blue-700 dark:text-blue-400 underline disabled:opacity-50'
        >
          Restore
        </button>
      )}
      {canManage && status === 'active' && (
        <>
          <button
            disabled={busy}
            onClick={() => void loadVersions()}
            className='text-xs text-slate-600 dark:text-slate-300 underline disabled:opacity-50'
          >
            Version history
          </button>
          <button
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className='text-xs text-slate-600 dark:text-slate-300 underline disabled:opacity-50'
          >
            Upload new version
          </button>
          <input
            ref={inputRef}
            type='file'
            accept='.pdf,.jpg,.jpeg,.png,.webp,.csv'
            className='hidden'
            disabled={busy}
            onChange={(event) => void uploadVersion(event.target.files?.[0])}
          />
        </>
      )}
      {message && (
        <span
          role='status'
          className='w-full text-xs text-slate-500 dark:text-slate-400'
        >
          {message}
        </span>
      )}
      {showVersions && (
        <div className='w-full rounded-lg bg-slate-50 dark:bg-slate-950 p-3'>
          <div className='flex items-center justify-between'>
            <p className='text-xs font-semibold text-slate-700 dark:text-slate-200'>
              Version history
            </p>
            <button
              onClick={() => setShowVersions(false)}
              className='text-xs text-slate-500 dark:text-slate-400 underline'
            >
              Close
            </button>
          </div>
          {versions.length ? (
            <ul className='mt-2 space-y-2'>
              {versions.map((version) => (
                <li
                  key={version.id}
                  className='flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300'
                >
                  <span>
                    v{version.version} - {version.name} �{' '}
                    {version.size.toLocaleString()} bytes �{' '}
                    {new Date(version.createdAt).toLocaleString()}{' '}
                    {version.isCurrent ? '(current)' : ''}
                  </span>
                  {canManage && !version.isCurrent && (
                    <button
                      disabled={busy}
                      onClick={() => void restoreVersion(version.id)}
                      className='font-semibold text-blue-700 dark:text-blue-400 underline'
                    >
                      Restore
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className='mt-2 text-xs text-slate-500 dark:text-slate-400'>
              No versions found.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
