import Link from 'next/link';

const features = [
  {
    title: 'Organized workspaces',
    description: 'Keep company files structured by organization and folder.',
  },
  {
    title: 'Controlled access',
    description: 'Build around explicit membership and role-based permissions.',
  },
  {
    title: 'Document history',
    description: 'Keep document metadata and version history in one place.',
  },
];

export default function Home() {
  return (
    <main className='min-h-screen bg-[#f7f8fc] text-slate-900'>
      <nav className='mx-auto flex max-w-7xl items-center justify-between px-6 py-6'>
        <Link
          href='/'
          className='text-xl font-bold tracking-tight'
        >
          DocVault
        </Link>
        <div className='flex items-center gap-3'>
          <Link
            href='/login'
            className='rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-100'
          >
            Sign in
          </Link>
          <Link
            href='/sign-up'
            className='rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700'
          >
            Create account
          </Link>
        </div>
      </nav>
      <section className='mx-auto grid max-w-7xl gap-12 px-6 pb-24 pt-20 md:grid-cols-[1.1fr_0.9fr] md:items-center'>
        <div>
          <p className='mb-5 inline-flex rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700'>
            Enterprise document management
          </p>
          <h1 className='max-w-3xl text-5xl font-bold leading-tight tracking-tight md:text-6xl'>
            Your documents. Organized, protected, accessible.
          </h1>
          <p className='mt-6 max-w-xl text-lg leading-8 text-slate-600'>
            A shared home for your organization’s files, with clear structure,
            controlled access and document history.
          </p>
          <div className='mt-9 flex flex-wrap gap-3'>
            <Link
              href='/sign-up'
              className='rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white shadow-sm hover:bg-blue-700'
            >
              Get started
            </Link>
            <Link
              href='/login'
              className='rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold hover:bg-slate-50'
            >
              Sign in
            </Link>
          </div>
        </div>
        <div className='rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/60'>
          <div className='flex items-center justify-between border-b border-slate-100 pb-4'>
            <div>
              <p className='text-sm font-semibold'>Workspace overview</p>
              <p className='text-xs text-slate-500'>
                A clearer view of company files
              </p>
            </div>
            <span className='rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700'>
              Private
            </span>
          </div>
          <div className='mt-5 space-y-3'>
            {['Company', 'Finance', 'Human resources', 'Operations'].map(
              (name, index) => (
                <div
                  key={name}
                  className='flex items-center gap-3 rounded-xl bg-slate-50 p-4'
                >
                  <div className='flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700'>
                    ▰
                  </div>
                  <div className='flex-1'>
                    <p className='font-medium'>{name}</p>
                    <p className='text-xs text-slate-500'>
                      {[24, 18, 12, 31][index]} documents
                    </p>
                  </div>
                  <span className='text-slate-400'>›</span>
                </div>
              ),
            )}
          </div>
          <p className='mt-4 text-center text-xs text-slate-400'>
            Illustrative workspace preview
          </p>
        </div>
      </section>
      <section className='mx-auto grid max-w-7xl gap-5 px-6 pb-24 md:grid-cols-3'>
        {features.map((feature) => (
          <article
            key={feature.title}
            className='rounded-2xl border border-slate-200 bg-white p-6'
          >
            <h2 className='font-semibold'>{feature.title}</h2>
            <p className='mt-2 text-sm leading-6 text-slate-600'>
              {feature.description}
            </p>
          </article>
        ))}
      </section>
    </main>
  );
}
