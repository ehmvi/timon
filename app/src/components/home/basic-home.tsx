'use client';

/**
 * The Basic Home (charter, `06-ecrans.md`, "Accueil"): the sentence of the
 * moment, the agents standing on the horizon (the one that needs the person
 * in the middle, larger), the other heads on a bench, a message field that
 * writes to one of them at once, and the conversations to resume.
 *
 * Sending is immediate: the message starts a conversation with the chosen
 * agent, and the chat opens on it. A failure keeps the draft.
 */

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type RefObject } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUp, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { AgentAvatar, useAgentIdentities, type AgentIdentity } from '@/components/agent-avatar';
import { openAgentEditor } from '@/components/agent-editor/agent-editor-modal';
import { ChatLink } from '@/components/chat/chat-link';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useMe } from '@/hooks/use-me';
import { useMobile } from '@/hooks/use-mobile';
import { useActiveAgents } from '@/lib/active-agents';
import {
  arrangeHorizonStage,
  greetingPeriod,
  recentConversations,
  stageLabelParts,
  type GreetingPeriod,
  type HorizonAgent,
  type HorizonState,
  type RecentConversation,
  type RecentMissionRow,
} from '@/lib/basic-home';
import { chatHref } from '@/lib/chat-island-params';
import { t } from '@/lib/i18n';
import type { MissionActivity } from '@/lib/mission-activity';
import { cn } from '@/lib/utils';

/** The dot colour of each state; an idle agent shows its name alone. */
const STATE_DOT: Record<Exclude<HorizonState, 'idle'>, string> = {
  waiting: 'hsl(var(--state-waiting, var(--warning)))',
  working: 'hsl(var(--state-working, var(--primary)))',
  blocked: 'hsl(var(--state-blocked, var(--destructive)))',
};

const RESUME_DOT: Record<MissionActivity, string> = {
  needs_action: STATE_DOT.waiting,
  thinking: STATE_DOT.working,
  idle: 'hsl(var(--muted-foreground) / 0.45)',
};

function greeting(period: GreetingPeriod, name: string): string {
  if (name) {
    if (period === 'morning') return t('basicHome.greeting.morning', { name });
    if (period === 'afternoon') return t('basicHome.greeting.afternoon', { name });
    return t('basicHome.greeting.evening', { name });
  }
  if (period === 'morning') return t('basicHome.greetingAnonymous.morning');
  if (period === 'afternoon') return t('basicHome.greetingAnonymous.afternoon');
  return t('basicHome.greetingAnonymous.evening');
}

function stateWord(state: Exclude<HorizonState, 'idle'>): string {
  if (state === 'waiting') return t('basicHome.state.waiting');
  if (state === 'blocked') return t('basicHome.state.blocked');
  return t('basicHome.state.working');
}

/** The hour, read after hydration: the server's clock may not be the person's. */
function useHour(): number | null {
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setHour(new Date().getHours());
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);
  return hour;
}

function useRecentConversations(untitled: string): RecentConversation[] {
  const [rows, setRows] = useState<RecentMissionRow[]>([]);
  useEffect(() => {
    let alive = true;
    fetch('/api/ui/missions?limit=30&archived=hide', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { missions: [] }))
      .then((j: { missions?: RecentMissionRow[] }) => { if (alive) setRows(j.missions ?? []); })
      .catch(() => undefined);
    return () => { alive = false; };
  }, []);
  return useMemo(() => recentConversations(rows, 3, untitled), [rows, untitled]);
}

/**
 * Where the scene's horizon goes: its line is the middle of its box, so the
 * box is centred on the feet of the agents and tall enough to cover the
 * screen both ways. The feet are the lower edge of the hero's avatar, a
 * little above its round bottom so the beam passes behind it, and the names
 * rest below the line, in the darker foreground; without a hero, the bottom
 * of the row. Measured, because the composed column sits in the middle
 * of whatever height the window has. Before the first measure (and on the
 * server), a box a little taller than the screen keeps the line low.
 */
