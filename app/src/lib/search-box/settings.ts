'use client';

/**
 * The Settings tabs and single settings the search box finds: the Settings
 * dialog's own search (`lib/settings-search.ts`) over the dialog's own layout
 * (`buildSettingsLayout`), with its names (`lib/settings-labels.ts`). So the
 * box finds exactly what the dialog's search field finds, hidden keywords
 * included.
 *
 * The layout's inputs are read here as the dialog reads them
 * (`settings-dialog.tsx`, `SettingsPanel`): the rows and the plugins'
 * catalogue, asked for when the box opens, and what the app already holds.
 */
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { isPageSurfaceAllowed, isZoneVisible, useCapabilities } from '@/lib/capabilities';
import { useMe } from '@/hooks/use-me';
import { actingUser } from '@/lib/auth';
import { providerAccess } from '@/lib/provider-access';
import { desktopBridge } from '@/lib/desktop';
import { t } from '@/lib/i18n';
import { useSlotEntries } from '@/lib/plugin-host/render';
import { SETTINGS_GROUP_TO_SLOT } from '@/lib/plugin-host/settings-slots';
import { slotEntries, slotVersion, subscribeSlots } from '@/lib/plugin-host/slots';
import { buildSettingsLayout, isRowListed, type SettingsCategoryId } from '@/lib/settings-layout';
import type { Setting } from '@/components/settings/settings-row';
import { searchSettings, searchTerms } from '@/lib/settings-search';
import { settingCopy } from '@/lib/settings-copy';
import { categoryLabel, keywordsOf, tabLabel } from '@/lib/settings-labels';
import { pluginCategoryItems, type PluginCatalogRow } from '@/lib/settings-plugin-categories';
import { pluginGalleryLabel } from '@/lib/plugin-gallery';
import type { SearchItem } from './rank';

export type SettingsItem = SearchItem & { category: SettingsCategoryId; tab: string };

type SettingRow = Setting;

async function readJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    return res.ok ? await res.json() as T : null;
  } catch {
    return null;
  }
}

/** Empty for a viewer who may not open Settings, and before anything is typed. */
export function useSettingsResults(open: boolean, query: string): SettingsItem[] {
  const caps = useCapabilities();
  const me = useMe();
  const allowed = caps !== null && isPageSurfaceAllowed(caps, '/settings');
  const includeAdvanced = isZoneVisible(caps, 'settings.advanced');
  const [rows, setRows] = useState<SettingRow[]>([]);
  const [catalog, setCatalog] = useState<PluginCatalogRow[]>([]);
  const [desktop, setDesktop] = useState(false);
  useEffect(() => { setDesktop(Boolean(desktopBridge()?.uninstall)); }, []);
  useEffect(() => {
    if (!open || !allowed) return;
    let alive = true;
    void Promise.all([
      readJson<{ settings?: SettingRow[] }>('/api/ui/settings'),
      readJson<{ plugins?: PluginCatalogRow[] }>('/api/ui/plugins'),
    ]).then(([settings, plugins]) => {
      if (!alive) return;
      // A read that failed keeps what was read before: tabs are still found by name.
      if (settings) setRows(settings.settings ?? []);
      if (plugins) setCatalog(plugins.plugins ?? []);
    });
    return () => { alive = false; };
  }, [open, allowed]);

  const sectionEntries = useSlotEntries('settings.section');
  const slotsAt = useSyncExternalStore(subscribeSlots, slotVersion, slotVersion);
  const pluginStates = useMemo(() => new Map(catalog.map((row) => [row.id, row.state])), [catalog]);
  const layout = useMemo(() => {
    void slotsAt;
    return buildSettingsLayout({
      rows,
      includeAdvanced,
      pluginStates,
      pluginLabels: new Map(catalog.map((row) => [row.id, pluginGalleryLabel(row)])),
      plugins: pluginCategoryItems(sectionEntries, catalog).flatMap((item) => (
        item.plugin ? [{ id: item.plugin.id, origin: item.plugin.origin, label: item.plugin.label }] : []
      )),
      graftedGroups: new Set(Object.entries(SETTINGS_GROUP_TO_SLOT)
        .filter(([, slot]) => slotEntries(slot).length > 0)
        .map(([group]) => group)),
      desktop,
      secrets: slotEntries('page').some((entry) => entry.key === '/secrets'),
      superadmin: actingUser(me)?.is_superadmin === true,
      providers: providerAccess(me) ?? undefined,
    });
  }, [rows, catalog, pluginStates, includeAdvanced, sectionEntries, slotsAt, desktop, me]);

  return useMemo(() => {
    if (!allowed || searchTerms(query).length === 0) return [];
    const found = searchSettings({
      query,
      layout,
      rows: rows.filter((row) => isRowListed(row, { includeAdvanced, pluginStates })),
      categoryLabel,
      tabLabel,
      rowCopy: (row) => ({
        label: settingCopy(row.key, 'label', row.label),
        description: settingCopy(row.key, 'description', row.description),
      }),
      rowKeywords: (key) => keywordsOf(`settingsSearch.rowKeywords.${key}`),
      tabKeywords: (category, tab) => keywordsOf(`settingsSearch.tabKeywords.${category}.${tab.id}`),
    });
    const byKey = new Map(rows.map((row) => [row.key, row]));
    const settingsWord = t('searchBox.where.settings');
    // `floor`: the dialog's search found them, by words the box does not see.
    const tabs: SettingsItem[] = found.tabs.map((hit) => ({
      id: `settingsTab:${hit.category}/${hit.tab.id}`,
      kind: 'settingsTab',
      label: tabLabel(hit.category, hit.tab),
      where: `${settingsWord} › ${categoryLabel(hit.category)}`,
      keywords: hit.via,
      floor: 1,
      category: hit.category,
      tab: hit.tab.id,
    }));
    const single: SettingsItem[] = found.rows.map((hit) => {
      const row = byKey.get(hit.key);
      const description = row ? settingCopy(row.key, 'description', row.description) : null;
      return {
        id: `setting:${hit.key}`,
        kind: 'setting',
        label: row ? settingCopy(row.key, 'label', row.label) : hit.key,
        where: `${settingsWord} › ${categoryLabel(hit.category)} › ${tabLabel(hit.category, hit.tab)}`,
        keywords: [description ?? '', hit.key],
        floor: 1,
        category: hit.category,
        tab: hit.tab.id,
      };
    });
    return [...tabs, ...single];
  }, [allowed, query, layout, rows, includeAdvanced, pluginStates]);
}
