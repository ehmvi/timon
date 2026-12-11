'use client';

/**
 * The cockpit's own 40px header: its name, the saved arrangements as toggle
 * buttons, and "Customize", which opens the widget window.
 *
 * The buttons are the presets of the appearance menu, read from the same
 * shared row (`sharedKey`) and recalled onto the same view (`key`) by the
 * same `recallPreset`: two ways to the one list, never a second store.
 * Saving, renaming and deleting stay in the menu; the header only recalls.
 * A group of pressed buttons, not tabs: a recall rewrites the one board, there
 * is no panel per preset to switch to.
 *
 * "Workspace" is the board as the person left it. The first recall from here
 * photographs it first, so "Workspace" can put it back; without that photo the
 * recall does not happen, rather than leave a "Workspace" that restores nothing.
 * The photo is kept only once a recall went through, and dropped once
 * "Workspace" put it back, so the next recall takes a fresh one.
 */

import { useMemo, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';

import { useWidgetHost } from '@/components/widget-host/widget-host';
import { useWorkspaceLayout } from '@/components/workspace-layout-provider';
import { usePresetCaptureHooks } from '@/components/islands/use-preset-capture-hooks';
import { recallPreset } from '@/components/layout-presets-recall';
import { useStoredLayout } from '@/hooks/use-stored-layout';
import { captureView } from '@/lib/layout-presets-io';
import { readPresets, type LayoutPreset } from '@/lib/layout-presets';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';

/** Past four the row would crowd the title on a laptop; the menu lists them all. */
const INLINE_PRESETS = 4;

const TAB = 'h-7 shrink-0 whitespace-nowrap rounded-[var(--radius-control,calc(var(--radius)*0.8))] px-3 text-[12px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50';
const TAB_ACTIVE = 'relative bg-[hsl(var(--surface-0))] font-semibold text-foreground timon-horizon-mark';
const TAB_IDLE = 'text-muted-foreground hover:bg-[var(--well)] hover:text-foreground';

export function CockpitHeader() {
  const { paletteOpen, setPaletteOpen } = useWidgetHost();
  const { key, sharedKey } = useWorkspaceLayout();
  const { raw } = useStoredLayout(sharedKey);
  const presets = useMemo(() => readPresets(raw).slice(0, INLINE_PRESETS), [raw]);
  const hooks = usePresetCaptureHooks();
  // The arrangement last recalled from here on the view `key`; `null` = the
  // board as the user left it. A preset deleted from the menu meanwhile, or
  // another view, falls back to `null`.
  const [applied, setApplied] = useState<{ key: string; id: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const active = applied && applied.key === key && presets.some((p) => p.id === applied.id) ? applied.id : null;
  // The board as it was before the first recall from here, per view: what
  // "Workspace" writes back. Kept across recalls from one preset to another,
  // and even when the preset last recalled is deleted from the menu.
  const workspace = useRef<{ key: string; preset: LayoutPreset } | null>(null);

  async function recall(preset: LayoutPreset) {
    if (!key || busy) return;
    setBusy(true);
    try {
      let snapshot: { key: string; preset: LayoutPreset } | null = null;
      if (workspace.current?.key !== key) {
        // Hooked like a saved preset: what a hook drops is not part of an arrangement.
        const scopes = await captureView(key, hooks);
        if (!scopes) {
          toast.error(t('appearance.menu.presets.error.capture'), { id: 'layout-presets', duration: Infinity, closeButton: true });
          return;
        }
        snapshot = { key, preset: { id: 'workspace', name: t('cockpit.header.workspace'), createdAt: Date.now(), scopes } };
      }
      // A cancelled or failed recall left the board as it was: no photo to keep.
      if (await recallPreset(key, preset, hooks)) {
        if (snapshot) workspace.current = snapshot;
        setApplied({ key, id: preset.id });
      }
    } finally { setBusy(false); }
  }

  async function restoreWorkspace() {
    if (!key || busy) return;
    const saved = workspace.current?.key === key ? workspace.current.preset : null;
    if (!saved) return;
    setBusy(true);
    try {
      if (await recallPreset(key, saved, hooks)) {
        workspace.current = null;
        setApplied(null);
      }
    } finally { setBusy(false); }
  }

  const tab = (id: string | null, label: string, onSelect: () => void) => {
    const on = active === id;
    return (
      <button
        key={id ?? 'workspace'}
        type="button"
        aria-pressed={on}
        data-active={on ? 'true' : undefined}
        data-compact=""
        disabled={busy}
        title={label}
        onClick={onSelect}
        className={cn(TAB, 'max-w-40 truncate', on ? TAB_ACTIVE : TAB_IDLE)}
      >
        {label}
      </button>
    );
  };

  return (
    <header className="flex h-10 shrink-0 items-center gap-3 px-3 pt-1 md:px-4" data-cockpit-header="">
      <h1 className="shrink-0 text-[18px] font-bold leading-none tracking-[-0.015em] text-foreground">{t('nav.cockpit')}</h1>
      {/* No workspace resolved yet: no view to recall a preset onto, no tabs. */}
      {key && sharedKey && (
        <div
          role="group"
          aria-label={t('cockpit.header.presets')}
          className="scrollbar-none flex min-w-0 items-center gap-1 overflow-x-auto py-1"
        >
          {tab(null, t('cockpit.header.workspace'), () => void restoreWorkspace())}
          {presets.map((preset) => tab(preset.id, preset.name, () => void recall(preset)))}
        </div>
      )}
      <button
        type="button"
        onClick={() => setPaletteOpen(!paletteOpen)}
        aria-pressed={paletteOpen}
        className={cn(
          'ml-auto inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[var(--radius-control,calc(var(--radius)*0.8))] px-3 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
          paletteOpen
            ? 'bg-primary/15 text-[hsl(var(--primary-text,var(--primary)))]'
            : 'bg-[var(--well)] text-muted-foreground hover:bg-[hsl(var(--surface-4,var(--secondary)))] hover:text-foreground',
        )}
      >
        <SlidersHorizontal className="size-3.5" aria-hidden />
        {t('cockpit.header.customize')}
      </button>
    </header>
  );
}
