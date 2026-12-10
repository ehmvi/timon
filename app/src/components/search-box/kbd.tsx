'use client';

import type { ReactElement } from 'react';
import { cn } from '@/lib/utils';
import { chordCaps, keySpec, type Chord, type KeyId, type KeyPlatform } from '@/lib/keys';

/**
 * A key as small caps, read from `lib/keys` so it says what a tooltip says.
 * Drawn with tokens only, on `background`: it reads on a resting row and on
 * the selected one. Hidden from a screen reader, which hears the row's
 * `aria-keyshortcuts` instead.
 */
export function Kbd({ id, platform, className }: { id: KeyId; platform: KeyPlatform; className?: string }): ReactElement {
  const chords: readonly Chord[] = id === 'open-work-item'
    ? [{ mod: true, key: '1…9' }]
    : keySpec(id).chords;
  return (
    <span aria-hidden className={cn('inline-flex shrink-0 items-center gap-1.5', className)}>
      {chords.map((chord) => (
        <span key={JSON.stringify(chord)} className="inline-flex items-center gap-0.5">
          {chordCaps(chord, platform).map((cap, index) => (
            <kbd
              key={`${cap}-${index}`}
              className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-background px-1.5 font-sans text-micro text-muted-foreground"
            >
              {cap}
            </kbd>
          ))}
        </span>
      ))}
    </span>
  );
}
