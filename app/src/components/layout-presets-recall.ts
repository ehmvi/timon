'use client';

/**
 * Brings a saved arrangement back onto the view `key`: the one gesture shared
 * by the appearance menu and the cockpit's header tabs, so both recall a
 * preset the same way and report a failure the same way.
 *
 * Kept apart from `layout-presets-menu.tsx`, which is fetched only once the
 * appearance menu opens (docs/BUNDLE-SIZE.md): the cockpit header must not
 * pull the whole menu in with it.
 */

import { toast } from 'sonner';

import { t } from '@/lib/i18n';
import { captureView, recallView } from '@/lib/layout-presets-io';
import type { CaptureHooks, LayoutPreset } from '@/lib/layout-presets';

/** Resolves to `true` once the preset is on screen. A failure is a toast: the
 *  caller (a closing menu) may be gone by the time the answer lands. */
export async function recallPreset(key: string, preset: LayoutPreset, hooks: CaptureHooks): Promise<boolean> {
  // The view as it stands, hooks or not: these rows are only compared, never stored.
  const current = await captureView(key);
  // `cancelled`: a tab it would replace asked to stay (unsaved changes), and said so.
  const outcome = current ? await recallView(key, preset, current, hooks) : null;
  const failed = !current
    ? 'appearance.menu.presets.error.capture'
    : outcome === 'failed'
      ? 'appearance.menu.presets.error.recall'
      : null;
  if (failed) {
    toast.error(t(failed), { id: 'layout-presets', duration: Infinity, closeButton: true });
  }
  return outcome === 'recalled';
}
