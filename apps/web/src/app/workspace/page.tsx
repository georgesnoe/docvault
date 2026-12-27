import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { and, desc, eq, inArray, or } from 'drizzle-orm';
import {
  IconArchive,
  IconChartBar,
  IconCloudUpload,
  IconFileText,
  IconFolder,
  IconLayoutDashboard,
  IconLock,
  IconLogout2,
  IconUsers,
  IconTrash,
} from '@tabler/icons-react';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import {
  organizationMember,
  organization,
  folder,
  document,
  documentShare,
} from '@/utils/db/schema';
import { signOut } from '@/utils/auth/actions';
import { ThemeToggle } from '@/components/theme-toggle';
import { CreateOrganization } from './create-organization';
import { WorkspaceActions } from './actions';
import { DocumentActions } from './document-actions';
import { OrganizationInvitations } from './invitations';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function statusVariant(status: 'active' | 'archived' | 'deleted') {
  if (status === 'active') return 'default' as const;
  if (status === 'archived') return 'secondary' as const;
  return 'outline' as const;
}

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
  const sharedDocumentIds = activeOrganization && activeOrganization.role !== 'owner' && activeOrganization.role !== 'admin'
    ? (await db.select({ documentId: documentShare.documentId }).from(documentShare).where(eq(documentShare.userId, session.user.id))).map((share) => share.documentId)
    : [];
  const documentVisibility = activeOrganization && activeOrganization.role !== 'owner' && activeOrganization.role !== 'admin'
    ? or(
        eq(document.accessLevel, 'organization'),
        eq(document.uploadedById, session.user.id),
        ...(sharedDocumentIds.length ? [inArray(document.id, sharedDocumentIds)] : []),
      )
    : undefined;
  const documents = activeOrganization
    ? await db
        .select()
        .from(document)
        .where(and(eq(document.organizationId, activeOrganization.id), ...(documentVisibility ? [documentVisibility] : [])))
        .orderBy(desc(document.updatedAt))
        .limit(50)
    : [];
  const activeDocs = documents.filter((item) => item.status === 'active');
  const archivedDocs = documents.filter((item) => item.status === 'archived');
  const deletedDocs = documents.filter((item) => item.status === 'deleted');
  const storageUsed = activeDocs.reduce((total, item) => total + item.size, 0);
  const firstName = session.user.name.trim().split(/\s+/)[0] || 'there';
  const canManage =
    activeOrganization?.role === 'owner' ||
    activeOrganization?.role === 'admin';

  return (
    <SidebarProvider>
      <Sidebar collapsible='icon'>
        <SidebarHeader className='gap-4 p-4'>
          <Link
            href='/'
            className='flex items-center gap-3 px-1'
          >
            <Image
              src='/docvault-icon.png'
              alt='DocVault'
              width={34}
              height={34}
              className='shrink-0 object-contain dark:invert'
            />
            <span className='text-lg font-semibold tracking-tight group-data-[collapsible=icon]:hidden'>
              DocVault
            </span>
          </Link>
          {activeOrganization && (
            <div className='rounded-lg border bg-sidebar-accent/50 p-3 group-data-[collapsible=icon]:hidden'>
              <p className='text-xs text-muted-foreground'>CURRENT WORKSPACE</p>
              <p className='mt-1 truncate text-sm font-medium'>
                {activeOrganization.name}
              </p>
              <p className='mt-1 text-xs capitalize text-muted-foreground'>
                {activeOrganization.role}
              </p>
            </div>
          )}
        </SidebarHeader>
        <SidebarSeparator />
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive
                  render={<a href='#overview' />}
                >
                  <IconLayoutDashboard />
                  <span>Overview</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  render={<Link href='/workspace/documents' />}
                >
                  <IconFileText />
                  <span>Documents</span>
                  <span className='ml-auto text-xs text-muted-foreground'>
                    {documents.length}
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  render={<Link href='/workspace/documents' />}
                >
                  <IconFolder />
                  <span>Folders</span>
                  <span className='ml-auto text-xs text-muted-foreground'>
                    {folders.length}
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {canManage && (
                <SidebarMenuItem>
                  <SidebarMenuButton render={<a href='#team' />}>
                    <IconUsers />
                    <span>Team & access</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              <SidebarMenuItem>
                <SidebarMenuButton
                  render={<Link href='/workspace/documents?status=archived' />}
                >
                  <IconArchive />
                  <span>Archive</span>
                  <span className='ml-auto text-xs text-muted-foreground'>
                    {archivedDocs.length}
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  render={<Link href='/workspace/documents?status=deleted' />}
                >
                  <IconTrash />
                  <span>Trash</span>
                  <span className='ml-auto text-xs text-muted-foreground'>
                    {deletedDocs.length}
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
          <SidebarGroup className='mt-auto'>
            <SidebarGroupLabel>Workspace tools</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton render={<a href='#quick-actions' />}>
                  <IconCloudUpload />
                  <span>Upload files</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton render={<a href='#team' />}>
                  <IconLock />
                  <span>Access control</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <div className='flex items-center gap-3 rounded-lg border p-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:p-1'>
            <Avatar className='size-9'>
              <AvatarFallback>
                {session.user.name.slice(0, 1).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className='min-w-0 flex-1 group-data-[collapsible=icon]:hidden'>
              <p className='truncate text-sm font-medium'>
                {session.user.name}
              </p>
              <p className='truncate text-xs text-muted-foreground'>
                {session.user.email}
              </p>
            </div>
            <form
              action={signOut}
              className='group-data-[collapsible=icon]:hidden'
            >
              <Button
                type='submit'
                variant='ghost'
                size='icon-sm'
                aria-label='Sign out'
                title='Sign out'
              >
                <IconLogout2 />
              </Button>
            </form>
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className='min-w-0'>
        <header className='sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:px-6'>
          <SidebarTrigger />
          <div className='h-4 w-px bg-border' />
          <div className='flex min-w-0 items-center gap-2 text-sm'>
            <span className='hidden text-muted-foreground sm:inline'>
              Workspace
            </span>
            <span className='hidden text-muted-foreground sm:inline'>/</span>
            <span className='truncate font-medium'>Overview</span>
          </div>
          <div className='ml-auto flex items-center gap-2'>
            <ThemeToggle />
            <form
              action={signOut}
              className='md:hidden'
            >
              <Button
                type='submit'
                variant='ghost'
                size='sm'
              >
                Sign out
              </Button>
            </form>
          </div>
        </header>

        <main
          id='overview'
          className='mx-auto w-full max-w-[1600px] flex-1 space-y-6 p-4 md:space-y-8 md:p-6 lg:p-8'
        >
          <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
            <div>
              <p className='text-sm text-muted-foreground'>Your workspace</p>
              <h1 className='mt-1 text-2xl font-semibold tracking-tight md:text-3xl'>
                Good to see you, {firstName}
              </h1>
              <p className='mt-2 text-sm text-muted-foreground'>
                Here’s what’s happening with your documents today.
              </p>
            </div>
            {activeOrganization && (
              <div className='flex items-center gap-2'>
                <Badge
                  variant='outline'
                  className='capitalize'
                >
                  {activeOrganization.role}
                </Badge>
                <span className='text-sm font-medium'>
                  {activeOrganization.name}
                </span>
              </div>
            )}
          </div>

          {!activeOrganization ? (
            <Card>
              <CardHeader>
                <CardTitle>Create your first workspace</CardTitle>
                <CardDescription>
                  Set up a shared space for your team’s documents, folders and
                  access permissions.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CreateOrganization />
              </CardContent>
            </Card>
          ) : (
            <>
              <section className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
                <Card>
                  <CardHeader className='flex-row items-center justify-between space-y-0 pb-2'>
                    <CardDescription>All documents</CardDescription>
                    <IconFileText className='size-4 text-muted-foreground' />
                  </CardHeader>
                  <CardContent>
                    <div className='text-2xl font-semibold tabular-nums'>
                      {documents.length}
                    </div>
                    <p className='mt-1 text-xs text-muted-foreground'>
                      Stored in this workspace
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className='flex-row items-center justify-between space-y-0 pb-2'>
                    <CardDescription>Active files</CardDescription>
                    <IconCloudUpload className='size-4 text-muted-foreground' />
                  </CardHeader>
                  <CardContent>
                    <div className='text-2xl font-semibold tabular-nums'>
                      {activeDocs.length}
                    </div>
                    <p className='mt-1 text-xs text-muted-foreground'>
                      Ready to access
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className='flex-row items-center justify-between space-y-0 pb-2'>
                    <CardDescription>Folders</CardDescription>
                    <IconFolder className='size-4 text-muted-foreground' />
                  </CardHeader>
                  <CardContent>
                    <div className='text-2xl font-semibold tabular-nums'>
                      {folders.length}
                    </div>
                    <p className='mt-1 text-xs text-muted-foreground'>
                      Organized collections
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className='flex-row items-center justify-between space-y-0 pb-2'>
                    <CardDescription>Storage used</CardDescription>
                    <IconChartBar className='size-4 text-muted-foreground' />
                  </CardHeader>
                  <CardContent>
                    <div className='text-2xl font-semibold tabular-nums'>
                      {formatSize(storageUsed)}
                    </div>
                    <p className='mt-1 text-xs text-muted-foreground'>
                      Across active files
                    </p>
                  </CardContent>
                </Card>
              </section>

              <Card id='quick-actions'>
                <CardHeader className='pb-3'>
                  <CardTitle className='text-base'>Quick actions</CardTitle>
                  <CardDescription>
                    Upload a document or create a folder in this workspace.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <WorkspaceActions organizationId={activeOrganization.id} />
                </CardContent>
              </Card>

              <section className='grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.85fr)]'>
                <Card
                  id='documents'
                  className='min-w-0'
                >
                  <CardHeader className='flex-row items-center justify-between'>
                    <div>
                      <Link
                        href='/workspace/documents'
                        className='font-semibold leading-none tracking-tight hover:underline'
                      >
                        Recent documents
                      </Link>
                      <CardDescription>
                        Your latest files and updates
                      </CardDescription>
                    </div>
                    <Badge variant='secondary'>
                      {activeDocs.length} active
                    </Badge>
                  </CardHeader>
                  <CardContent className='px-0'>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className='pl-6'>Name</TableHead>
                          <TableHead>Last updated</TableHead>
                          <TableHead>Size</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className='w-12 pr-6 text-right'>
                            {' '}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {activeDocs.length ? (
                          activeDocs.slice(0, 10).map((item) => (
                            <TableRow key={item.id}>
                              <TableCell className='max-w-[280px] pl-6'>
                                <div className='flex min-w-0 items-center gap-3'>
                                  <span className='flex size-9 shrink-0 items-center justify-center rounded-md bg-muted'>
                                    <IconFileText className='size-4 text-muted-foreground' />
                                  </span>
                                  <Link href={`/workspace/documents/${item.id}`} className='truncate font-medium hover:underline'>
                                    {item.name}
                                  </Link>
                                </div>
                              </TableCell>
                              <TableCell className='whitespace-nowrap text-muted-foreground'>
                                {new Date(item.updatedAt).toLocaleDateString()}
                              </TableCell>
                              <TableCell className='whitespace-nowrap text-muted-foreground'>
                                {formatSize(item.size)}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant={statusVariant(item.status)}
                                  className='capitalize'
                                >
                                  {item.status}
                                </Badge>
                              </TableCell>
                              <TableCell className='pr-4'>
                                <DocumentActions
                                  documentId={item.id}
                                  status={item.status}
                                  canManage={!!canManage}
                                />
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell
                              colSpan={5}
                              className='h-32 text-center text-muted-foreground'
                            >
                              No documents yet. Upload your first file to get
                              started.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>

                <div className='space-y-6'>
                  <Card id='folders'>
                    <CardHeader className='flex-row items-center justify-between'>
                      <div>
                        <CardTitle>Folders</CardTitle>
                        <CardDescription>
                          Browse your collections
                        </CardDescription>
                      </div>
                      <Badge variant='secondary'>{folders.length}</Badge>
                    </CardHeader>
                    <CardContent className='space-y-1'>
                      {folders.length ? (
                        folders.slice(0, 8).map((item) => (
                          <div
                            key={item.id}
                            className='flex items-center gap-3 rounded-md px-2 py-2 hover:bg-muted/60'
                          >
                            <IconFolder className='size-4 text-muted-foreground' />
                            <span className='min-w-0 flex-1 truncate text-sm font-medium'>
                              {item.name}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className='py-2 text-sm text-muted-foreground'>
                          No folders created yet.
                        </p>
                      )}
                    </CardContent>
                  </Card>
                  {canManage && (
                    <Card id='team'>
                      <CardHeader>
                        <CardTitle>Team & access</CardTitle>
                        <CardDescription>
                          Invite teammates and manage pending invitations.
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <OrganizationInvitations
                          organizationId={activeOrganization.id}
                          canInviteAdmin={activeOrganization.role === 'owner'}
                        />
                      </CardContent>
                    </Card>
                  )}
                  <Card id='archive'>
                    <CardHeader className='flex-row items-center justify-between'>
                      <div>
                        <CardTitle>Archive</CardTitle>
                        <CardDescription>
                          Documents removed from the active workspace.
                        </CardDescription>
                      </div>
                      <Badge variant='secondary'>{archivedDocs.length}</Badge>
                    </CardHeader>
                    <CardContent className='space-y-2'>
                      {archivedDocs.length ? (
                        archivedDocs.slice(0, 8).map((item) => (
                          <div
                            key={item.id}
                            className='flex items-center gap-2 border-b pb-2 last:border-0'
                          >
                            <IconFileText className='size-4 shrink-0 text-muted-foreground' />
                            <span className='min-w-0 flex-1 truncate text-sm'>
                              {item.name}
                            </span>
                            <DocumentActions
                              documentId={item.id}
                              status='archived'
                              canManage={!!canManage}
                            />
                          </div>
                        ))
                      ) : (
                        <p className='py-2 text-sm text-muted-foreground'>
                          Archived documents will appear here.
                        </p>
                      )}
                    </CardContent>
                  </Card>
                  <Card id='trash'>
                    <CardHeader className='flex-row items-center justify-between'>
                      <div>
                        <CardTitle>Trash</CardTitle>
                        <CardDescription>
                          Restore deleted files or permanently remove them.
                        </CardDescription>
                      </div>
                      <Badge variant='secondary'>{deletedDocs.length}</Badge>
                    </CardHeader>
                    <CardContent className='space-y-2'>
                      {deletedDocs.length ? (
                        deletedDocs.slice(0, 8).map((item) => (
                          <div
                            key={item.id}
                            className='flex items-center gap-2 border-b pb-2 last:border-0'
                          >
                            <IconTrash className='size-4 shrink-0 text-muted-foreground' />
                            <span className='min-w-0 flex-1 truncate text-sm'>
                              {item.name}
                            </span>
                            <DocumentActions
                              documentId={item.id}
                              status='deleted'
                              canManage={!!canManage}
                            />
                          </div>
                        ))
                      ) : (
                        <p className='py-2 text-sm text-muted-foreground'>
                          Trash is empty.
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </section>
            </>
          )}
          <footer className='border-t pt-5 text-xs text-muted-foreground'>
            DocVault · Your documents, organized and secure.
          </footer>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
