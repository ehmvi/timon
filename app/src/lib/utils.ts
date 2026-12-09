import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * `tailwind-merge` taught the charter's type scale (`tailwind.config.ts`):
 * without it `text-h1` reads as a text colour, and `cn('text-h1',
 * 'text-primary')` would drop one of the two.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['display', 'h1', 'h2', 'title', 'body', 'ui', 'small', 'micro', 'figure'] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
