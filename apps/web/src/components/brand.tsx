import Image from 'next/image';
import Link from 'next/link';

export function Brand({ compact = false, href = '/' }: { compact?: boolean; href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-3">
      <Image src="/docvault-icon.png" alt="DocVault" width={compact ? 34 : 42} height={compact ? 34 : 42} priority className="shrink-0 object-contain dark:invert" />
      {!compact && <span className="text-xl font-bold tracking-tight text-foreground">DocVault</span>}
    </Link>
  );
}
