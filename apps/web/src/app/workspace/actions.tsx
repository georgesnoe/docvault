'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

export function WorkspaceActions({
  organizationId,
}: {
  organizationId: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [folderName, setFolderName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function createFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch(
        `/api/organizations/${organizationId}/folders`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: folderName }),
        },
      );
      const result = await response.json();
      if (!response.ok) setMessage(result.error ?? 'Could not create folder.');
      else {
        setFolderName('');
        setMessage('Folder created.');
        router.refresh();
      }
    } catch {
      setMessage('Network error while creating folder.');
    } finally {
      setBusy(false);
    }
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setMessage('');
    try {
      const data = new FormData();
      data.set('file', file);
      const response = await fetch(
        `/api/organizations/${organizationId}/documents`,
        { method: 'POST', body: data },
      );
      const result = await response.json();
      if (!response.ok) setMessage(result.error ?? 'Upload failed.');
      else {
        setMessage('Document uploaded.');
        router.refresh();
      }
    } catch {
      setMessage('Network error while uploading.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className='mt-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5'>
      <div className='flex flex-wrap items-center gap-3'>
        <form
          onSubmit={createFolder}
          className='flex flex-1 flex-wrap gap-2'
        >
          <input
            aria-label='New folder name'
            required
            maxLength={255}
            value={folderName}
            onChange={(event) => setFolderName(event.target.value)}
            placeholder='New folder name'
            className='min-w-48 flex-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm'
          />
          <button
            disabled={busy}
            className='rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-semibold disabled:opacity-50'
          >
            Create folder
          </button>
        </form>
        <label className='cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700'>
          Upload document
          <input
            ref={inputRef}
            type='file'
            accept='.pdf,.jpg,.jpeg,.png,.webp,.csv'
            className='sr-only'
            disabled={busy}
            onChange={upload}
          />
        </label>
      </div>
      {message && (
        <p
          role='status'
          className='mt-3 text-sm text-slate-600 dark:text-slate-300'
        >
          {message}
        </p>
      )}
      <p className='mt-2 text-xs text-slate-400 dark:text-slate-500'>
        Maximum upload size: 25 MB.
      </p>
    </div>
  );
}
