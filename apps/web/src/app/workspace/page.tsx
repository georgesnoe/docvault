import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { desc, eq } from 'drizzle-orm';
import { Avatar, Button, Card, Chip, Separator } from '@heroui/react';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { organizationMember, organization, folder, document } from '@/utils/db/schema';
import { signOut } from '@/utils/auth/actions';
import { ThemeToggle } from '@/components/theme-toggle';
import { CreateOrganization } from './create-organization';
import { WorkspaceActions } from './actions';
import { DocumentActions } from './document-actions';
import { OrganizationInvitations } from './invitations';

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function Glyph({ name }: { name: 'overview' | 'folder' | 'file' | 'team' | 'upload' }) {
  const paths = {
    overview: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    folder: <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>,
    file: <><path d="M7 3h7l4 4v13H7z"/><path d="M14 3v5h4M9 13h6M9 16h6"/></>,
    team: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1M17 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1"/></>,
    upload: <><path d="M12 16V4m-5 5 5-5 5 5"/><path d="M4 16v4h16v-4"/></>,
  };
  return <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-5">{paths[name]}</svg>;
}

export default async function WorkspacePage() {
  const session = await getCurrentSession();
  if (!session) redirect('/login');

  const memberships = await db.select({ id: organization.id, name: organization.name, role: organizationMember.role })
    .from(organizationMember).innerJoin(organization, eq(organization.id, organizationMember.organizationId))
    .where(eq(organizationMember.userId, session.user.id));
  const activeOrganization = memberships[0];
  const folders = activeOrganization ? await db.select().from(folder).where(eq(folder.organizationId, activeOrganization.id)).orderBy(desc(folder.updatedAt)).limit(50) : [];
  const documents = activeOrganization ? await db.select().from(document).where(eq(document.organizationId, activeOrganization.id)).orderBy(desc(document.updatedAt)).limit(50) : [];
  const activeDocs = documents.filter((item) => item.status === 'active');
  const archivedDocs = documents.filter((item) => item.status === 'archived');
  const storageUsed = activeDocs.reduce((total, item) => total + item.size, 0);
  const firstName = session.user.name.trim().split(/\s+/)[0] || 'there';
  const canManage = activeOrganization?.role === 'owner' || activeOrganization?.role === 'admin';

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="min-h-screen lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
        <aside className="hidden border-r border-separator bg-surface px-5 py-7 lg:flex lg:flex-col">
          <Link href="/" className="flex items-center gap-3 px-2"><Image src="/docvault-icon.png" alt="DocVault" width={42} height={42}/><span className="text-xl font-bold tracking-tight">DocVault</span></Link>
          <p className="mb-3 mt-12 px-3 text-xs font-semibold uppercase tracking-widest text-muted">Workspace</p>
          <nav className="grid gap-1">
            <a href="#overview" className="flex items-center gap-3 rounded-xl bg-accent/10 px-3 py-3 text-sm font-semibold text-accent"><Glyph name="overview"/>Overview</a>
            <a href="#folders" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-muted transition hover:bg-surface-secondary hover:text-foreground"><Glyph name="folder"/>Folders</a>
            <a href="#documents" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-muted transition hover:bg-surface-secondary hover:text-foreground"><Glyph name="file"/>Documents</a>
            {canManage && <a href="#team" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-muted transition hover:bg-surface-secondary hover:text-foreground"><Glyph name="team"/>Team & access</a>}
          </nav>
          <div className="mt-auto rounded-2xl bg-surface-secondary p-4">
            <div className="flex items-center gap-2 text-sm font-semibold"><span className="size-2 rounded-full bg-success"/>Private workspace</div>
            <p className="mt-2 text-xs leading-5 text-muted">Your organization’s documents, permissions and history in one place.</p>
          </div>
        </aside>

        <section className="min-w-0">
          <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-separator bg-surface/95 px-5 backdrop-blur-xl sm:px-8 lg:px-10">
            <div className="flex items-center gap-3 lg:hidden"><Image src="/docvault-icon.png" alt="DocVault" width={34} height={34}/><span className="font-bold">DocVault</span></div>
            <div className="hidden text-sm text-muted lg:block">Workspace <span className="mx-2 text-default-400">/</span><span className="font-semibold text-foreground">Overview</span></div>
            <div className="ml-auto flex items-center gap-3">
              <ThemeToggle/>
              <Separator orientation="vertical" className="h-8"/>
              <Avatar size="sm" color="accent"><Avatar.Fallback>{session.user.name.slice(0,1).toUpperCase()}</Avatar.Fallback></Avatar>
              <div className="hidden sm:block"><p className="max-w-40 truncate text-sm font-semibold">{session.user.name}</p><p className="text-xs text-muted">Account</p></div>
              <form action={signOut}><Button type="submit" variant="tertiary" size="sm">Sign out</Button></form>
            </div>
          </header>

          <div id="overview" className="mx-auto max-w-[1480px] px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div><p className="text-sm font-semibold text-accent">YOUR WORKSPACE</p><h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Good to see you, {firstName}.</h1><p className="mt-2 text-sm text-muted">A clear view of your team’s documents and activity.</p></div>
              {activeOrganization && <div className="flex items-center gap-2"><Chip color="success" variant="soft" size="sm">Active workspace</Chip><span className="text-sm font-semibold">{activeOrganization.name}</span><Chip variant="secondary" size="sm">{activeOrganization.role}</Chip></div>}
            </div>

            {!activeOrganization ? (
              <Card className="mt-9 border border-separator bg-surface">
                <Card.Content className="px-8 py-14 text-center sm:px-12">
                  <div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-accent/10 text-accent"><Glyph name="folder"/></div>
                  <h2 className="text-xl font-bold">Create your first workspace</h2>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">Set up a shared space for your team’s documents, folders and access permissions.</p>
                  <CreateOrganization/>
                </Card.Content>
              </Card>
            ) : (
              <>
                <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    { label: 'All documents', value: documents.length, detail: 'Stored in this workspace', icon: 'file' as const },
                    { label: 'Active files', value: activeDocs.length, detail: 'Ready to access', icon: 'upload' as const },
                    { label: 'Folders', value: folders.length, detail: 'Organized collections', icon: 'folder' as const },
                    { label: 'Storage used', value: formatSize(storageUsed), detail: 'Across active files', icon: 'overview' as const },
                  ].map((metric) => <Card key={metric.label} className="border border-separator bg-surface shadow-sm"><Card.Content className="p-5"><div className="flex items-center justify-between"><span className="text-sm font-medium text-muted">{metric.label}</span><span className="grid size-10 place-items-center rounded-xl bg-accent/10 text-accent"><Glyph name={metric.icon}/></span></div><p className="mt-5 text-3xl font-bold tracking-tight">{metric.value}</p><p className="mt-1 text-xs text-muted">{metric.detail}</p></Card.Content></Card>)}
                </div>

                <Card className="mt-6 border border-separator bg-surface shadow-sm">
                  <Card.Header className="flex-row items-center justify-between px-6 pt-6"><div><Card.Title>Quick actions</Card.Title><Card.Description>Upload a document or create a folder.</Card.Description></div><Chip variant="soft" color="default">25 MB max per file</Chip></Card.Header>
                  <Card.Content className="px-6 pb-6"><WorkspaceActions organizationId={activeOrganization.id}/></Card.Content>
                </Card>

                <div className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,.85fr)]">
                  <Card id="documents" className="min-w-0 border border-separator bg-surface shadow-sm">
                    <Card.Header className="flex-row items-center justify-between px-6 pt-6"><div><Card.Title>Recent documents</Card.Title><Card.Description>Your latest files and updates</Card.Description></div><Chip variant="soft">{documents.length} files</Chip></Card.Header>
                    <Card.Content className="px-0 pb-2">
                      {documents.length ? <div className="divide-y divide-separator">{documents.slice(0,8).map((item) => <div key={item.id} className="flex flex-wrap items-center gap-3 px-6 py-4 transition hover:bg-surface-secondary"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent"><Glyph name="file"/></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{item.name}</p><p className="mt-1 text-xs text-muted">{formatSize(item.size)} · Updated {new Date(item.updatedAt).toLocaleDateString()}</p></div><Chip size="sm" variant="soft" color={item.status === 'active' ? 'success' : item.status === 'archived' ? 'warning' : 'default'}>{item.status}</Chip><DocumentActions documentId={item.id} status={item.status} canManage={!!canManage}/></div>)}</div> : <div className="px-6 py-14 text-center"><Glyph name="file"/><p className="mt-3 text-sm font-semibold">No documents yet</p><p className="mt-1 text-xs text-muted">Upload your first file to get started.</p></div>}
                    </Card.Content>
                  </Card>

                  <div className="grid content-start gap-6">
                    <Card id="folders" className="border border-separator bg-surface shadow-sm">
                      <Card.Header className="flex-row items-center justify-between px-6 pt-6"><div><Card.Title>Folders</Card.Title><Card.Description>Browse by category</Card.Description></div><Chip variant="soft">{folders.length}</Chip></Card.Header>
                      <Card.Content className="px-4 pb-4">{folders.length ? <div className="divide-y divide-separator">{folders.slice(0,7).map((item) => <div key={item.id} className="flex items-center gap-3 px-2 py-3"><span className="grid size-9 place-items-center rounded-lg bg-warning/10 text-warning"><Glyph name="folder"/></span><span className="min-w-0 flex-1 truncate text-sm font-medium">{item.name}</span></div>)}</div> : <p className="px-2 py-3 text-sm text-muted">No folders created yet.</p>}</Card.Content>
                    </Card>
                    {canManage && <Card id="team" className="border border-separator bg-surface shadow-sm"><Card.Header className="px-6 pt-6"><Card.Title>Team & access</Card.Title><Card.Description>Invite teammates to collaborate.</Card.Description></Card.Header><Card.Content className="px-6 pb-6"><OrganizationInvitations organizationId={activeOrganization.id} canInviteAdmin={activeOrganization.role === 'owner'}/></Card.Content></Card>}
                    {archivedDocs.length > 0 && <Card className="border border-separator bg-surface-secondary shadow-none"><Card.Content className="p-4"><p className="text-sm font-semibold">{archivedDocs.length} archived {archivedDocs.length === 1 ? 'document' : 'documents'}</p><p className="mt-1 text-xs text-muted">Archived files are kept out of your active list.</p></Card.Content></Card>}
                  </div>
                </div>
              </>
            )}
            <footer className="mt-10 border-t border-separator py-5 text-xs text-muted">DocVault · Your documents, organized and secure.</footer>
          </div>
        </section>
      </div>
    </main>
  );
}
