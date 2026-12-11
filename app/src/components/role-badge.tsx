'use client';

import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { resolveRole } from '@/lib/roles';
import { useRolesVersion } from '@/components/roles-provider';
import { RoleSvg } from '@/components/role-svg';

type Size = 'xs' | 'sm' | 'md';

const SIZE: Record<Size, string> = {
  xs: 'text-[9.5px] px-1 py-0 gap-0.5',
  sm: 'text-[10.5px] px-1.5 py-0.5 gap-1',
  md: 'text-[12px] px-2 py-1 gap-1.5',
};

const ICON: Record<Size, string> = {
  xs: 'size-2.5',
  sm: 'size-3',
  md: 'size-3.5',
};

/**
 * The charter's six task kinds, keyed by the built-in role a type resolves
 * to. Each names a `--kind-<kind>` surface and its `--kind-<kind>-ink`, HSL
 * triples a theme such as Timon defines.
 */
const KIND: Partial<Record<string, string>> = {
  coder: 'code',
  reviewer: 'review',
  merger: 'merge',
  research: 'research',
  librarian: 'doc',
  ops: 'chore',
};

/**
 * The colours of a chip. A canonical kind reads the theme's `--kind-*` pair
 * through a private custom property: on a theme that does not define the
 * pair, `hsl(var(--kind-code))` makes that property invalid, so the `var()`
 * reading it falls back to the role's own colour. One rule serves both
 * themes, without knowing which one is worn. The border takes the surface's
 * colour under a kind, so the chip has no outline but keeps its size.
 */
function chipStyle(kind: string | undefined, c: string): CSSProperties {
  if (!kind) return { color: c, borderColor: `${c}66`, background: `${c}14` };
  return {
    '--kind-tag-bg': `hsl(var(--kind-${kind}))`,
    '--kind-tag-ink': `hsl(var(--kind-${kind}-ink))`,
    color: `var(--kind-tag-ink, ${c})`,
    borderColor: `var(--kind-tag-bg, ${c}66)`,
    background: `var(--kind-tag-bg, ${c}14)`,
  } as CSSProperties;
}

/**
 * Canonical role/type chip (the charter's KindTag) — one picto + one colour
 * per role, sourced from `@/lib/roles`. Use EVERYWHERE a role or task type is
 * shown so the visual never diverges again. Pass a role id (`coder`), a task
 * type (`code`), or an agent-name suffix (`main`) — all resolve to the same
 * visual.
 *
 * `label` overrides the displayed text (defaults to the passed role string so
 * a task chip can read `code` while still using the coder visual). Renders
 * nothing for an unknown role, so callers can drop it in unconditionally.
 */
export function RoleBadge({
  role,
  size = 'sm',
  label,
  withLabel = true,
  uppercase = true,
  className,
}: {
  role: string | null | undefined;
  size?: Size;
  label?: string;
  withLabel?: boolean;
  uppercase?: boolean;
  className?: string;
}) {
  useRolesVersion(); // re-render once custom roles hydrate into the cache
  const visual = resolveRole(role);
  if (!visual) return null;
  const Icon = visual.icon;
  // Default text is the raw role/type string (so task chips read "code",
  // "review", …). Orchestrator is the exception: always its short label
  // "orch" — the raw "main" suffix next to an icon read like a git branch ref.
  const text =
    label ?? (visual.key === 'orchestrator' ? visual.label : role ?? visual.label);
  const kind = KIND[visual.key];
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-[var(--radius-chip,calc(var(--radius)*0.75))] border font-semibold whitespace-nowrap lowercase',
        uppercase && 'uppercase tracking-wide',
        SIZE[size],
        className,
      )}
      style={chipStyle(kind, visual.color)}
      data-kind={kind}
      title={`role · ${visual.key}`}
    >
      {Icon ? (
        <Icon className={ICON[size]} />
      ) : visual.iconSvg ? (
        <RoleSvg svg={visual.iconSvg} className={ICON[size]} />
      ) : null}
      {withLabel && text}
    </span>
  );
}
