'use client';

/**
 * A key's words in a component. The server cannot know the person's
 * platform: it renders the non-Mac words, and the first client render after
 * hydration switches to "⌘" on a Mac, without a mismatch.
 */
import { useSyncExternalStore } from 'react';
import { ariaKeyShortcuts, currentKeyPlatform, keyLabel, type KeyId, type KeyPlatform } from './keys';

const never = () => () => {};

export function useKeyPlatform(): KeyPlatform {
  return useSyncExternalStore(never, currentKeyPlatform, () => 'other');
}

/** `keyLabel(id)` for this platform: "⌘B" or "Ctrl+B". */
export function useKeyLabel(id: KeyId): string {
  return keyLabel(id, useKeyPlatform());
}

/** The value of `aria-keyshortcuts` for a control that does what the key does. */
export function useAriaKeyShortcuts(id: KeyId): string {
  return ariaKeyShortcuts(id, useKeyPlatform());
}
