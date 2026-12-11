'use client';

/**
 * What the search box lists and what choosing a row does. Loaded the first
 * time the box opens (`search-box-host.tsx`): it reads the daemon, the
 * navigation's registry and the Settings index, which no page needs before.
 *
 * Everything a row does is something the app already does: the task form, the
 * agent editor, the theme, the Settings address, a page's route, a chat.
 */
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Bot, CircleUser, FolderKanban, Keyboard, ListChecks, ListPlus, MessageSquare, Moon, PanelLeft, Settings,
  SlidersHorizontal, Sun, UserPlus, type LucideIcon,
} from 'lucide-react';
import { useOptionalColorScheme } from '@/components/theme-provider';
import { useMobile } from '@/hooks/use-mobile';
import { openAgentEditor } from '@/components/agent-editor/agent-editor-modal';
import { isPageSurfaceAllowed, useCapabilities } from '@/lib/capabilities';
import { useSettingsNavigation } from '@/lib/settings-navigation';
import { openChat } from '@/lib/chat-navigation';
import { chatHref } from '@/lib/chat-island-params';
import { t } from '@/lib/i18n';
import { allKeys, KEY_SCOPES, TOGGLE_SIDEBAR_EVENT, type KeyPlatform } from '@/lib/keys';
import { listKeys, listSearch, type SearchItem } from '@/lib/search-box/rank';
import { useSearchPages, type SearchPage } from '@/lib/search-box/pages';
import { useSettingsResults, type SettingsItem } from '@/lib/search-box/settings';
import { SearchBox } from './search-box';
import { NavLabelProbe } from './nav-label-probe';
import { useSearchSources, type AgentItem, type ProjectItem, type WorkSearchItem } from './use-search-sources';

// Loaded when asked for: the form is heavy and most pages never open it from here.
const TaskFormModal = dynamic(() => import('@/components/task-form-modal').then((m) => m.TaskFormModal), { ssr: false });

type ActionId = 'newTask' | 'newAgent' | 'theme' | 'settings' | 'sidebar' | 'keys' | 'profile';
type ActionItem = SearchItem & { action: ActionId; icon: LucideIcon };
type PageItem = SearchItem & { href: string; icon: LucideIcon };
type KeyItem = SearchItem & { scope: string };

