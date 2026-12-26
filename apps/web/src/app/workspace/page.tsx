import Link from 'next/link';
import { redirect } from 'next/navigation';
import { desc, eq } from 'drizzle-orm';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import {
  organizationMember,
  organization,
  folder,
  document,
} from '@/utils/db/schema';
import { signOut } from '@/utils/auth/actions';
import { CreateOrganization } from './create-organization';
import { WorkspaceActions } from './actions';
import { DocumentActions } from './document-actions';
import { OrganizationInvitations } from './invitations';

export default async function WorkspacePage() {
  const session = await getCurrentSession();
  if (!session) redirect('/login');

  const memberships = await db
    .select({
      id: organization.id,
      name: organization.name,
      role: organizationMember.role,
    })
    .from(organizationMember)
    .innerJoin(
      organization,
      eq(organization.id, organizationMember.organizationId),
    )
    .where(eq(organizationMember.userId, session.user.id));

  const activeOrganization = memberships[0];
  const folders = activeOrganization
    ? await db
        .select()
        .from(folder)
        .where(eq(folder.organizationId, activeOrganization.id))
        .orderBy(desc(folder.updatedAt))
        .limit(50)
    : [];
  const documents = activeOrganization
    ? await db
        .select()
        .from(document)
        .where(eq(document.organizationId, activeOrganization.id))
        .orderBy(desc(document.updatedAt))
        .limit(50)
    : [];

  return (
    <main className='min-h-screen bg-slate-50 dark:bg-slate-950'>
      <header className='border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'>
        <div className='mx-auto flex max-w-7xl items-center justify-between px-6 py-4'>
          <Link
            href='/'
            className='text-lg font-bold'
          >
            DocVault
          </Link>
          <div className='flex items-center gap-4'>
            <span className='text-sm text-slate-600 dark:text-slate-300'>
              {session.user.name}
            </span>
            <form action={signOut}>
              <button className='text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'>
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <div className='mx-auto max-w-7xl px-6 py-10'>
        <div className='flex flex-wrap items-end justify-between gap-4'>
          <div>
            <p className='text-sm font-medium text-blue-700 dark:text-blue-400'>
              Workspace
            </p>
            <h1 className='mt-1 text-3xl font-bold'>
              {activeOrganization?.name ?? 'Your workspace'}
            </h1>
            <p className='mt-2 text-sm text-slate-500 dark:text-slate-400'>
              Your organization’s documents and folders.
            </p>
          </div>
          {activeOrganization && (
            <span className='rounded-full bg-blue-50 dark:bg-blue-950/40 px-3 py-1 text-xs font-semibold capitalize text-blue-700 dark:text-blue-400'>
              {activeOrganization.role}
            </span>
          )}
        </div>
        {!activeOrganization ? (
          <section className='mt-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center'>
            <h2 className='text-lg font-semibold'>Create your organization</h2>
            <p className='mt-2 text-sm text-slate-500 dark:text-slate-400'>
              Set up your company workspace to start organizing documents.
            </p>
            <CreateOrganization />
          </section>
        ) : (
          <>
            {(activeOrganization.role === 'owner' ||
              activeOrganization.role === 'admin') && (
              <>
                <WorkspaceActions organizationId={activeOrganization.id} />
                <OrganizationInvitations
                  organizationId={activeOrganization.id}
                  canInviteAdmin={activeOrganization.role === 'owner'}
                />
              </>
            )}
            <div className='mt-6 grid gap-6 md:grid-cols-2'>
              <section className='rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6'>
                <h2 className='font-semibold'>Folders</h2>
                {folders.length ? (
                  <ul className='mt-4 space-y-3'>
                    {folders.map((item) => (
                      <li
                        key={item.id}
                        className='flex items-center gap-3 text-sm'
                      >
                        <span className='text-blue-600 dark:text-blue-400 dark:text-blue-400'>
                          ▰
                        </span>
                        {item.name}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className='mt-4 text-sm text-slate-500 dark:text-slate-400'>
                    No folders yet.
                  </p>
                )}
              </section>
              <section className='rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6'>
                <h2 className='font-semibold'>Recent documents</h2>
                {documents.length ? (
                  <ul className='mt-4 space-y-3'>
                    {documents.map((item) => (
                      <li
                        key={item.id}
                        className='flex items-center justify-between gap-3 text-sm'
                      >
                        <div className='min-w-0 flex-1'>
                          <div className='flex flex-wrap items-center gap-2'>
                            <span className='truncate font-medium text-slate-800 dark:text-slate-100'>
                              {item.name}
                            </span>
                            <span className='rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400'>
                              {item.status}
                            </span>
                          </div>
                          <DocumentActions
                            documentId={item.id}
                            status={item.status}
                            canManage={
                              activeOrganization.role === 'owner' ||
                              activeOrganization.role === 'admin'
                            }
                          />
                        </div>
                        <span className='shrink-0 text-xs text-slate-400 dark:text-slate-500'>
                          {item.size.toLocaleString()} bytes
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className='mt-4 text-sm text-slate-500 dark:text-slate-400'>
                    No documents yet.
                  </p>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
