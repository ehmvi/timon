'use client';

/**
 * The search box's window: a field and the list under it, as a combobox
 * driving a listbox (the current row is the field's active descendant, so a
 * screen reader says it as the arrows move). It knows nothing of where the
 * rows come from nor what choosing one does; `search-box-panel.tsx` does.
 */
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactElement, type RefObject } from 'react';
import { ArrowLeft, Search, SearchX, type LucideIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n';
import { ariaKeyShortcuts, type KeyPlatform } from '@/lib/keys';
import { flatten, type SearchItem, type SearchSection } from '@/lib/search-box/rank';
import { Kbd } from './kbd';

export type SearchBoxProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
  onQueryChange: (query: string) => void;
  sections: readonly SearchSection[];
  sectionTitle: (id: string) => string;
  iconOf: (item: SearchItem) => LucideIcon;
  onChoose: (item: SearchItem) => void;
  /** The list of keys is open: the field filters it, Backspace on an empty field leaves it. */
  keysMode: boolean;
  onBack: () => void;
  platform: KeyPlatform;
  /** Set when the chosen row opens something that takes the focus itself. */
  keepFocusRef: RefObject<boolean>;
};

export function SearchBox({
  open, onOpenChange, query, onQueryChange, sections, sectionTitle, iconOf, onChoose, keysMode, onBack, platform, keepFocusRef,
}: SearchBoxProps): ReactElement {
  const baseId = useId();
  const listId = `${baseId}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  // Radix gives the focus back to the dialog's trigger only, and this box opens
  // from a key: without this, Escape left the focus on the page's body.
  const returnTo = useRef<HTMLElement | null>(null);
  const rows = useMemo(() => flatten(sections), [sections]);
  const [active, setActive] = useState(0);
  // A new list starts on its first row.
  useEffect(() => { setActive(0); }, [sections]);
  const current = rows.length > 0 ? rows[Math.min(active, rows.length - 1)] : undefined;
  const optionId = (item: SearchItem) => `${baseId}-${item.id}`;

  // The current row stays in view as the arrows walk past the edge of the list.
  const currentId = current ? optionId(current) : null;
  useEffect(() => {
    if (currentId) document.getElementById(currentId)?.scrollIntoView?.({ block: 'nearest' });
  }, [currentId]);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (step !== 0) {
      event.preventDefault();
      if (rows.length > 0) setActive((index) => (index + step + rows.length) % rows.length);
    } else if (event.key === 'Home' && rows.length > 0 && query === '') {
      event.preventDefault();
      setActive(0);
    } else if (event.key === 'End' && rows.length > 0 && query === '') {
      event.preventDefault();
      setActive(rows.length - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (current) onChoose(current);
    } else if (event.key === 'Backspace' && keysMode && query === '') {
      event.preventDefault();
      onBack();
    }
  };

  const trimmed = query.trim();
  const placeholder = keysMode ? t('searchBox.placeholderKeys') : t('searchBox.placeholder');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        data-search-box=""
        // Near the top, not centred: the list grows downwards without moving the field.
        className="top-4 w-[calc(100%-2rem)] max-w-xl translate-y-0 gap-0 overflow-hidden rounded-2xl bg-popover p-2 shadow-elev-3 sm:rounded-2xl md:top-[12vh] data-[state=closed]:slide-out-to-top-2 data-[state=open]:slide-in-from-top-2"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          const was = document.activeElement;
          returnTo.current = was instanceof HTMLElement && was !== document.body ? was : null;
          inputRef.current?.focus();
        }}
        // Escape gives the focus back where it was; a row that opened a dialog keeps it there.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const target = returnTo.current;
          returnTo.current = null;
          if (!keepFocusRef.current && target?.isConnected) target.focus();
          keepFocusRef.current = false;
        }}
      >
        <DialogTitle className="sr-only">{keysMode ? t('searchBox.action.keys') : t('searchBox.title')}</DialogTitle>
        <DialogDescription className="sr-only">{t('searchBox.description')}</DialogDescription>
        {/* The field sits in a well of its own: surface contrast, not a line, sets it off from the list. */}
        <div className="relative flex items-center gap-1 rounded-xl bg-[var(--well)] px-1">
          {keysMode ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => { onBack(); inputRef.current?.focus(); }}
              aria-label={t('searchBox.back')}
              className="size-11 shrink-0 rounded-lg text-muted-foreground md:size-8"
            >
              <ArrowLeft aria-hidden />
            </Button>
          ) : (
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          )}
          <Input
            ref={inputRef}
            role="combobox"
            aria-expanded={rows.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={current ? optionId(current) : undefined}
            aria-label={keysMode ? t('searchBox.placeholderKeys') : t('searchBox.label')}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            // 16 px everywhere, which keeps a phone from zooming on the field.
            className={cn('h-11 border-transparent bg-transparent text-base shadow-none md:h-10 md:text-base focus-visible:ring-0 focus-visible:ring-offset-0', keysMode ? 'pl-1' : 'pl-9')}
          />
        </div>
        <p role="status" className="sr-only">{t('searchBox.count', { count: rows.length })}</p>
        <div
          id={listId}
          role="listbox"
          aria-label={t('searchBox.results')}
          className="max-h-[min(60dvh,28rem)] scroll-py-2 overflow-y-auto overscroll-contain pb-2 pt-2 max-md:max-h-[min(70dvh,calc(100dvh-6rem))]"
        >
          {rows.length === 0 && trimmed && (
            <div data-list-state="empty" className="flex w-full items-start gap-3 rounded-xl px-3 py-3">
              <SearchX className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-ui text-foreground">{t(keysMode ? 'searchBox.emptyKeys' : 'searchBox.empty', { query: trimmed })}</p>
                {!keysMode && <p className="text-small text-muted-foreground">{t('searchBox.emptyHint')}</p>}
              </div>
            </div>
          )}
          {sections.map((section) => {
            const headingId = `${baseId}-${section.id}`;
            return (
              <div key={section.id} role="group" aria-labelledby={headingId} className="pt-3 first:pt-1">
                <div id={headingId} className="px-3 pb-1 text-small text-muted-foreground">{sectionTitle(section.id)}</div>
                {section.items.map((item) => {
                  const Icon = iconOf(item);
                  const selected = item === current;
                  return (
                    <div
                      key={item.id}
                      id={optionId(item)}
                      role="option"
                      aria-selected={selected}
                      aria-keyshortcuts={item.key ? ariaKeyShortcuts(item.key, platform) : undefined}
                      data-search-row={item.kind}
                      onPointerMove={() => { if (!selected) setActive(rows.indexOf(item)); }}
                      // The field keeps the focus: a click must not take it.
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => onChoose(item)}
                      className={cn(
                        'flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-foreground md:min-h-9',
                        selected && 'bg-muted',
                      )}
                    >
                      <Icon className={cn('size-4 shrink-0', selected ? 'text-foreground' : 'text-muted-foreground')} aria-hidden />
                      {/* A phone stacks the place under the name: both stay readable at 360 px. */}
                      <span className="flex min-w-0 flex-1 flex-col py-1 md:flex-row md:items-baseline md:gap-3">
                        {/* A key's description is read whole; a name of the search is cut at one line. */}
                        <span className={cn('min-w-0 text-ui', keysMode ? 'break-words' : 'truncate')}>{item.label}</span>
                        {item.where && <span className="min-w-0 truncate text-small text-muted-foreground">{item.where}</span>}
                      </span>
                      {/* No keyboard on a phone, as a rule: the keys would only take the name's room. */}
                      {item.key && <Kbd id={item.key} platform={platform} className={keysMode ? undefined : 'max-md:hidden'} />}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