export function SearchBoxPanel({ open, onOpenChange, platform }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  platform: KeyPlatform;
}): ReactElement {
  const router = useRouter();
  const scheme = useOptionalColorScheme();
  const phone = useMobile();
  const caps = useCapabilities();
  const settings = useSettingsNavigation();
  const [query, setQueryState] = useState('');
  const [keysMode, setKeysMode] = useState(false);
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const keepFocusRef = useRef(false);

  const setQuery = useCallback((next: string) => setQueryState(next), []);
  // Each opening starts afresh, on the actions and the recent work; before the
  // paint, and not at closing, which would swap the list under its fade.
  useLayoutEffect(() => {
    if (!open) return;
    setQueryState('');
    setKeysMode(false);
  }, [open]);
  const changeOpen = onOpenChange;

  const pages = useSearchPages();
  const sources = useSearchSources(open && !keysMode, keysMode ? '' : query);
  const settingsItems = useSettingsResults(open && !keysMode, keysMode ? '' : query);

  const pageItems = useMemo<PageItem[]>(() => pages.map((page: SearchPage) => ({
    id: page.id,
    kind: 'page',
    label: page.label,
    where: t(`searchBox.group.${page.group}`),
    keywords: [page.href.slice(1)],
    href: page.href,
    icon: page.icon,
  })), [pages]);

  const dark = scheme?.scheme !== 'light';
  const may = (route: string) => caps !== null && isPageSurfaceAllowed(caps, route);
  const canTask = may('/kanban');
  const canAgent = may('/agents');
  const canSettings = may('/settings');
  const actions = useMemo<ActionItem[]>(() => {
    const action = (id: ActionId, labelKey: string, whereKey: string, icon: LucideIcon, key?: SearchItem['key']): ActionItem => ({
      id: `action:${id}`, kind: 'action', action: id, label: t(labelKey), where: t(whereKey), icon, key,
    });
    return [
      ...(canTask ? [action('newTask', 'searchBox.action.newTask', 'searchBox.actionWhere.newTask', ListPlus)] : []),
      ...(canAgent ? [action('newAgent', 'searchBox.action.newAgent', 'searchBox.actionWhere.newAgent', UserPlus)] : []),
      ...(scheme ? [action('theme', dark ? 'searchBox.action.themeLight' : 'searchBox.action.themeDark', 'searchBox.actionWhere.theme', dark ? Sun : Moon)] : []),
      // On a phone the search box is opened from the drawer, which it closes,
      // and the rail ignores the toggle while its drawer is closed.
      ...(phone ? [] : [action('sidebar', 'searchBox.action.toggleSidebar', 'searchBox.actionWhere.sidebar', PanelLeft, 'toggle-sidebar')]),
      ...(canSettings ? [action('settings', 'searchBox.action.openSettings', 'searchBox.actionWhere.settings', Settings)] : []),
      action('profile', 'searchBox.action.profile', 'searchBox.actionWhere.profile', CircleUser),
      action('keys', 'searchBox.action.keys', 'searchBox.actionWhere.keys', Keyboard),
    ];
  }, [canTask, canAgent, canSettings, scheme, dark, phone]);

  const keyItems = useMemo<KeyItem[]>(() => allKeys().map((spec) => ({
    id: `key:${spec.id}`,
    kind: 'key',
    label: t(spec.labelKey),
    // The group's title already says where; the scope still answers a query.
    where: '',
    keywords: [t(`searchBox.scope.${spec.scope}`)],
    key: spec.id,
    scope: spec.scope,
  })), []);

  const sections = useMemo(() => (keysMode
    ? listKeys(query, keyItems, KEY_SCOPES)
    : listSearch(query, {
      actions, pages: pageItems, agents: sources.agents, work: sources.work, projects: sources.projects, settings: settingsItems,
    })
  ), [keysMode, query, keyItems, actions, pageItems, sources, settingsItems]);

  const sectionTitle = useCallback((id: string) => (
    keysMode ? t(`searchBox.scope.${id}`) : t(`searchBox.section.${id}`)
  ), [keysMode]);

  const iconOf = useCallback((item: SearchItem): LucideIcon => {
    switch (item.kind) {
      case 'page': return (item as PageItem).icon;
      case 'action': return (item as ActionItem).icon;
      case 'agent': return Bot;
      case 'project': return FolderKanban;
      case 'work': return (item as WorkSearchItem).work.kind === 'task' ? ListChecks : MessageSquare;
      case 'settingsTab': return Settings;
      case 'setting': return SlidersHorizontal;
      case 'key': return Keyboard;
    }
  }, []);

  const runAction = (id: ActionId) => {
    switch (id) {
      case 'newTask': setTaskFormOpen(true); return;
      case 'newAgent': openAgentEditor({ isNew: true }); return;
      case 'theme': {
        if (!scheme) return;
        const prev = scheme.scheme;
        const next = dark ? 'light' : 'dark';
        scheme.setScheme(next);
        // Saved like the appearance menu's toggle, or the next load brings the
        // old scheme back; a save that fails puts the old one back now.
        const rollBack = () => {
          scheme.setScheme(prev);
          toast.error(t('appearance.saveError'));
        };
        void fetch('/api/ui/prefs', {
          method: 'PUT', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ scheme: next }), cache: 'no-store',
        }).then((r) => { if (!r.ok) rollBack(); }, rollBack);
        return;
      }
      case 'settings': settings.open(); return;
      case 'sidebar': window.dispatchEvent(new CustomEvent(TOGGLE_SIDEBAR_EVENT)); return;
      case 'profile': settings.selectAccount('profile'); return;
      case 'keys': return;
    }
  };

  const onChoose = (item: SearchItem) => {
    if (item.kind === 'key') return;
    if (item.kind === 'action' && (item as ActionItem).action === 'keys') {
      setKeysMode(true);
      setQueryState('');
      return;
    }
    // What opens next takes the focus itself; the box must not hand it back first.
    // The theme and the sidebar take no focus: it goes back where it was.
    keepFocusRef.current = item.kind !== 'action' || !['theme', 'sidebar'].includes((item as ActionItem).action);
    changeOpen(false);
    switch (item.kind) {
      case 'page': router.push((item as PageItem).href); return;
      case 'agent': openChat(chatHref((item as AgentItem).name), router); return;
      case 'project': router.push(`/agents?project=${encodeURIComponent((item as ProjectItem).slug)}`); return;
      case 'work': openChat((item as WorkSearchItem).href, router); return;
      case 'settingsTab':
      case 'setting': {
        const { category, tab } = item as SettingsItem;
        settings.open({ category, tab });
        return;
      }
      case 'action': runAction((item as ActionItem).action); return;
    }
  };

  return (
    <>
      <SearchBox
        open={open}
        onOpenChange={changeOpen}
        query={query}
        onQueryChange={setQuery}
        sections={sections}
        sectionTitle={sectionTitle}
        iconOf={iconOf}
        onChoose={onChoose}
        keysMode={keysMode}
        onBack={() => { setKeysMode(false); setQueryState(''); }}
        platform={platform}
        keepFocusRef={keepFocusRef}
      />
      {open && <NavLabelProbe />}
      {taskFormOpen && <TaskFormModal onClose={() => setTaskFormOpen(false)} />}
    </>
  );
}
