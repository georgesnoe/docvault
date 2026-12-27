'use client';

import { IconMoon, IconSun } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';

export function ThemeToggle() {
  function toggle() {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('docvault-theme', next ? 'dark' : 'light');
  }
  return <Button type="button" variant="ghost" size="icon" onClick={toggle} aria-label="Toggle color theme" title="Toggle color theme"><IconMoon className="dark:hidden"/><IconSun className="hidden dark:block"/></Button>;
}
