'use client';

import { Moon, Sun } from 'lucide-react';
import { NotificationBell } from '@/components/NotificationBell';
import { useGlobalContext } from '@/contexts/GlobalContext';

interface HeaderProps {
  title: string;
  children?: React.ReactNode;
}

export function Header({ title, children }: HeaderProps) {
  const { theme, toggleTheme } = useGlobalContext();

  return (
    <header className="h-16 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-white/5 flex items-center justify-between px-8 shrink-0">
      <div className="flex items-center gap-4">
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">{title}</h2>
      </div>
      <div className="flex items-center gap-4">
        {children}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
        <NotificationBell />
      </div>
    </header>
  );
}
