import Link from 'next/link';
import Image from 'next/image';
import { Card, Chip, buttonVariants } from '@heroui/react';
import { Brand } from '@/components/brand';

const features = [
  {
    title: 'Organized workspaces',
    description: 'Keep company files structured by organization and folder.',
    icon: '01',
  },
  {
    title: 'Controlled access',
    description: 'Give teammates the right level of access with clear roles.',
    icon: '02',
  },
  {
    title: 'Document history',
    description: 'Keep document versions and updates together in one place.',
    icon: '03',
  },
];

export default function Home() {
  return (
    <main className='min-h-screen bg-background text-foreground'>
      <header className='border-b border-separator bg-surface/90'>
        <nav className='mx-auto flex h-19 max-w-7xl items-center justify-between px-6'>
          <Brand />
          <div className='flex items-center gap-2'>
            <Link
              className={buttonVariants({ variant: 'tertiary' })}
              href='/login'
            >
              Sign in
            </Link>
            <Link
              className={buttonVariants({ variant: 'primary' })}
              href='/sign-up'
            >
              Create account
            </Link>
          </div>
        </nav>
      </header>
      <section className='mx-auto grid max-w-7xl gap-14 px-6 py-20 md:grid-cols-[1fr_.9fr] md:items-center md:py-28'>
        <div>
          <Chip
            color='accent'
            variant='soft'
            size='lg'
          >
            DOCUMENT MANAGEMENT, MADE CLEAR
          </Chip>
          <h1 className='mt-7 max-w-3xl text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl'>
            A better home for your team’s documents.
          </h1>
          <p className='mt-6 max-w-xl text-lg leading-8 text-muted'>
            Keep important files organized, control who can access them, and
            find what your team needs without the clutter.
          </p>
          <div className='mt-9 flex flex-wrap gap-3'>
            <Link
              className={buttonVariants({ variant: 'primary', size: 'lg' })}
              href='/sign-up'
            >
              Get started
            </Link>
            <Link
              className={buttonVariants({ variant: 'secondary', size: 'lg' })}
              href='/login'
            >
              Sign in to DocVault
            </Link>
          </div>
          <div className='mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-muted'>
            <span>✓ Organization workspaces</span>
            <span>✓ Role-based access</span>
            <span>✓ Version history</span>
          </div>
        </div>
        <Card className='overflow-hidden border border-separator bg-surface shadow-2xl shadow-black/5'>
          <Card.Header className='flex-row items-center justify-between border-b border-separator px-6 py-5'>
            <div>
              <Card.Title>Workspace overview</Card.Title>
              <Card.Description>
                One organized space for your team
              </Card.Description>
            </div>
            <Chip
              color='success'
              variant='soft'
            >
              Private
            </Chip>
          </Card.Header>
          <Card.Content className='grid gap-3 bg-surface-secondary p-5 sm:p-6'>
            {[
              'Company documents',
              'Finance & reports',
              'People operations',
              'Policies & procedures',
            ].map((name, index) => (
              <div
                key={name}
                className='flex items-center gap-4 rounded-xl border border-separator bg-surface p-4'
              >
                <span className='grid size-11 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent'>
                  <svg
                    viewBox='0 0 24 24'
                    className='size-5'
                    fill='none'
                    stroke='currentColor'
                    strokeWidth='1.7'
                  >
                    <path d='M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' />
                  </svg>
                </span>
                <div className='min-w-0 flex-1'>
                  <p className='font-semibold'>{name}</p>
                  <p className='mt-1 text-xs text-muted'>
                    {[24, 18, 12, 31][index]} documents
                  </p>
                </div>
                <span className='text-muted'>→</span>
              </div>
            ))}
          </Card.Content>
          <Card.Footer className='justify-between px-6 py-4'>
            <span className='text-xs text-muted'>
              A clean, shared workspace
            </span>
            <Image
              src='/docvault-icon.png'
              alt=''
              width={28}
              height={28}
              className='dark:invert'
            />
          </Card.Footer>
        </Card>
      </section>
      <section className='mx-auto grid max-w-7xl gap-4 px-6 pb-24 md:grid-cols-3'>
        {features.map((feature) => (
          <Card
            key={feature.title}
            className='border border-separator bg-surface shadow-sm'
          >
            <Card.Content className='p-6'>
              <p className='text-xs font-bold tracking-widest text-accent'>
                {feature.icon}
              </p>
              <h2 className='mt-5 text-lg font-bold'>{feature.title}</h2>
              <p className='mt-2 text-sm leading-6 text-muted'>
                {feature.description}
              </p>
            </Card.Content>
          </Card>
        ))}
      </section>
    </main>
  );
}
