'use client';

import { useSyncExternalStore } from 'react';
import { clsx } from 'clsx';
import { DEFAULT_THEME, THEMES, THEME_STORAGE_KEY, type ThemeId } from '@/lib/themes';

const THEME_EVENT = 'falsepay-theme-change';

function subscribe(onChange: () => void) {
  window.addEventListener(THEME_EVENT, onChange);
  return () => window.removeEventListener(THEME_EVENT, onChange);
}

const readTheme = () => (document.documentElement.getAttribute('data-theme') as ThemeId | null) ?? DEFAULT_THEME;

function applyTheme(next: ThemeId) {
  document.documentElement.setAttribute('data-theme', next);
  try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch { /* storage unavailable */ }
  const url = new URL(window.location.href);
  if (url.searchParams.has('theme')) {
    url.searchParams.delete('theme');
    window.history.replaceState(window.history.state, '', url);
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function ThemeSwitcher() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => DEFAULT_THEME);

  return (
    <div role="group" aria-label="Color theme" className="flex items-center gap-0.5 rounded-full border border-line bg-subtle p-0.5">
      {THEMES.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={theme === option.id}
          title={option.description}
          onClick={() => applyTheme(option.id)}
          className={clsx(
            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition',
            theme === option.id ? 'bg-surface text-fg shadow-sm' : 'text-fg-3 hover:text-fg',
          )}
        >
          <span className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10" style={{ background: option.swatch }} />
          <span className="hidden sm:inline">{option.label}</span>
        </button>
      ))}
    </div>
  );
}
