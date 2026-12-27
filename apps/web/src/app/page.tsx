import Link from 'next/link';
import { IconArrowUpRight, IconCheck, IconFileText, IconFolder, IconLock, IconUsers } from '@tabler/icons-react';
import { Brand } from '@/components/brand';
import { buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const features = [
  { icon: IconFolder, title: 'Organized workspaces', description: 'Keep company files structured by organization and folder.' },
  { icon: IconLock, title: 'Controlled access', description: 'Give teammates the right level of access with clear roles.' },
  { icon: IconUsers, title: 'Built for collaboration', description: 'Bring your team together around a shared source of truth.' },
];

export default function Home() {
  return <main className="min-h-svh bg-background text-foreground">
    <header className="border-b"><nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8"><Brand/><div className="flex items-center gap-2"><Link href="/login" className={buttonVariants({ variant: 'ghost' })}>Sign in</Link><Link href="/sign-up" className={buttonVariants()}>Create account</Link></div></nav></header>
    <section className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-[1fr_0.95fr] md:items-center md:px-8 md:py-24">
      <div><Badge variant="secondary" className="mb-5">DOCUMENT MANAGEMENT, MADE CLEAR</Badge><h1 className="max-w-2xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">A better home for your team’s documents.</h1><p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">Keep important files organized, control who can access them, and find what your team needs without the clutter.</p><div className="mt-8 flex flex-wrap gap-3"><Link href="/sign-up" className={buttonVariants({ size: 'lg' })}>Get started <IconArrowUpRight data-icon="inline-end"/></Link><Link href="/login" className={buttonVariants({ variant: 'outline', size: 'lg' })}>Sign in to DocVault</Link></div><div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground"><span className="flex items-center gap-2"><IconCheck className="size-4"/>Organization workspaces</span><span className="flex items-center gap-2"><IconCheck className="size-4"/>Role-based access</span><span className="flex items-center gap-2"><IconCheck className="size-4"/>Version history</span></div></div>
      <Card className="overflow-hidden shadow-lg shadow-black/5"><CardHeader className="flex-row items-center justify-between border-b"><div><CardTitle>Workspace overview</CardTitle><CardDescription>One organized space for your team</CardDescription></div><Badge>Private</Badge></CardHeader><CardContent className="space-y-1 p-4">
        {['Company documents','Finance & reports','People operations','Policies & procedures'].map((name,index)=><div key={name} className="flex items-center gap-4 rounded-lg px-3 py-3 transition-colors hover:bg-muted/60"><span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted"><IconFolder className="size-5 text-muted-foreground"/></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{name}</p><p className="mt-1 text-xs text-muted-foreground">{[24,18,12,31][index]} documents</p></div><IconFileText className="size-4 text-muted-foreground"/></div>)}
      </CardContent></Card>
    </section>
    <section className="mx-auto grid max-w-7xl gap-4 px-5 pb-20 md:grid-cols-3 md:px-8">{features.map(({icon:Icon,title,description})=><Card key={title} className="shadow-none"><CardHeader><span className="mb-2 flex size-10 items-center justify-center rounded-md bg-muted"><Icon className="size-5"/></span><CardTitle className="text-base">{title}</CardTitle><CardDescription className="leading-6">{description}</CardDescription></CardHeader></Card>)}</section>
    <footer className="border-t"><div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between md:px-8"><Brand compact/><span>Secure documents. Clear collaboration.</span></div></footer>
  </main>;
}
