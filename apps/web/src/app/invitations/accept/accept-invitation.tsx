'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function AcceptInvitation({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [needsSignIn, setNeedsSignIn] = useState(false);

  async function accept() {
    setBusy(true);
    setMessage('');
    setError('');
    setNeedsSignIn(false);
    try {
      const response = await fetch('/api/invitations/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? 'Unable to accept this invitation.');
        setNeedsSignIn(response.status === 401);
      } else {
        setMessage('Invitation accepted. Opening your workspace…');
        router.replace('/workspace');
      }
    } catch {
      setError('A network error occurred. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const callbackURL = `/invitations/accept?token=${token}`;
  const signInHref = `/login?callbackURL=${encodeURIComponent(callbackURL)}`;
  const signUpHref = `/sign-up?callbackURL=${encodeURIComponent(callbackURL)}`;

  return (
    <main className='flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-5 py-12'>
      <section className='w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm'>
        <Link
          href='/'
          className='text-xl font-bold'
        >
          DocVault
        </Link>
        <h1 className='mt-8 text-2xl font-bold'>Join an organization</h1>
        <p className='mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300'>
          Accept this invitation using the DocVault account associated with the
          invited email address. Your email must be verified.
        </p>
        <button
          onClick={accept}
          disabled={busy || !token}
          className='mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white disabled:opacity-60'
        >
          {busy ? 'Accepting…' : 'Accept invitation'}
        </button>
        {message && (
          <p
            role='status'
            className='mt-4 text-sm text-green-700 dark:text-green-400 dark:text-green-400'
          >
            {message}
          </p>
        )}
        {error && (
          <p
            role='alert'
            className='mt-4 text-sm text-red-600 dark:text-red-400 dark:text-red-400'
          >
            {error}
          </p>
        )}
        {needsSignIn && (
          <p className='mt-4 text-sm text-slate-600 dark:text-slate-300'>
            <Link
              className='font-semibold text-blue-700 dark:text-blue-400'
              href={signInHref}
            >
              Sign in
            </Link>{' '}
            with the invited email address, or{' '}
            <Link
              className='font-semibold text-blue-700 dark:text-blue-400'
              href={signUpHref}
            >
              create an account
            </Link>{' '}
            using that address.
          </p>
        )}
      </section>
    </main>
  );
}
