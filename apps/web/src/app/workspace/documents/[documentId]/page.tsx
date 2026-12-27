import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { IconLogout2 } from '@tabler/icons-react';
import { getCurrentSession } from '@/utils/auth/session';
import { db } from '@/utils/db/config';
import { organizationMember, organization, document } from '@/utils/db/schema';
import { signOut } from '@/utils/auth/actions';
import { ThemeToggle } from '@/components/theme-toggle';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DocumentDetail } from './document-detail';

export default async function DocumentDetailPage({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const { documentId } = await params;
  const session = await getCurrentSession();
  if (!session) redirect('/login');

  const memberships = await db
    .select({ id: organization.id, name: organization.name, role: organizationMember.role })
    .from(organizationMember)
    .innerJoin(organization, eq(organization.id, organizationMember.organizationId))
    .where(eq(organizationMember.userId, session.user.id));
  const membership = memberships[0];
  if (!membership) redirect('/workspace');
  const [documentRecord] = await db.select({ uploadedById: document.uploadedById }).from(document).where(eq(document.id, documentId)).limit(1);
  const canManageDocument = membership.role === 'owner' || membership.role === 'admin' || documentRecord?.uploadedById === session.user.id;

  return (
    <div className='min-h-screen bg-background'>
      <header className='sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur md:px-6'>
        <Link href='/workspace' className='flex items-center gap-2 text-sm font-medium'>
          <Image src='/docvault-icon.png' alt='DocVault' width={28} height={28} className='object-contain dark:invert' />
          <span className='hidden sm:inline'>DocVault</span>
        </Link>
        <span className='text-muted-foreground'>/</span>
        <span className='truncate text-sm text-muted-foreground'>{membership.name}</span>
        <div className='ml-auto flex items-center gap-2'>
          <ThemeToggle />
          <Avatar className='size-8'><AvatarFallback>{session.user.name.slice(0, 1).toUpperCase()}</AvatarFallback></Avatar>
          <form action={signOut}><Button type='submit' variant='ghost' size='icon' aria-label='Sign out'><IconLogout2 /></Button></form>
        </div>
      </header>
      <DocumentDetail documentId={documentId} canManage={canManageDocument} />
    </div>
  );
}
