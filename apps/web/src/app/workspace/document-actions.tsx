'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Chip } from '@heroui/react';

type Version = { id: string; version: number; name: string; size: number; checksum: string | null; createdAt: string; isCurrent: boolean };

export function DocumentActions({ documentId, status, canManage }: { documentId: string; status: 'active' | 'archived' | 'deleted'; canManage: boolean }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [versions, setVersions] = useState<Version[]>([]);
  const [message, setMessage] = useState('');

  async function request(url: string, init?: Parameters<typeof fetch>[1]) {
    const response = await fetch(url, init); const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? 'The action failed.');
    return result;
  }
  async function action(run: () => Promise<void>) {
    setBusy(true); setMessage('');
    try { await run(); } catch (error) { setMessage(error instanceof Error ? error.message : 'The action failed.'); }
    finally { setBusy(false); }
  }
  const changeStatus = (next: 'active' | 'archived') => action(async () => { await request(`/api/documents/${documentId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: next }) }); router.refresh(); });
  const deleteDocument = () => action(async () => { if (!window.confirm('Move this document to Deleted? It can be restored later.')) return; await request(`/api/documents/${documentId}`, { method: 'DELETE' }); router.refresh(); });
  const restoreDocument = () => action(async () => { await request(`/api/documents/${documentId}/restore`, { method: 'POST' }); router.refresh(); });
  const loadVersions = () => action(async () => { const result = await request(`/api/documents/${documentId}/versions`); setVersions(result.versions); setShowVersions(true); });
  async function uploadVersion(file?: File) {
    if (!file) return;
    await action(async () => { const data = new FormData(); data.set('file', file); await request(`/api/documents/${documentId}/versions`, { method: 'POST', body: data }); setMessage('New version uploaded.'); router.refresh(); if (showVersions) { const result = await request(`/api/documents/${documentId}/versions`); setVersions(result.versions); } });
    if (inputRef.current) inputRef.current.value = '';
  }
  const restoreVersion = (versionId: string) => action(async () => { if (!window.confirm('Restore this version as the current document?')) return; await request(`/api/documents/${documentId}/versions/${versionId}/restore`, { method: 'POST' }); const result = await request(`/api/documents/${documentId}/versions`); setVersions(result.versions); router.refresh(); });

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {status === 'active' && <a className="button button--tertiary button--sm" href={`/api/documents/${documentId}/download`}>Download</a>}
      {canManage && status !== 'deleted' && <><Button size="sm" variant="tertiary" isDisabled={busy} onPress={() => void changeStatus(status === 'archived' ? 'active' : 'archived')}>{status === 'archived' ? 'Unarchive' : 'Archive'}</Button><Button size="sm" variant="tertiary" isDisabled={busy} onPress={() => void deleteDocument()}>Delete</Button></>}
      {canManage && status === 'deleted' && <Button size="sm" variant="secondary" isDisabled={busy} onPress={() => void restoreDocument()}>Restore</Button>}
      {canManage && status === 'active' && <><Button size="sm" variant="tertiary" isDisabled={busy} onPress={() => void loadVersions()}>Versions</Button><Button size="sm" variant="tertiary" isDisabled={busy} onPress={() => inputRef.current?.click()}>New version</Button><input ref={inputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.csv" className="hidden" disabled={busy} onChange={(event) => void uploadVersion(event.target.files?.[0])}/></>}
      {message && <p role="status" className="w-full text-xs text-muted">{message}</p>}
      {showVersions && <Card className="mt-2 w-full border border-separator bg-surface-secondary"><Card.Header className="flex-row items-center justify-between"><Card.Title className="text-sm">Version history</Card.Title><Button size="sm" variant="tertiary" onPress={() => setShowVersions(false)}>Close</Button></Card.Header><Card.Content className="grid gap-2">{versions.length ? versions.map((version) => <div key={version.id} className="flex flex-wrap items-center justify-between gap-2 text-xs"><span>v{version.version} · {version.name} · {version.size.toLocaleString()} bytes · {new Date(version.createdAt).toLocaleString()} {version.isCurrent && <Chip size="sm" color="success" variant="soft">Current</Chip>}</span>{canManage && !version.isCurrent && <Button size="sm" variant="secondary" isDisabled={busy} onPress={() => void restoreVersion(version.id)}>Restore</Button>}</div>) : <p className="text-xs text-muted">No versions found.</p>}</Card.Content></Card>}
    </div>
  );
}
