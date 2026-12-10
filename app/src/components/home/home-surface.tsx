'use client';

/**
 * What `/` shows: the Basic Home in Basic mode, the Cockpit board in Expert
 * (`lib/ui-mode.ts`). Switching back to Expert finds the board as it was.
 */

import { CockpitBoard } from '@/components/cockpit/cockpit-board';
import { BasicHome } from '@/components/home/basic-home';
import { useUiMode } from '@/components/ui-mode-provider';

export function HomeSurface() {
  const { mode } = useUiMode();
  return mode === 'basic' ? <BasicHome /> : <CockpitBoard />;
}
