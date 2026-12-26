'use client';

import { Button } from '@heroui/react';

export function ThemeToggle() {
  function toggle() {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('docvault-theme', next ? 'dark' : 'light');
  }

  return (
    <Button isIconOnly variant="secondary" size="md" onPress={toggle} aria-label="Toggle color theme" className="border-default bg-surface text-foreground">
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v18"/></svg>
    </Button>
  );
}
