'use client';

/**
 * The agent's mascot perched on the composer's top edge (charter v1.6.0,
 * `composer.md`, `composer__perch`): its head and hands rise above the edge,
 * the rest sinks behind the card, which paints over it. It follows the agent's
 * state by its eyes and never takes a click: only a right-click on the head,
 * which offers to hide it until the page reloads, or for good. Each hide
 * comes with a toast whose Undo brings it back. The chat's appearance menu
 * carries the same choice as a checkbox, for a finger and a keyboard.
 *
 * Shown only when the agent's head is its mascot (never for a picture, an
 * emoji or an initial), never in a dense Multichat cell, and not on a screen
 * narrower than 360px, where the composer's top edge has no room to spare.
 */

import { useCallback, useState, useSyncExternalStore, type MouseEvent } from 'react';
import { EyeOff } from 'lucide-react';
import { toast } from 'sonner';

import { cn } from '@/lib/utils';
import { t as i18n } from '@/lib/i18n';
import { showsMascot, type AgentIdentity } from '@/components/agent-avatar';
import { LiveAgentMascot } from '@/components/mascot/live-agent-mascot';
import type { MascotState } from '@/components/mascot/mascot-states';
import { FileContextMenu } from './file-context-menu';

/** Where "Never show on composer" is kept, per browser. */
export const PERCH_HIDDEN_KEY = 'timon:composer-perch-hidden';

/** The mascot's edge in CSS pixels, from `sm` up (`--composer-perch-size`). */
export const PERCH_SIZE = 44;

type PerchHidden = { session: boolean; always: boolean };

/**
 * Whether the perch shows, from what decides it. Pure, so the gating is tested
 * without a page.
 */
export function perchVisible({ identity, dense, hidden }: {
  identity: Pick<AgentIdentity, 'iconUrl' | 'look'> | null | undefined;
  dense: boolean;
  hidden: PerchHidden;
}): boolean {
  if (!identity || dense || hidden.session || hidden.always) return false;
  return showsMascot(identity);
}

/** The stored choice; a storage that throws (private mode, blocked) reads as shown. */
export function readPerchHidden(storage: Pick<Storage, 'getItem'> | null | undefined): boolean {
  try {
    return storage?.getItem(PERCH_HIDDEN_KEY) === '1';
  } catch {
    return false;
  }
}

function browserStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

/**
 * The hide state, shared by every composer of the page. The session hide is
 * a module variable on purpose: it lasts until the page reloads, across
 * conversations, as the charter says.
 */
let sessionHidden = false;
let alwaysHidden: boolean | null = null;
let snapshot: PerchHidden = { session: false, always: false };
const listeners = new Set<() => void>();

function publish(): void {
  snapshot = { session: sessionHidden, always: alwaysHidden ?? false };
  for (const listener of listeners) listener();
}

// Another tab ticking "Never show" hides it here too. One listener for the
// page, however many composers subscribe (a Multichat grid has one per cell).
function onStorage(e: StorageEvent): void {
  if (e.key !== PERCH_HIDDEN_KEY) return;
  alwaysHidden = e.newValue === '1';
  publish();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1 && typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return () => {
    if (!listeners.delete(listener)) return;
    if (listeners.size === 0 && typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

function getSnapshot(): PerchHidden {
  // Read once, on the client only: the server render and the hydration pass
  // use `SERVER_SNAPSHOT`, so the stored choice never causes a mismatch.
  if (alwaysHidden === null) {
    alwaysHidden = readPerchHidden(browserStorage());
    snapshot = { session: sessionHidden, always: alwaysHidden };
  }
  return snapshot;
}

const SERVER_SNAPSHOT: PerchHidden = { session: false, always: true };

/** Hides the perch until the page reloads (`always: false`) or for good. */
export function hidePerch(always: boolean): void {
  if (always) {
    alwaysHidden = true;
    try { browserStorage()?.setItem(PERCH_HIDDEN_KEY, '1'); } catch { /* the hide still holds for this page */ }
  } else {
    sessionHidden = true;
  }
  publish();
}

/** Undoes either hide. */
export function restorePerch(): void {
  sessionHidden = false;
  alwaysHidden = false;
  try { browserStorage()?.removeItem(PERCH_HIDDEN_KEY); } catch { /* shown for this page anyway */ }
  publish();
}

export function resetPerchForTests(): void {
  sessionHidden = false;
  alwaysHidden = null;
  snapshot = { session: false, always: false };
}

export function usePerchHidden(): PerchHidden {
  return useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT);
}

/** Whether the perch may show at all: hidden neither for this page nor for good. */
export function usePerchEnabled(): boolean {
  const hidden = usePerchHidden();
  return !hidden.session && !hidden.always;
}

/**
 * The perch itself. The caller places it inside a `relative` box whose top
 * edge is the composer's, and BEFORE the card in the DOM with a lower stacking
 * order, so the card hides what sinks below its edge.
 */
export function ComposerPerch({ identity, dense, state }: {
  identity: AgentIdentity | null | undefined;
  dense: boolean;
  /** The conversation's own state, which the chat knows better than the store. */
  state?: MascotState;
}) {
  const hidden = usePerchHidden();
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  if (!identity?.look || !perchVisible({ identity, dense, hidden })) return null;

  const onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    setMenu({ x: e.clientX, y: e.clientY });
  };
  const hide = (always: boolean) => {
    hidePerch(always);
    toast(i18n(always ? 'chatPage.perch.hiddenAlways' : 'chatPage.perch.hiddenSession'), {
      action: { label: i18n('chatPage.perch.undo'), onClick: restorePerch },
    });
  };

  return (
    <>
      <div
        data-composer-perch=""
        aria-hidden="true"
        className={cn(
          'composer-perch pointer-events-none absolute bottom-full right-7 z-0 hidden select-none min-[360px]:block',
          // Sinks by `--composer-perch-sink`: the card covers its lower part.
          'size-7 translate-y-[42%] sm:size-11',
        )}
      >
        {/* The contact shadow along the edge, under the feet. */}
        <span
          className="absolute inset-x-0 bottom-[38%] h-2"
          style={{ background: 'var(--mascot-shadow, none)' }}
        />
        {/* The head alone takes the right-click: the lower half sits behind
          * the card anyway, and a left click goes nowhere. */}
        <span
          className="pointer-events-auto absolute inset-x-0 top-0 h-[58%]"
          onContextMenu={onContextMenu}
        />
        <LiveAgentMascot
          name={identity.name}
          look={identity.look}
          base={identity.lookBase}
          size={PERCH_SIZE}
          live={identity.known}
          state={state}
          className="pointer-events-none size-full [&_svg]:size-full"
        />
      </div>
      {menu && (
        <FileContextMenu
          x={menu.x}
          y={menu.y}
          label={i18n('chatPage.perch.menuLabel')}
          onClose={closeMenu}
          items={[
            {
              key: 'hide-session',
              label: i18n('chatPage.perch.hideSession'),
              icon: <EyeOff className="size-3.5" />,
              onSelect: () => hide(false),
            },
            {
              key: 'hide-always',
              label: i18n('chatPage.perch.hideAlways'),
              icon: <EyeOff className="size-3.5" />,
              onSelect: () => hide(true),
            },
          ]}
        />
      )}
    </>
  );
}