function useHorizonBox(
  root: RefObject<HTMLDivElement | null>,
  scroller: RefObject<HTMLDivElement | null>,
  feet: RefObject<HTMLDivElement | null>,
  /** Changes when the column's parts come and go (agents, conversations loaded). */
  layout: string,
): CSSProperties {
  const [box, setBox] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    const rootEl = root.current;
    const scrollEl = scroller.current;
    if (!rootEl || !scrollEl) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const feetEl = feet.current;
      if (!feetEl) { setBox(null); return; }
      const area = rootEl.getBoundingClientRect();
      const avatar = feetEl.querySelector('[data-stage-avatar="hero"]');
      const avatarRect = avatar?.getBoundingClientRect();
      const line = avatarRect
        ? avatarRect.bottom - avatarRect.height * 0.14 - area.top
        : feetEl.getBoundingClientRect().bottom - area.top;
      const half = Math.max(line, area.height - line);
      setBox((prev) => (prev && Math.abs(prev.top - (line - half)) < 1 && Math.abs(prev.height - 2 * half) < 1 ? prev : { top: line - half, height: 2 * half }));
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(measure); };
    schedule();
    const observer = new ResizeObserver(schedule);
    observer.observe(rootEl);
    for (const part of Array.from(scrollEl.children)) observer.observe(part);
    scrollEl.addEventListener('scroll', schedule, { passive: true });
    return () => {
      observer.disconnect();
      scrollEl.removeEventListener('scroll', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [root, scroller, feet, layout]);
  return box ? { top: box.top, height: box.height } : { top: 0, height: '112%' };
}

