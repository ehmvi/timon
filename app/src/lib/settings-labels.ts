/**
 * How the Settings dialog names its categories and tabs, and reads the hidden
 * keywords of its search. Shared with the search box (`lib/search-box/`), so
 * that a tab is called the same in both and the box finds what the dialog's
 * own search finds.
 */
import { t } from './i18n';
import type { SettingsCategoryId, SettingsTab } from './settings-layout';

export function categoryLabel(id: SettingsCategoryId): string {
  return t(`settingsDialog.category.${id}`);
}

/** A hidden-keyword entry of the locale files; none when the key is not there. */
export function keywordsOf(key: string): string[] {
  const value = t(key);
  return value === key ? [] : [value];
}

export function tabLabel(category: SettingsCategoryId, tab: SettingsTab): string {
  if (tab.kind === 'plugin') {
    // A plugin pane filed in a category is named after its tab, as `settingsPath()` names it,
    // not after the plugin ("Updates", not "Timon updates").
    if (category === 'plugins') return tab.label;
    const key = `settingsDialog.tab.${category}.${tab.id}`;
    const named = t(key);
    return named === key ? tab.label : named;
  }
  if (tab.kind === 'rows' && tab.ownerLabel) return tab.ownerLabel;
  return t(`settingsDialog.tab.${category}.${tab.id}`);
}
