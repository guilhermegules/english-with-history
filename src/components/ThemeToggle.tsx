import React, { useEffect, useState } from 'react';
import { BookOpen, Moon, Sun } from 'lucide-react';
import { getTheme, setTheme as persistTheme, type ThemeMode } from '../lib/storage';

export default function ThemeToggle() {
  const [theme, setThemeState] = useState<ThemeMode>('paper');

  useEffect(() => {
    setThemeState(getTheme());
  }, []);

  function handleChange(next: ThemeMode) {
    setThemeState(next);
    persistTheme(next);
  }

  return (
    <div
      className="flex items-center rounded-md border border-paper-border bg-paper-surface p-0.5"
      role="group"
      aria-label="Reading theme"
    >
      {(
        [
          { id: 'paper', label: 'Paper', icon: Sun },
          { id: 'sepia', label: 'Sepia', icon: BookOpen },
          { id: 'dark', label: 'Dark', icon: Moon },
        ] as const
      ).map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => handleChange(id)}
          aria-label={label}
          title={label}
          className={`rounded p-1.5 transition ${
            theme === id
              ? 'bg-paper-bg text-paper-ink shadow-sm'
              : 'text-paper-muted hover:text-paper-ink'
          }`}
        >
          <Icon className="h-3.5 w-3.5" />
        </button>
      ))}
    </div>
  );
}
