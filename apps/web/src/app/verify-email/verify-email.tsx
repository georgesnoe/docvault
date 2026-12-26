'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button, Card, Chip } from '@heroui/react';
import { Brand } from '@/components/brand';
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
    <main className='flex min-h-screen items-center justify-center bg-background px-5 py-12 text-foreground'>
      <div className='w-full max-w-md'>
        <div className='mb-8 flex justify-center'>
          <Brand />
        </div>
        <Card className='border border-separator bg-surface shadow-xl shadow-black/5'>
          <Card.Header className='gap-2 px-7 pt-8'>
            <Card.Title className='text-2xl'>Verify your email</Card.Title>
            <Card.Description>
              One last step before your workspace is ready.
            </Card.Description>
          </Card.Header>
          <Card.Content className='px-7 pb-8'>
            <p className='text-sm leading-6 text-muted'>
              We sent a verification link to{' '}
              <strong className='text-foreground'>
                {email || 'your email address'}
              </strong>
              . Open it to activate your account before signing in.
            </p>
            <Button
              fullWidth
              className='mt-6'
              onPress={() => void resend()}
              isDisabled={busy || !email}
            >
              {busy ? 'Sending…' : 'Resend verification email'}
            </Button>
            {message && (
              <Chip
                color='success'
                variant='soft'
                className='mt-4'
              >
                {message}
              </Chip>
            )}
            {error && (
              <p
                role='alert'
                className='mt-4 text-sm text-danger'
              >
                {error}
              </p>
            )}
            <p className='mt-6 text-center text-sm text-muted'>
              Already verified?{' '}
              <Link
                className='font-semibold text-accent hover:underline'
                href='/login'
              >
                Sign in
              </Link>
            </p>
          </Card.Content>
        </Card>
      </div>
    </main>
  );
}
