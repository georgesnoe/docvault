'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input } from '@heroui/react';

export function WorkspaceActions({ organizationId }: { organizationId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [folderName, setFolderName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function createFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const response = await fetch(`/api/organizations/${organizationId}/folders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: folderName }) });
      const result = await response.json();
      if (!response.ok) setMessage(result.error ?? 'Could not create folder.');
      else { setFolderName(''); setMessage('Folder created.'); router.refresh(); }
    } catch { setMessage('Network error while creating folder.'); }
    finally { setBusy(false); }
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; if (!file) return;
    setBusy(true); setMessage('');
    try {
      const data = new FormData(); data.set('file', file);
      const response = await fetch(`/api/organizations/${organizationId}/documents`, { method: 'POST', body: data });
      const result = await response.json();
      if (!response.ok) setMessage(result.error ?? 'Upload failed.');
      else { setMessage('Document uploaded.'); router.refresh(); }
    } catch { setMessage('Network error while uploading.'); }
    finally { setBusy(false); if (inputRef.current) inputRef.current.value = ''; }
  }

  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
      <form onSubmit={createFolder} className="flex flex-col gap-2 sm:flex-row">
        <Input aria-label="New folder name" required maxLength={255} value={folderName} onChange={(event) => setFolderName(event.target.value)} placeholder="Name your new folder" className="min-w-0 flex-1"/>
        <Button type="submit" variant="secondary" isDisabled={busy}>Create folder</Button>
      </form>
      <div><Button isDisabled={busy} onPress={() => inputRef.current?.click()}><span className="mr-1">＋</span>Upload document</Button><input ref={inputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.csv" className="hidden" disabled={busy} onChange={upload}/></div>
      {message && <p role="status" className="text-sm text-muted sm:col-span-2">{message}</p>}
    </div>
  );
}
