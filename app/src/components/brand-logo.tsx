'use client';

import { useState, type MouseEvent } from 'react';
import { Camera } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useInstance } from '@/components/instance-provider';
import { FileContextMenu } from '@/components/chat/file-context-menu';
import { TIMON_LOCKUP, TIMON_MARK, TIMON_WORDMARK } from '@/lib/brand-mark';
import { RELEASE_INSTANCE } from '@/lib/instance';
import { useDevProductLogo } from '@/lib/dev-logo';
import { t } from '@/lib/i18n';

/** The wordmark's box once set beside the T: the T's height (137 units), the gap before the word, the word's drop. */
const LOCKUP_WORD_VIEWBOX = `${-TIMON_LOCKUP.gap} ${-TIMON_LOCKUP.top} ${TIMON_LOCKUP.gap + 558.3} 137`;
const LOCKUP_WORD_RATIO = (TIMON_LOCKUP.gap + 558.3) / 137;

/**
 * The word, laid over what follows the T: hidden behind a mask, it slides in
 * 6 px and unveils from left to right when the link that holds the logo is
 * hovered (on a device that hovers) or focused from the keyboard. Only
 * `clip-path`, `transform` and `opacity` move: no width changes, nothing
 * around shifts. With reduced motion, a plain 120 ms fade. A `--chrome` veil,
 * faded over its last 32 px, hides what the word covers.
 *
 * Tailwind reads the class names as written: keep every one literal.
 */
const WORD = cn(
  'pointer-events-none absolute inset-y-0 left-full flex bg-chrome pr-8',
  '[mask-image:linear-gradient(to_right,#000_calc(100%_-_2rem),transparent)]',
  'opacity-0 -translate-x-[6px] [clip-path:inset(0_100%_0_0)]',
  'transition-[opacity,transform,clip-path] duration-[280ms] ease-[cubic-bezier(.16,1,.3,1)]',
  '[@media(hover:hover)]:[a:hover_&]:opacity-100 [@media(hover:hover)]:[a:hover_&]:translate-x-0 [@media(hover:hover)]:[a:hover_&]:[clip-path:inset(0)]',
  '[a:focus-visible_&]:opacity-100 [a:focus-visible_&]:translate-x-0 [a:focus-visible_&]:[clip-path:inset(0)]',
  'motion-reduce:translate-x-0 motion-reduce:[clip-path:none] motion-reduce:transition-opacity motion-reduce:duration-[120ms]',
);

/**
 * The Timon mark, drawn inline so it takes the colour of the instance
 * (`instance.logo.color`): the theme's primary colour for the product, so a
 * theme (the product's or a plugin's) recolours it with everything else; a
 * fixed colour of its own for the development copy, so the maintainer cannot
 * confuse the two windows. The T and the word both paint in that colour.
 *
 * 20 px tall unless `className` says otherwise. Inside a link (the top bar's),
 * hovering or focusing the link reveals the wordmark beside the T, at the
 * proportions of the full logo; elsewhere (sign-in pages, the drawer) the T
 * stays alone.
 *
 * In the development copy only, a right-click on the mark switches it to the
 * product's look (and hides the DEV pill) for screenshots, and back.
 *
 * One SVG per shape for light and dark: the colour is a CSS value, resolved by
 * the browser, so the server renders the right thing and nothing swaps after
 * hydration. Outside `InstanceProvider` the context default applies and the
 * product's colour is used.
 */
export function BrandLogo({
  className,
  alt = '',
}: {
  /** Sizing only — a height; the width follows the mark's proportions. */
  className?: string;
  /** Empty by default: next to a text label the logo is decorative. */
  alt?: string;
}) {
  const instance = useInstance();
  const dev = instance.variant === 'dev';
  const [productLogo, setProductLogo] = useDevProductLogo();
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const color = dev && productLogo ? RELEASE_INSTANCE.logo.color : instance.logo.color;
  const openMenu = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY });
  };
  return (
    <>
      <span
        className={cn('relative inline-flex h-5 shrink-0', className)}
        style={{ color }}
        onContextMenu={dev ? openMenu : undefined}
        {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })}
      >
        <svg
          viewBox={TIMON_MARK.viewBox}
          className="h-full w-auto"
          style={{ aspectRatio: TIMON_MARK.ratio }}
          data-brand-logo={dev && productLogo ? 'product' : ''}
          aria-hidden
        >
          <path fill="currentColor" d={TIMON_MARK.d} />
        </svg>
        <span className={WORD} aria-hidden data-brand-word="">
          <svg viewBox={LOCKUP_WORD_VIEWBOX} className="h-full w-auto" style={{ aspectRatio: LOCKUP_WORD_RATIO }}>
            {TIMON_WORDMARK.paths.map((d) => <path key={d} fill="currentColor" d={d} />)}
          </svg>
        </span>
      </span>
      {dev && menu && (
        <FileContextMenu
          x={menu.x}
          y={menu.y}
          label={t('brandLogo.menu')}
          onClose={() => setMenu(null)}
          items={[{
            key: 'product-logo',
            label: productLogo ? t('brandLogo.devLogo') : t('brandLogo.productLogo'),
            icon: <Camera className="size-3.5" aria-hidden />,
            onSelect: () => setProductLogo(!productLogo),
          }]}
        />
      )}
    </>
  );
}
