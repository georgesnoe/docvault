'use client';

import { useState } from 'react';
import Link from 'next/link';
import { authClient } from '@/utils/auth/client';

export function VerifyEmail({
  email,
  callbackURL,
}: {
  email: string;
  callbackURL: string;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function resend() {
    if (!email) {
      setError('Enter your email address on the sign-up page first.');
      return;
    }
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const result = await authClient.sendVerificationEmail({
        email,
        callbackURL,
      });
      if (result.error)
        setError(
          result.error.message ?? 'Could not send the verification email.',
        );
      else
        setMessage(
          'A new verification link has been sent. Check your inbox and spam folder.',
        );
    } catch {
      setError('A network error occurred. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className='flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-5 py-12'>
      <section className='w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm'>
        <Link
          href='/'
          className='text-xl font-bold'
        >
          DocVault
        </Link>
        <h1 className='mt-8 text-2xl font-bold'>Verify your email</h1>
        <p className='mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300'>
          We sent a verification link to{' '}
          <strong>{email || 'your email address'}</strong>. Open it to activate
          your account before signing in.
        </p>
        <button
          onClick={resend}
          disabled={busy || !email}
          className='mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white disabled:opacity-60'
        >
          {busy ? 'Sending…' : 'Resend verification email'}
        </button>
        {message && (
          <p
            role='status'
            className='mt-4 text-sm text-green-700 dark:text-green-400'
          >
            {message}
          </p>
        )}
        {error && (
          <p
            role='alert'
            className='mt-4 text-sm text-red-600 dark:text-red-400'
          >
            {error}
          </p>
        )}
        <p className='mt-6 text-center text-sm text-slate-500 dark:text-slate-400'>
          Already verified?{' '}
          <Link
            className='font-semibold text-blue-700 dark:text-blue-400'
            href='/login'
          >
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
