'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, CornerDownRight, Pencil, Send, Trash2, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import { t as i18n } from '@/lib/i18n';
import { excerpt, type QueuedTurn } from '@/lib/queued-turns';
import { composerTrayClass } from './composer-trays';

export type QueuedTurnsActions = {
  onEdit: (id: string, txt: string) => void;
  onRemove: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  onSendNow: (id: string) => void;
  onClear: () => void;
};

/** The theme's control radius: round under Timon, square under Graphite. */
const iconButton =
  'inline-flex size-6 shrink-0 items-center justify-center rounded-[var(--radius-control,calc(var(--radius)*0.8))] text-muted-foreground transition-colors hover:bg-[var(--well,hsl(var(--muted)))] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40';
const textButton =
  'rounded-[var(--radius-control,calc(var(--radius)*0.8))] px-1.5 py-0.5 transition-colors hover:bg-[var(--well,hsl(var(--muted)))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/**
 * The messages written while the agent works, waiting for its turn to end.
 * Shown above the composer only when there is at least one: each can be
 * edited in place, removed, moved, or sent at once.
 */
export function QueuedTurnsPanel({
  turns,
  compact,
  ...actions
}: { turns: readonly QueuedTurn[]; compact: boolean } & QueuedTurnsActions) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const editRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editing) editRef.current?.focus();
  }, [editing]);
  // The edited turn left the queue (it was sent): leave the editor.
  useEffect(() => {
    if (editing && !turns.some((turn) => turn.id === editing)) setEditing(null);
    if (turns.length === 0) setConfirmClear(false);
  }, [turns, editing]);

  if (turns.length === 0) return null;

  const startEdit = (turn: QueuedTurn) => {
    setDraft(turn.txt);
    setEditing(turn.id);
  };
  const commit = () => {
    if (editing && draft.trim() !== '') actions.onEdit(editing, draft);
    setEditing(null);
  };

  return (
    <section
      aria-label={i18n('queuedTurns.title', { count: turns.length })}
      data-queued-turns=""
      // Opaque like the other strips: the thread must not show through.
      className={cn(composerTrayClass(compact), 'border-border/60 bg-card px-2 py-1.5')}
    >
      <div className="flex items-center justify-between gap-2 px-1 pb-1">
        <h3 className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          {/* Waiting on the turn in progress: the working state's dot. */}
          <span className="size-1.5 shrink-0 rounded-full bg-[hsl(var(--state-working,var(--primary)))]" aria-hidden="true" />
          {i18n('queuedTurns.title', { count: turns.length })}
        </h3>
        {confirmClear ? (
          <span className="flex items-center gap-1 text-xs">
            <span className="text-muted-foreground">{i18n('queuedTurns.clearConfirm')}</span>
            <button
              type="button"
              className={cn(textButton, 'text-destructive')}
              onClick={() => {
                setConfirmClear(false);
                actions.onClear();
              }}
            >
              {i18n('queuedTurns.clearYes')}
            </button>
            <button
              type="button"
              className={cn(textButton, 'text-muted-foreground')}
              onClick={() => setConfirmClear(false)}
            >
              {i18n('queuedTurns.clearNo')}
            </button>
          </span>
        ) : (
          <button
            type="button"
            className={cn(textButton, 'text-xs text-muted-foreground hover:text-foreground')}
            onClick={() => setConfirmClear(true)}
          >
            {i18n('queuedTurns.clearAll')}
          </button>
        )}
      </div>
      <ol className="flex max-h-44 flex-col gap-1 overflow-y-auto">
        {turns.map((turn, index) => {
          const attachments = turn.imgs.length + turn.files.length;
          return (
            <li key={turn.id} data-queued-turn={turn.id} className="flex items-start gap-1 px-1 py-1">
              <div className="min-w-0 flex-1">
                {turn.reply && (
                  <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                    <CornerDownRight className="size-3 shrink-0" aria-hidden />
                    <span className="truncate">{i18n('queuedTurns.replyTo', { excerpt: turn.reply.excerpt })}</span>
                  </p>
                )}
                {editing === turn.id ? (
                  <textarea
                    ref={editRef}
                    value={draft}
                    rows={2}
                    aria-label={i18n('queuedTurns.editLabel')}
                    className="w-full resize-none rounded-[var(--radius-card,var(--radius))] bg-[var(--well,hsl(var(--background)))] px-2 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media_(pointer:coarse)]:text-[16px]"
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        commit();
                      } else if (e.key === 'Escape') {
                        e.preventDefault();
                        e.stopPropagation();
                        setEditing(null);
                      }
                    }}
                  />
                ) : (
                  <p className="truncate text-sm">{excerpt(turn.txt) || i18n('queuedTurns.noText')}</p>
                )}
                {attachments > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {i18n('queuedTurns.attachments', { count: attachments })}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center">
                {editing === turn.id ? (
                  <>
                    <button type="button" className={iconButton} aria-label={i18n('queuedTurns.save')} title={i18n('queuedTurns.save')} onClick={commit}>
                      <Check className="size-3.5" />
                    </button>
                    <button type="button" className={iconButton} aria-label={i18n('queuedTurns.cancel')} title={i18n('queuedTurns.cancel')} onClick={() => setEditing(null)}>
                      <X className="size-3.5" />
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" className={iconButton} aria-label={i18n('queuedTurns.sendNow')} title={i18n('queuedTurns.sendNow')} onClick={() => actions.onSendNow(turn.id)}>
                      <Send className="size-3.5" />
                    </button>
                    <button type="button" className={iconButton} aria-label={i18n('queuedTurns.edit')} title={i18n('queuedTurns.edit')} onClick={() => startEdit(turn)}>
                      <Pencil className="size-3.5" />
                    </button>
                    <button type="button" className={iconButton} disabled={index === 0} aria-label={i18n('queuedTurns.moveUp')} title={i18n('queuedTurns.moveUp')} onClick={() => actions.onMoveUp(turn.id)}>
                      <ArrowUp className="size-3.5" />
                    </button>
                    <button type="button" className={iconButton} disabled={index === turns.length - 1} aria-label={i18n('queuedTurns.moveDown')} title={i18n('queuedTurns.moveDown')} onClick={() => actions.onMoveDown(turn.id)}>
                      <ArrowDown className="size-3.5" />
                    </button>
                    <button type="button" className={iconButton} aria-label={i18n('queuedTurns.remove')} title={i18n('queuedTurns.remove')} onClick={() => actions.onRemove(turn.id)}>
                      <Trash2 className="size-3.5" />
                    </button>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
