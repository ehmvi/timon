'use client';

/**
 * The Basic / Expert switch (charter, `mode-switch.md`): a segmented control
 * of two options. In the top bar's "you" group on a desktop, full width in
 * the phone's drawer; a narrow window reaches it from the appearance menu.
 *
 * "Basic" and "Expert" are the names of the modes, the same in every
 * language today; they still go through the locale files, so a language that
 * names them otherwise can.
 */

import { useRef, type KeyboardEvent } from 'react';
import { useUiMode } from '@/components/ui-mode-provider';
import { uiModeForKey, type UiMode } from '@/lib/ui-mode';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const OPTIONS: ReadonlyArray<{ mode: UiMode; labelKey: string }> = [
  { mode: 'basic', labelKey: 'modeSwitch.basic' },
  { mode: 'expert', labelKey: 'modeSwitch.expert' },
];

const RADIUS = 'rounded-[var(--radius-control,calc(var(--radius)*0.8))]';

export function ModeSwitch({ variant = 'topbar', className }: {
  /** `drawer`: the full width of the phone's drawer, with 44px targets. */
  variant?: 'topbar' | 'drawer';
  className?: string;
}) {
  const { mode, setMode } = useUiMode();
  return <ModeSwitchView mode={mode} onChange={setMode} variant={variant} className={className} />;
}

/** The control itself, driven by its props: what the tests render. */
export function ModeSwitchView({ mode, onChange, variant = 'topbar', className }: {
  mode: UiMode;
  onChange: (next: UiMode) => void;
  variant?: 'topbar' | 'drawer';
  className?: string;
}) {
  const refs = useRef<Partial<Record<UiMode, HTMLButtonElement | null>>>({});
  const drawer = variant === 'drawer';
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = uiModeForKey(mode, e.key);
    if (!next) return;
    e.preventDefault();
    onChange(next);
    refs.current[next]?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label={t('modeSwitch.label')}
      onKeyDown={onKeyDown}
      className={cn(
        'relative z-10 items-center gap-0.5 border border-border/60 bg-[var(--well)] p-[3px]',
        RADIUS,
        drawer ? 'flex w-full' : 'inline-flex h-8 shrink-0',
        className,
      )}
    >
      {OPTIONS.map((option) => {
        const checked = option.mode === mode;
        return (
          <button
            key={option.mode}
            ref={(el) => { refs.current[option.mode] = el; }}
            type="button"
            role="radio"
            aria-checked={checked}
            // One stop in the tab order, on the chosen option: the arrows do the rest.
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(option.mode)}
            className={cn(
              'px-3 text-[12px] leading-4 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
              RADIUS,
              drawer ? 'min-h-[44px] flex-1' : 'h-[26px]',
              checked
                ? 'bg-[hsl(var(--surface-4,var(--secondary)))] font-semibold text-foreground'
                : 'font-medium text-muted-foreground hover:bg-[var(--well)] hover:text-foreground',
            )}
          >
            {t(option.labelKey)}
          </button>
        );
      })}
    </div>
  );
}
