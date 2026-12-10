'use client';

/**
 * One search box for the whole app (Worklist direction, C1), and the one
 * listener of the app's keys (C2, `lib/keys.ts`). Mounted once on the root
 * layout, beside the Settings dialog: Agents, Chat and Multichat paint their
 * own frame, so no slot of `(main)` would reach every page.
 *
 * The box opens with Mod+K from any page, field included, or with the
 * `timon:open-search` event (`openSearch()` of `lib/keys`), which is what the
 * frame's "Search" button sends, on a phone too. Its window and its sources
 * load the first time it opens.
 */
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import dynamic from 'next/dynamic';
import { useMe } from '@/hooks/use-me';
import { currentKeyPlatform, installKeys, OPEN_SEARCH_EVENT, type KeyPlatform } from '@/lib/keys';

const SearchBoxPanel = dynamic(() => import('./search-box-panel').then((m) => m.SearchBoxPanel), { ssr: false });

export function SearchBoxHost(): ReactElement | null {
  const me = useMe();
  const signedIn = !!me?.user;
  const [open, setOpen] = useState(false);
  // Mounted on the first opening and kept: closing animates, reopening is at once.
  const [loaded, setLoaded] = useState(false);
  const [platform, setPlatform] = useState<KeyPlatform>('other');
  useEffect(() => { setPlatform(currentKeyPlatform()); }, []);

  const show = useCallback(() => { setLoaded(true); setOpen(true); }, []);
  const toggle = useCallback(() => {
    setLoaded(true);
    setOpen((was) => !was);
  }, []);

  useEffect(() => {
    if (!signedIn) return;
    const uninstall = installKeys({ platform, toggleSearch: toggle });
    window.addEventListener(OPEN_SEARCH_EVENT, show);
    return () => {
      uninstall();
      window.removeEventListener(OPEN_SEARCH_EVENT, show);
    };
  }, [signedIn, platform, toggle, show]);

  if (!signedIn || !loaded) return null;
  return <SearchBoxPanel open={open} onOpenChange={setOpen} platform={platform} />;
}
