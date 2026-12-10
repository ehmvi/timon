import { cn } from '@/lib/utils';

type KpiProps = {
  label: React.ReactNode;
  value: React.ReactNode;
  unit?: React.ReactNode;
  delta?: React.ReactNode;
  bad?: boolean;
  accent?: boolean;
  className?: string;
};

export function Kpi({ label, value, unit, delta, bad, accent, className }: KpiProps) {
  return (
    <div
      className={cn(
        // Surface contrast, not an outline, like the other cards. The accented
        // figure is lit from below (`--island-lit`, none outside Timon or with
        // reduced effects) over a faint warm wash and a warm edge.
        'relative flex flex-col justify-between gap-2 overflow-hidden rounded-[var(--radius-card,var(--radius))] bg-card p-4',
        accent && 'border border-primary/20 bg-gradient-to-b from-primary/10 to-transparent',
        className,
      )}
    >
      {accent && <span aria-hidden className="pointer-events-none absolute inset-0 bg-[image:var(--island-lit,none)]" />}
      <div className="relative text-[12.5px] font-medium text-muted-foreground">
        {label}
      </div>
      <div
        className={cn(
          // The charter's `--text-figure` proportions.
          'relative flex items-baseline gap-1.5 text-[30px] font-bold leading-none tabular-nums tracking-[-0.02em]',
          accent ? 'text-primary' : 'text-foreground',
        )}
      >
        {value}
        {unit && (
          <span className="font-sans text-xs font-medium text-muted-foreground">
            {unit}
          </span>
        )}
      </div>
      {delta && (
        <div
          className={cn(
            'relative mt-1 inline-flex items-center gap-1 tabular-nums text-[11.5px] font-medium',
            bad ? 'text-destructive' : 'text-[hsl(var(--state-done,var(--success)))]',
          )}
        >
          {delta}
        </div>
      )}
    </div>
  );
}