export function BasicHome() {
  const router = useRouter();
  const me = useMe();
  const hour = useHour();
  const phone = useMobile();
  const { agents, identityOf, loaded } = useAgentIdentities();
  const active = useActiveAgents();
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const feet = useRef<HTMLDivElement>(null);
  // The last agent picked on the stage, shared by every stage agent: a pick
  // reorders the stage, so the second click of a double click lands elsewhere.
  const lastStagePickRef = useRef<StagePick | null>(null);
  const recent = useRecentConversations(t('basicHome.untitled'));

  const activeByName = useMemo(() => new Map(active.map((entry) => [entry.name, entry])), [active]);
  const stage = useMemo(() => arrangeHorizonStage(agents, activeByName, selected), [agents, activeByName, selected]);
  const everyone = useMemo(() => [...stage.featured, ...stage.bench], [stage]);
  const target = (selected && everyone.find((agent) => agent.name === selected)) || stage.hero;
  const targetLabel = target ? identityOf(target.name).label : '';
  const busy = everyone.filter((agent) => agent.state !== 'idle').length;
  const horizon = useHorizonBox(root, scroller, feet, `${everyone.length > 0}:${stage.bench.length > 0}:${recent.length > 0}:${Boolean(target)}`);

  // The field grows with its text, up to a few lines.
  useEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [draft]);

  async function send() {
    const text = draft.trim();
    if (!text || !target || sending) return;
    setSending(true);
    try {
      const res = await fetch('/api/ui/missions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ agent: target.name, input: text }),
      });
      const body = res.ok ? await res.json() as { mission_id?: unknown } : null;
      const missionId = typeof body?.mission_id === 'string' ? body.mission_id : null;
      if (!missionId) throw new Error('no mission');
      router.push(chatHref(target.name, missionId));
    } catch {
      toast.error(t('basicHome.sendFailed'));
      setSending(false);
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    void send();
  }

  const name = me?.user?.name?.trim() ?? '';
  const hero = stage.hero;
  const heroLabel = hero ? identityOf(hero.name).label : '';

  return (
    <div ref={root} className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* The scene's horizon line runs under the agents' feet, never behind
          the greeting (`useHorizonBox`). Graphite and reduced transparency
          paint a plain surface. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0"
        style={{ ...horizon, background: 'var(--backdrop-scene, hsl(var(--surface-0)))' }}
      />
      {/* One composed column in the middle of the screen, not spread to its
          edges: the auto margins centre it while it fits and let it scroll
          from its top when it does not, which `justify-center` would cut. */}
      <div ref={scroller} className="relative flex min-h-0 flex-1 flex-col items-center gap-8 overflow-y-auto px-4 py-6 md:gap-11 md:px-8 md:py-10">
        <header className="mt-auto max-w-2xl text-center">
          <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em] text-foreground sm:text-[34px]">
            <span className="block">{hour === null ? ' ' : greeting(greetingPeriod(hour), name)}</span>
            <span className="block">
              {hero?.state === 'waiting' ? (
                <><em className="italic text-[hsl(var(--primary-text,var(--primary)))]">{heroLabel}</em> {t('basicHome.waitingForYou')}</>
              ) : hero?.state === 'blocked' ? (
                <><em className="italic text-destructive">{heroLabel}</em> {t('basicHome.isBlocked')}</>
              ) : hero?.state === 'working' ? (
                <><em className="italic text-[hsl(var(--primary-text,var(--primary)))]">{heroLabel}</em> {t('basicHome.isWorking')}</>
              ) : (
                t('basicHome.teamReady')
              )}
            </span>
          </h1>
          <p className="mt-2 text-[13px] tabular-nums text-muted-foreground">
            {busy > 0 ? t('basicHome.activeCount', { count: busy }) : t('basicHome.allQuiet')}
          </p>
        </header>

        {everyone.length === 0 ? (loaded && (
          <section className="flex max-w-sm flex-col items-center gap-3 rounded-[var(--radius-card,16px)] bg-card/85 p-6 text-center shadow-elev-2">
            <h2 className="text-[15px] font-semibold text-foreground">{t('basicHome.empty.title')}</h2>
            <p className="text-[13px] text-muted-foreground">{t('basicHome.empty.body')}</p>
            <Button onClick={() => openAgentEditor({ isNew: true })}>{t('basicHome.empty.create')}</Button>
          </section>
        )) : (
          <section aria-label={t('basicHome.stageLabel')} className="flex w-full flex-col items-center gap-5">
            <div ref={feet} className="flex items-end justify-center gap-2 sm:gap-7 md:gap-9">
              {stage.featured.map((agent, index) => (
                <StageAgent
                  key={agent.name}
                  agent={agent}
                  identity={identityOf(agent.name)}
                  rank={index === stage.heroIndex ? 'hero' : Math.abs(index - stage.heroIndex) > 1 ? 'far' : 'near'}
                  phone={phone}
                  selected={target?.name === agent.name}
                  lastPick={lastStagePickRef}
                  onPick={() => { setSelected(agent.name); field.current?.focus(); }}
                  onOpen={(name) => router.push(chatHref(name, ''))}
                />
              ))}
            </div>
            {stage.bench.length > 0 && (
              <div role="group" aria-label={t('basicHome.bench')} className="flex flex-wrap items-center justify-center gap-2">
                {stage.bench.map((agent) => {
                  const identity = identityOf(agent.name);
                  const isSelected = target?.name === agent.name;
                  return (
                    <button
                      key={agent.name}
                      type="button"
                      aria-pressed={isSelected}
                      title={identity.label}
                      aria-label={t('basicHome.pick', { name: identity.label })}
                      onClick={() => { setSelected(agent.name); field.current?.focus(); }}
                      className={cn(
                        'grid size-11 place-items-center rounded-full outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring',
                        isSelected && 'ring-2 ring-primary/60',
                      )}
                    >
                      <AgentAvatar identity={identity} size="sm" roleBadge={false} live={false} className="size-8" />
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        <div className="mb-auto flex w-full max-w-[640px] flex-col items-center gap-4">
          {target && (
            <form
              className="w-full rounded-[var(--radius-card,16px)] border border-border/60 bg-card/95 p-3 shadow-elev-2 transition-colors focus-within:border-primary/40"
              onSubmit={(e) => { e.preventDefault(); void send(); }}
            >
              <textarea
                ref={field}
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKeyDown}
                aria-label={t('basicHome.composerLabel')}
                placeholder={t('basicHome.composerPlaceholder', { agent: targetLabel })}
                className="block w-full resize-none bg-transparent px-1 text-[14px] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground [@media_(pointer:coarse)]:text-[16px]"
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label={t('basicHome.chooseAgent')}
                    className="inline-flex min-h-9 max-w-[60%] items-center gap-1.5 rounded-[var(--radius-control,calc(var(--radius)*0.8))] bg-[hsl(var(--surface-2))] px-2.5 text-[12px] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <AgentAvatar identity={identityOf(target.name)} size="sm" roleBadge={false} live={false} className="size-5" />
                    <span className="truncate">{t('basicHome.to', { agent: targetLabel })}</span>
                    <ChevronDown aria-hidden className="size-3.5 shrink-0" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
                    <DropdownMenuRadioGroup value={target.name} onValueChange={(value) => setSelected(value)}>
                      {everyone.map((agent) => (
                        <DropdownMenuRadioItem key={agent.name} value={agent.name} className="gap-2">
                          <AgentAvatar identity={identityOf(agent.name)} size="sm" roleBadge={false} live={false} />
                          <span className="truncate">{identityOf(agent.name).label}</span>
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <button
                  type="submit"
                  aria-label={t('basicHome.send')}
                  disabled={sending || !draft.trim()}
                  className="grid size-9 shrink-0 place-items-center rounded-[var(--radius-control,calc(var(--radius)*0.8))] bg-primary text-primary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                >
                  <ArrowUp aria-hidden className="size-4" />
                </button>
              </div>
            </form>
          )}

          {recent.length > 0 && (
            <nav aria-label={t('basicHome.resume')} className="flex flex-wrap items-center justify-center gap-2 text-[12px]">
              <span className="text-muted-foreground">{t('basicHome.resume')}</span>
              {recent.map((conversation) => (
                <ChatLink
                  key={conversation.id}
                  href={chatHref(conversation.agent, conversation.id)}
                  className="inline-flex max-w-[240px] items-center gap-2 rounded-[var(--radius-control,calc(var(--radius)*0.8))] border border-border/50 bg-card/85 px-3 py-1.5 text-foreground transition-colors hover:bg-[hsl(var(--surface-2))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <AgentAvatar identity={identityOf(conversation.agent)} size="sm" roleBadge={false} live={false} className="size-5" />
                  <span className="truncate">{conversation.title}</span>
                  <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: RESUME_DOT[conversation.state] }} />
                </ChatLink>
              ))}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}

/** The last stage pick: who, when, and whether its double click opened the chat. */
type StagePick = { name: string; at: number; opened: boolean };

/** How long after a pick a further click of the same burst still means that agent. */
const STAGE_BURST_MS = 600;

/**
 * One agent on the horizon: a click picks it for the message, a click on the
 * agent already picked opens its chat. One gesture for a mouse, a finger and
 * Enter alike. A pick moves the agent to the hero's place, so the rest of a
 * double click on an agent not yet picked lands on whoever took its slot: those
 * clicks open the chat of the agent just picked, once, and pick nobody else.
 */
function StageAgent({ agent, identity, rank, phone, selected, lastPick, onPick, onOpen }: {
  agent: HorizonAgent;
  identity: AgentIdentity;
  rank: 'hero' | 'near' | 'far';
  phone: boolean;
  selected: boolean;
  lastPick: RefObject<StagePick | null>;
  onPick: () => void;
  onOpen: (name: string) => void;
}) {
  // The second click of a double click on the agent already picked would open
  // the chat twice: once opened, the rest of that burst of clicks is ignored.
  const opened = useRef(false);
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    const last = lastPick.current;
    if (e.detail >= 2 && last && Date.now() - last.at < STAGE_BURST_MS) {
      // Each click of the burst keeps it alive, so a triple click opens once too.
      last.at = Date.now();
      if (!last.opened) {
        last.opened = true;
        onOpen(last.name);
      }
      return;
    }
    if (e.detail <= 1) opened.current = false;
    else if (opened.current) return;
    if (selected) {
      opened.current = true;
      onOpen(agent.name);
    } else {
      lastPick.current = { name: agent.name, at: Date.now(), opened: false };
      onPick();
    }
  };
  const size = rank === 'hero' ? (phone ? 'xl' : 'hero') : rank === 'near' ? (phone ? 'lg' : 'stage') : 'lg';
  const label = stageLabelParts(identity.label);
  return (
    <div className={cn('flex flex-col items-center gap-2', rank === 'hero' ? 'w-[84px] sm:w-[136px]' : 'w-[56px] sm:w-[112px]')}>
      <button
        type="button"
        aria-pressed={selected}
        // Read by `useHorizonBox`: the horizon line passes behind the hero's feet.
        data-stage-avatar={rank}
        aria-label={selected ? t('basicHome.openChat', { name: identity.label }) : t('basicHome.pick', { name: identity.label })}
        title={t('basicHome.openHint')}
        onClick={onClick}
        className={cn(
          'relative grid place-items-center rounded-full outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-transparent',
          selected && 'ring-2 ring-primary/50 ring-offset-4 ring-offset-transparent',
        )}
      >
        <AgentAvatar identity={identity} size={size} />
        {rank === 'hero' && (
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-2 left-1/2 h-3 w-[80%] -translate-x-1/2 rounded-[50%]"
            style={{ background: 'var(--mascot-shadow, none)' }}
          />
        )}
      </button>
      {/* Two lines at most, the whole name in the tooltip: the role is what
          tells two agents of one project apart, so it is never the part cut. */}
      <span title={identity.label} className="flex max-w-full flex-col items-center text-center leading-tight">
        {label.scope && <span className="max-w-full truncate text-[10.5px] text-muted-foreground">{label.scope}</span>}
        <span className="line-clamp-2 max-w-full break-words text-[12px] font-semibold text-foreground">{label.name}</span>
      </span>
      {agent.state !== 'idle' && (
        <span className="-mt-1.5 inline-flex max-w-full items-center gap-1.5 text-[11px] text-muted-foreground">
          <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: STATE_DOT[agent.state] }} />
          <span className="truncate">{stateWord(agent.state)}</span>
        </span>
      )}
    </div>
  );
}
