'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

export function CreateOrganization() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const result = await response.json();
      if (!response.ok)
        setError(result.error ?? 'Unable to create organization.');
      else router.refresh();
    } catch {
      setError('A network error occurred.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className='mx-auto mt-6 max-w-sm text-left'
    >
      <label className='block text-sm font-medium'>
        Organization name
        <input
          required
          minLength={2}
          maxLength={100}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder='Acme Inc.'
          className='mt-2 w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2.5'
        />
      </label>
      {error && (
        <p
          role='alert'
          className='mt-2 text-sm text-red-600 dark:text-red-400'
        >
          {error}
        </p>
      )}
      <button
        disabled={busy}
        className='mt-4 w-full rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white disabled:opacity-60'
      >
        {busy ? 'Creating…' : 'Create organization'}
      </button>
    </form>
  );
}
