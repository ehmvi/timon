'use client';

/**
 * The interface mode, Basic or Expert (`lib/ui-mode.ts`), for the whole app.
 *
 * Read from the account's own layout row, seeded by the server render so the
 * first paint already has it (`<html data-ui-mode>` too). A change paints at
 * once, on `<html>` and in every consumer, and is written to the row; nothing
 * else is touched, so switching back loses nothing.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useStoredLayout } from '@/hooks/use-stored-layout';
import { useWorkspaceLayout } from '@/components/workspace-layout-provider';
import { sharedUiModeScope } from '@/lib/workspace-scope';
import { DEFAULT_UI_MODE, UI_MODE_ATTRIBUTE, isExpertOnlyRoute, uiModeOf, type UiMode } from '@/lib/ui-mode';
import { t } from '@/lib/i18n';

type UiModeValue = { mode: UiMode; setMode: (next: UiMode) => void };

// Outside the provider (login, the lock screen) the interface is the one it
// always was, and there is nothing to switch.
const Context = createContext<UiModeValue>({ mode: DEFAULT_UI_MODE, setMode: () => {} });

export const useUiMode = () => useContext(Context);

/** The mode row's scope the server derived, for the account it rendered. */
export type UiModeScopeSeed = { owner: string; scope: string } | null;

export function UiModeProvider({ initialMode, seededScope, children }: {
  initialMode: UiMode;
  seededScope: UiModeScopeSeed;
  children?: ReactNode;
}) {
  const { owner } = useWorkspaceLayout();
  const [derived, setDerived] = useState<{ owner: string; scope: string } | null>(seededScope);
  useEffect(() => {
    if (!owner) return;
    let alive = true;
    void sharedUiModeScope(owner).then((scope) => { if (alive) setDerived({ owner, scope }); });
    return () => { alive = false; };
  }, [owner]);
  const scope = owner && derived?.owner === owner ? derived.scope : null;
  const { raw, update } = useStoredLayout(scope);
  const stored = uiModeOf(raw);
  // A click before the row has been read paints all the same; the row's
  // answer takes over as soon as it changes.
  const [picked, setPicked] = useState<UiMode | null>(null);
  useEffect(() => { setPicked(null); }, [raw]);
  const mode = picked ?? stored ?? (scope ? initialMode : DEFAULT_UI_MODE);

  useEffect(() => {
    try { document.documentElement.setAttribute(UI_MODE_ATTRIBUTE, mode); } catch { /* ignore */ }
  }, [mode]);

  const router = useRouter();
  const pathname = usePathname();
  const where = useRef(pathname);
  where.current = pathname;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const apply = useCallback((next: UiMode) => {
    setPicked(next);
    void update((prev) => ({ ...(prev && typeof prev === 'object' ? prev : {}), mode: next }));
  }, [update]);

  const setMode = useCallback((next: UiMode) => {
    if (next === modeRef.current) return;
    apply(next);
    // Basic → Expert: every Basic page exists in Expert, the page stays.
    if (next !== 'basic') return;
    const from = where.current;
    if (!from || !isExpertOnlyRoute(from)) return;
    // The page is not part of Basic: the Cockpit opens, and the way back is one click.
    const search = typeof window !== 'undefined' ? window.location.search : '';
    router.push('/');
    toast(t('modeSwitch.staysExpert'), {
      id: 'ui-mode-switch',
      action: {
        label: t('modeSwitch.backToExpert'),
        onClick: () => {
          apply('expert');
          router.push(`${from}${search}`);
        },
      },
    });
  }, [apply, router]);

  const value = useMemo(() => ({ mode, setMode }), [mode, setMode]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
