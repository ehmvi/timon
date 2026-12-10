'use client';

import { useLayoutEffect, useRef, type ReactElement } from 'react';
import { NavChromeProvider } from '@/components/nav-link';
import { PluginBoundary } from '@/lib/plugin-host/plugin-boundary';
import type { SlotEntry } from '@/lib/plugin-host/slots';
import { setProbedNavLabel, useUnnamedNavEntries } from '@/lib/search-box/pages';

/**
 * Reads the label of a `nav.item` entry that states it only in what it paints
 * (a third-party plugin's own link, an entry registered by hand), the way the
 * menu's editor does (`nav-items.tsx`, `EntryRow`): painted as an inert row,
 * out of sight and out of the accessibility tree, its text read once laid out.
 */
function Probe({ entry }: { entry: SlotEntry }): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  const { Component } = entry;
  useLayoutEffect(() => {
    const text = box.current?.textContent?.replace(/\s+/g, ' ').trim();
    if (entry.key && text) setProbedNavLabel(entry.key, text);
  });
  return (
    <div ref={box}>
      <NavChromeProvider value={{ expanded: true, forceLabel: true, editRow: true }}>
        <PluginBoundary pluginId={entry.pluginId}><Component /></PluginBoundary>
      </NavChromeProvider>
    </div>
  );
}

export function NavLabelProbe(): ReactElement | null {
  const entries = useUnnamedNavEntries();
  const root = useRef<HTMLDivElement>(null);
  // React 18 has no `inert` prop.
  useLayoutEffect(() => { root.current?.setAttribute('inert', ''); });
  if (entries.length === 0) return null;
  return (
    <div ref={root} hidden aria-hidden>
      {entries.map((entry) => <Probe key={entry.id} entry={entry} />)}
    </div>
  );
}
