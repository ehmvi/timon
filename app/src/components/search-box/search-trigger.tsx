'use client';

/**
 * The button that opens the search box (charter v1.6.0, `search-trigger`).
 * It sends `openSearch()` and nothing else: the box, its listener and its
 * Mod+K live in `search-box-host.tsx`, so a trigger and the key open the very
 * same window.
 *
 * - `topbar`: a pill on the well, with the magnifier and the key. Its corner
 *   is the theme's control radius: a pill under Timon, the kit's square-ish
 *   control under Graphite. In a small window (below `lg`) the key goes and
 *   the pill shrinks to an icon button, so the band never crowds the agents.
 * - `drawer`: a full-width row of the phone's drawer, labelled, since a touch
 *   screen has no key to show.
 */
import type { ReactElement } from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n';
import { openSearch } from '@/lib/keys';
import { useAriaKeyShortcuts, useKeyPlatform } from '@/lib/keys-hooks';
import { Kbd } from './kbd';

export type SearchTriggerProps = {
  variant: 'topbar' | 'drawer';
  /** Runs before the box opens: the drawer closes itself first. */
  onBeforeOpen?: () => void;
  className?: string;
};

export function SearchTrigger({ variant, onBeforeOpen, className }: SearchTriggerProps): ReactElement {
  // The server renders the non-Mac caps; the first client render switches to ⌘ without a mismatch.
  const platform = useKeyPlatform();
  const shortcuts = useAriaKeyShortcuts('open-search');
  const open = () => {
    onBeforeOpen?.();
    openSearch();
  };

  if (variant === 'drawer') {
    return (
      <button
        type="button"
        onClick={open}
        aria-keyshortcuts={shortcuts}
        data-search-trigger="drawer"
        className={cn(
          'flex min-h-[44px] w-full shrink-0 items-center gap-3 rounded-xl bg-[var(--well)] px-3 text-left text-ui text-muted-foreground transition-colors',
          'hover:bg-[hsl(var(--surface-4))] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          className,
        )}
      >
        <Search className="size-4 shrink-0" aria-hidden />
        <span className="min-w-0 flex-1 truncate">{t('searchBox.title')}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={open}
      aria-label={t('searchBox.label')}
      aria-keyshortcuts={shortcuts}
      title={t('searchBox.label')}
      data-search-trigger="topbar"
      className={cn(
        'relative z-10 inline-flex size-8 shrink-0 items-center justify-center gap-2 rounded-[var(--radius-control,calc(var(--radius)*0.8))] bg-[var(--well)] px-0 text-muted-foreground transition-colors',
        'hover:bg-[hsl(var(--surface-4))] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        'lg:w-auto lg:justify-start lg:pl-2.5 lg:pr-1.5',
        className,
      )}
    >
      <Search className="size-3.5 shrink-0" aria-hidden />
      <Kbd id="open-search" platform={platform} className="hidden lg:inline-flex" />
    </button>
  );
}
