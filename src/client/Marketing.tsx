import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Asterisk,
  CalendarDays,
  Check,
  Circle,
  Cloud,
  Command,
  Laptop,
  Lock,
  Search,
  Smartphone,
  Sparkles,
  Sun,
} from 'lucide-react';
import { AppShell } from '@astryxdesign/core/AppShell';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Code } from '@astryxdesign/core/Code';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { HStack, Layout, LayoutContent, LayoutFooter, VStack } from '@astryxdesign/core/Layout';
import { Link } from '@astryxdesign/core/Link';
import { Section } from '@astryxdesign/core/Section';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TopNav } from '@astryxdesign/core/TopNav';
import { dueLabel } from '../core/views';
import { parseDue } from '../shared/due';
import { DEFAULT_LISTS, listPrefix } from '../shared/schema';
import { Brand } from './components/Brand';
import { ListDot } from './components/ListDot';
import { hasNotebook } from './registry';

const loadOnboarding = () => import('./components/Onboarding');
const Onboarding = lazy(loadOnboarding);

type DemoItem = {
  id: string;
  section: 'due' | 'today';
  text: string;
  list?: { label: string; color: string };
  due?: string;
  tags?: string[];
  link?: string;
  sorting?: boolean;
  done?: boolean;
  time: string;
};

const initialDemoItems: DemoItem[] = [
  {
    id: 'demo-1',
    section: 'due',
    text: 'Call the dentist to move Thursday’s appointment',
    list: { label: 'To do', color: '#c47620' },
    due: 'Today',
    time: '9:14 AM',
  },
  {
    id: 'demo-2',
    section: 'due',
    text: 'Ceramic pour-over kettle and paper filters',
    list: { label: 'Buy', color: '#3a7c6b' },
    link: 'fellowproducts.com',
    time: '11:02 AM',
  },
  {
    id: 'demo-3',
    section: 'today',
    text: 'A tiny reading nook by the south window',
    list: { label: 'Ideas', color: '#9b84d6' },
    tags: ['home'],
    time: '2:40 PM',
  },
  {
    id: 'demo-4',
    section: 'today',
    text: 'That lighthouse keeper documentary everyone mentioned',
    list: { label: 'Watch', color: '#6395c3' },
    time: 'just now',
  },
];

const quickPrompts = [
  'Ceramic kettle by friday',
  'Watch Past Lives #films',
  '!ideas Quiet Sunday walk route #weekend',
];

const anatomyExamples = [
  {
    id: 'rent',
    label: 'Date + prefix',
    raw: 'Pay studio rent by friday !todo #home',
    tokens: [
      { kind: 'Kept verbatim', value: 'Pay studio rent by friday #home', accent: false },
      { kind: 'Parsed day', value: 'Friday → waits in Today', accent: true },
      { kind: 'Filed via prefix', value: 'To do', dot: '#c47620' },
      { kind: 'Tag extracted', value: '#home', accent: false },
    ],
  },
  {
    id: 'kettle',
    label: 'Link + auto-file',
    raw: 'Ceramic pour-over kettle https://fellowproducts.com',
    tokens: [
      { kind: 'Kept verbatim', value: 'Ceramic pour-over kettle…', accent: false },
      { kind: 'Filed by Jev', value: 'Buy (0.94 confidence)', dot: '#3a7c6b' },
      { kind: 'Domain chip', value: 'fellowproducts.com ↗', accent: true },
      { kind: 'Saved locally', value: 'Same tick · works offline', accent: false },
    ],
  },
  {
    id: 'film',
    label: 'Pure thought',
    raw: 'Rewatch the train documentary on Sunday evening',
    tokens: [
      { kind: 'Kept verbatim', value: 'Rewatch the train documentary…', accent: false },
      { kind: 'Parsed day', value: 'Sunday → Coming up', accent: true },
      { kind: 'Filed by Jev', value: 'Watch', dot: '#6395c3' },
      { kind: 'AI rule', value: 'Never edits or deletes your words', accent: false },
    ],
  },
] as const;

function guessDemoList(text: string) {
  const lower = text.toLowerCase();
  if (/(buy|kettle|milk|coffee|beans|lamp|order|groceries|shop)/.test(lower))
    return DEFAULT_LISTS.find((l) => l.id === 'buy') ?? DEFAULT_LISTS[0];
  if (/(watch|film|movie|documentary|show|series|episode|past lives)/.test(lower))
    return DEFAULT_LISTS.find((l) => l.id === 'watch') ?? DEFAULT_LISTS[0];
  if (/(idea|walk|nook|design|build|sketch|book|read)/.test(lower))
    return DEFAULT_LISTS.find((l) => l.id === 'ideas') ?? DEFAULT_LISTS[0];
  return DEFAULT_LISTS.find((l) => l.id === 'todo') ?? DEFAULT_LISTS[0];
}

const arrow = <Icon icon={ArrowRight} size="sm" color="inherit" />;

// Returning visitors go straight to their notebook; new ones open onboarding in place. Every
// start button on the page carries the same label.
function Start({
  returning,
  onStart,
  variant = 'primary',
  size,
}: {
  returning: boolean;
  onStart: () => void;
  variant?: 'primary' | 'secondary';
  size?: 'md' | 'lg';
}) {
  const label = returning ? 'Open your space' : 'Get started';
  return returning ? (
    <Button href="/" label={label} variant={variant} size={size} endContent={arrow} />
  ) : (
    <Button label={label} variant={variant} size={size} endContent={arrow} onClick={onStart} />
  );
}

function LiveNotebookPreview() {
  const [items, setItems] = useState<DemoItem[]>(initialDemoItems);
  const [draft, setDraft] = useState('');
  const timersRef = useRef<number[]>([]);
  useEffect(
    () => () => {
      for (const id of timersRef.current) window.clearTimeout(id);
    },
    [],
  );

  const now = Date.now();
  const parsedPrefix = listPrefix(draft, DEFAULT_LISTS);
  const matchedList = parsedPrefix
    ? DEFAULT_LISTS.find((item) => item.id === parsedPrefix.list)
    : undefined;
  const parsedDue = parseDue(draft, now);

  function captureDemo(raw: string) {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const prefix = listPrefix(trimmed, DEFAULT_LISTS);
    const explicitList = prefix ? DEFAULT_LISTS.find((item) => item.id === prefix.list) : undefined;
    const cleanText = prefix ? trimmed.slice(prefix.length).trim() : trimmed;
    if (!cleanText) return;
    const due = parseDue(cleanText, Date.now());
    const tags = [...cleanText.matchAll(/(?:^|\s)#([\p{L}\p{N}_-]{1,32})/gu)].map((m) => m[1]);
    const id = `demo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setItems((prev) => [
      ...prev,
      {
        id,
        section: due ? 'due' : 'today',
        text: cleanText,
        list: explicitList ? { label: explicitList.label, color: explicitList.color } : undefined,
        due: due ? dueLabel(due, Date.now()) : undefined,
        tags,
        sorting: !explicitList,
        time: 'now',
      },
    ]);
    setDraft('');

    // Simulate Jev's post-capture filing: instant local appearance, then quiet filing 650ms later.
    if (!explicitList) {
      const guessed = guessDemoList(cleanText);
      const timer = window.setTimeout(() => {
        setItems((prev) =>
          prev.map((item) =>
            item.id === id
              ? { ...item, sorting: false, list: { label: guessed.label, color: guessed.color } }
              : item,
          ),
        );
      }, 650);
      timersRef.current.push(timer);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    captureDemo(draft);
  }

  function toggleItem(id: string) {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));
  }

  const dueItems = items.filter((item) => item.section === 'due');
  const todayItems = items.filter((item) => item.section === 'today');

  const renderRow = (item: DemoItem, index: number) => (
    <VStack key={item.id}>
      {index > 0 && <Divider />}
      <HStack
        gap={2}
        vAlign="start"
        paddingInline={4}
        paddingBlock={2}
        className="animate-card-in transition-colors duration-150 hover:bg-overlay-hover max-phone:px-3"
      >
        <IconButton
          variant="ghost"
          size="sm"
          label={item.done ? `Mark incomplete: ${item.text}` : `Complete: ${item.text}`}
          icon={
            <Icon
              icon={item.done ? Check : Circle}
              size="sm"
              color={item.done ? 'inherit' : 'secondary'}
              className={item.done ? 'text-accent' : undefined}
            />
          }
          onClick={() => toggleItem(item.id)}
        />
        <VStack gap={1.5} className="min-w-0 flex-1 py-1">
          <Text
            as="p"
            display="block"
            hasStrikethrough={item.done}
            color={item.done ? 'secondary' : 'primary'}
            className="text-[15px] leading-[1.48]"
          >
            {item.text}
          </Text>
          {(item.due || item.list || item.sorting || item.tags?.length || item.link) && (
            <HStack gap={1.5} vAlign="center" wrap="wrap">
              {item.due && (
                <HStack
                  gap={1}
                  vAlign="center"
                  className="rounded-full bg-accent-muted px-2 py-0.5 text-accent"
                >
                  <Icon icon={CalendarDays} size="xsm" color="inherit" />
                  <Text type="supporting" size="xsm" color="inherit" weight="medium">
                    {item.due}
                  </Text>
                </HStack>
              )}
              {item.list && (
                <HStack
                  gap={1.5}
                  vAlign="center"
                  className="rounded-full bg-overlay-hover px-2 py-0.5"
                >
                  <ListDot color={item.list.color} size="sm" />
                  <Text type="supporting" size="xsm">
                    {item.list.label}
                  </Text>
                </HStack>
              )}
              {item.sorting && !item.list && (
                <HStack
                  gap={1.5}
                  vAlign="center"
                  className="rounded-full bg-accent-muted px-2 py-0.5"
                >
                  <StatusDot variant="accent" label="Sorting" isPulsing />
                  <Text type="supporting" size="xsm" color="accent">
                    Sorting…
                  </Text>
                </HStack>
              )}
              {item.tags?.map((tag) => (
                <Text
                  key={tag}
                  type="supporting"
                  size="xsm"
                  className="rounded-full bg-overlay-hover px-2 py-0.5"
                >
                  #{tag}
                </Text>
              ))}
              {item.link && (
                <Text type="supporting" size="xsm" color="accent" className="px-1">
                  {item.link} ↗
                </Text>
              )}
            </HStack>
          )}
        </VStack>
        <Text
          type="supporting"
          size="xsm"
          hasTabularNumbers
          className="shrink-0 pt-1.5 opacity-70 max-phone:hidden"
        >
          {item.time}
        </Text>
      </HStack>
    </VStack>
  );

  return (
    <Card
      padding={0}
      maxWidth={860}
      className="stage-glow animate-stage-in mx-auto w-full overflow-hidden rounded-[24px]"
      aria-label="Interactive preview of Dump"
    >
      <Section
        dividers={['bottom']}
        paddingInline={5}
        paddingBlock={3}
        className="max-phone:px-3.5"
      >
        <HStack hAlign="between" vAlign="center">
          <HStack gap={3} vAlign="center">
            <HStack gap={1.5} vAlign="center" className="max-phone:hidden" aria-hidden>
              <ListDot color="#b5bea0" size="sm" />
              <ListDot color="#b5bea0" size="sm" />
              <ListDot color="#b5bea0" size="sm" />
            </HStack>
            <Brand size="compact" />
          </HStack>
          <HStack gap={2} vAlign="center">
            <HStack
              gap={1.5}
              vAlign="center"
              className="rounded-full bg-accent-muted px-2.5 py-1 text-accent max-phone:hidden"
            >
              <Icon icon={Sparkles} size="xsm" color="inherit" />
              <Text type="supporting" size="xsm" color="inherit" weight="medium" hasTabularNumbers>
                Today · {items.filter((i) => !i.done).length} open
              </Text>
            </HStack>
            <HStack gap={1} vAlign="center" className="rounded-full bg-overlay-hover px-2.5 py-1">
              <Icon icon={Search} size="xsm" color="secondary" />
              <Text type="supporting" size="xsm" className="max-phone:hidden">
                ⌘K
              </Text>
            </HStack>
          </HStack>
        </HStack>
      </Section>

      <VStack gap={4} padding={5} className="bg-body/65 max-phone:p-3">
        <VStack gap={1.5}>
          <HStack hAlign="between" vAlign="center" paddingInline={1}>
            <Text
              type="supporting"
              size="xsm"
              weight="medium"
              className="tracking-[0.12em] uppercase"
            >
              Due today
            </Text>
            <Text type="supporting" size="xsm" hasTabularNumbers>
              {dueItems.length}
            </Text>
          </HStack>
          <Section
            padding={0}
            className="overflow-hidden rounded-[16px] border border-border bg-surface"
          >
            {dueItems.map(renderRow)}
          </Section>
        </VStack>

        <VStack gap={1.5}>
          <HStack hAlign="between" vAlign="center" paddingInline={1}>
            <Text
              type="supporting"
              size="xsm"
              weight="medium"
              className="tracking-[0.12em] uppercase"
            >
              Dumped today
            </Text>
            <Text type="supporting" size="xsm" hasTabularNumbers>
              {todayItems.length}
            </Text>
          </HStack>
          <Section
            padding={0}
            className="overflow-hidden rounded-[16px] border border-border bg-surface"
          >
            {todayItems.map(renderRow)}
          </Section>
        </VStack>

        <form onSubmit={handleSubmit}>
          <VStack gap={2}>
            <HStack
              gap={2}
              vAlign="center"
              paddingInline={3}
              paddingBlock={1.5}
              className="rounded-[18px] border border-border-strong bg-surface shadow-sm transition-colors duration-150 focus-within:border-border-emphasized"
            >
              <Icon icon={Asterisk} size="sm" color="inherit" className="shrink-0 text-accent" />
              <TextInput
                label="Try typing a thought"
                isLabelHidden
                placeholder="Drop a thought — try “Ceramic kettle by friday”…"
                value={draft}
                onChange={setDraft}
                containerClassName="min-w-0 flex-1"
                controlClassName="border-0 bg-transparent shadow-none outline-none ring-0 px-0"
              />
              {matchedList && (
                <HStack
                  gap={1}
                  vAlign="center"
                  className="shrink-0 rounded-full bg-overlay-hover px-2 py-0.5 max-phone:hidden"
                >
                  <ListDot color={matchedList.color} size="sm" />
                  <Text type="supporting" size="xsm">
                    {matchedList.label}
                  </Text>
                </HStack>
              )}
              {parsedDue && (
                <HStack
                  gap={1}
                  vAlign="center"
                  className="shrink-0 rounded-full bg-accent-muted px-2 py-0.5 text-accent max-phone:hidden"
                >
                  <Icon icon={CalendarDays} size="xsm" color="inherit" />
                  <Text type="supporting" size="xsm" color="inherit">
                    {dueLabel(parsedDue, now)}
                  </Text>
                </HStack>
              )}
              <IconButton
                type="submit"
                variant="primary"
                size="sm"
                label="Try dump"
                isDisabled={!draft.trim()}
                icon={<Icon icon={ArrowUp} size="sm" color="inherit" />}
              />
            </HStack>
            <HStack gap={1.5} vAlign="center" wrap="wrap" paddingInline={1}>
              <Text type="supporting" size="xsm">
                Click to watch Dump sort it live:
              </Text>
              {quickPrompts.map((prompt) => (
                <Button
                  key={prompt}
                  variant="ghost"
                  size="sm"
                  label={prompt}
                  className="h-6.5 bg-overlay-hover px-2.5 text-xs font-normal text-secondary hover:bg-overlay-pressed hover:text-primary"
                  onClick={() => captureDemo(prompt)}
                />
              ))}
            </HStack>
          </VStack>
        </form>
      </VStack>
    </Card>
  );
}

function ObsidianAnatomyBand() {
  const [selected, setSelected] = useState(0);
  const current = anatomyExamples[selected] ?? anatomyExamples[0];

  return (
    <Section
      variant="transparent"
      padding={8}
      className="obsidian-stage relative overflow-hidden rounded-[28px] max-phone:rounded-[22px] max-phone:p-5"
    >
      <Icon
        icon={Asterisk}
        color="inherit"
        aria-hidden
        className="animate-slow-spin pointer-events-none absolute -top-24 -right-24 size-96 text-[#d8ee79] opacity-[0.05] max-phone:hidden"
      />
      <VStack gap={6} className="relative">
        <HStack hAlign="between" vAlign="end" wrap="wrap" gap={4}>
          <VStack gap={2} className="max-w-[540px]">
            <Heading
              level={2}
              type="display-3"
              color="inherit"
              className="text-[#ecefe3] tracking-[-0.03em]"
            >
              Type once. Everything else falls into place.
            </Heading>
            <Text color="inherit" className="text-[16px] leading-[1.6] text-[#9aa588]">
              Write in plain sentences. Dump detects dates, links, tags, and prefixes without making
              you touch a single form—and never rewrites your words.
            </Text>
          </VStack>
          <HStack gap={1.5} wrap="wrap">
            {anatomyExamples.map((example, idx) => (
              <Button
                key={example.id}
                size="sm"
                variant={selected === idx ? 'primary' : 'ghost'}
                label={example.label}
                className={
                  selected === idx
                    ? undefined
                    : 'border border-[#2d3324] bg-[#1a1d14] text-[#c7d0b8] hover:bg-[#23281b]'
                }
                onClick={() => setSelected(idx)}
              />
            ))}
          </HStack>
        </HStack>

        <VStack gap={4} padding={6} className="obsidian-panel rounded-[20px] max-phone:p-4">
          <HStack gap={3} vAlign="center">
            <Icon icon={Asterisk} color="inherit" className="shrink-0 text-[#d8ee79]" />
            <Text
              color="inherit"
              className="text-[24px] font-medium tracking-[-0.025em] text-[#ecefe3] max-phone:text-[18px]"
            >
              {current.raw}
            </Text>
          </HStack>
          <Grid columns={{ minWidth: 190, max: 4 }} gap={3}>
            {current.tokens.map((token) => (
              <VStack
                key={token.kind}
                gap={1}
                padding={3}
                className="rounded-[14px] border border-[#2a3021] bg-[#14170f]"
              >
                <Text
                  type="supporting"
                  size="xsm"
                  color="inherit"
                  className="tracking-[0.08em] text-[#859075] uppercase"
                >
                  {token.kind}
                </Text>
                <HStack gap={1.5} vAlign="center">
                  {'dot' in token && token.dot && <ListDot color={token.dot} size="sm" />}
                  <Text
                    size="sm"
                    weight="medium"
                    color="inherit"
                    className={
                      'accent' in token && token.accent ? 'text-[#d8ee79]' : 'text-[#ecefe3]'
                    }
                  >
                    {token.value}
                  </Text>
                </HStack>
              </VStack>
            ))}
          </Grid>
        </VStack>

        <Grid columns={{ minWidth: 200, max: 3 }} gap={5} className="pt-1">
          <VStack gap={1}>
            <Text
              color="inherit"
              hasTabularNumbers
              className="text-[36px] font-semibold tracking-[-0.04em] text-[#d8ee79] leading-none"
            >
              0 ms
            </Text>
            <Text size="sm" weight="medium" color="inherit" className="text-[#ecefe3]">
              Synchronous local capture
            </Text>
            <Text type="supporting" color="inherit" className="text-[#8e997d]">
              Saved in memory the instant you hit Enter. Persistence and sync happen quietly after.
            </Text>
          </VStack>
          <VStack gap={1}>
            <Text
              color="inherit"
              hasTabularNumbers
              className="text-[36px] font-semibold tracking-[-0.04em] text-[#d8ee79] leading-none"
            >
              1 key
            </Text>
            <Text size="sm" weight="medium" color="inherit" className="text-[#ecefe3]">
              No accounts or subscriptions
            </Text>
            <Text type="supporting" color="inherit" className="text-[#8e997d]">
              Run device-only in your browser, or connect your own Cloudflare Worker with one owner
              key.
            </Text>
          </VStack>
          <VStack gap={1}>
            <Text
              color="inherit"
              hasTabularNumbers
              className="text-[36px] font-semibold tracking-[-0.04em] text-[#d8ee79] leading-none"
            >
              3 apps
            </Text>
            <Text size="sm" weight="medium" color="inherit" className="text-[#ecefe3]">
              Web, Mac & native Phone
            </Text>
            <Text type="supporting" color="inherit" className="text-[#8e997d]">
              Every client runs the exact same CRDT core, so offline edits merge cleanly everywhere.
            </Text>
          </VStack>
        </Grid>
      </VStack>
    </Section>
  );
}

function EcosystemBento() {
  return (
    <VStack gap={6} id="how-it-works">
      <VStack gap={2} className="max-w-[560px]">
        <Heading level={2} type="display-3" className="tracking-[-0.03em]">
          Built for how thoughts actually arrive.
        </Heading>
        <Text color="secondary" className="text-[16px] leading-[1.6]">
          Half a sentence on a walk, a link from a friend, a deadline mid-call. Every surface gets
          out of your way in under a second.
        </Text>
      </VStack>

      <Grid columns={{ minWidth: 300, max: 2 }} gap={5}>
        {/* Left column: Mac + Phone surface vignettes */}
        <Card padding={6} className="card-lift border border-border max-phone:p-4">
          <VStack gap={5}>
            <VStack gap={2}>
              <HStack gap={2} vAlign="center">
                <Icon icon={Laptop} size="sm" color="inherit" className="text-accent" />
                <Icon icon={Smartphone} size="sm" color="inherit" className="text-accent" />
                <Text
                  type="supporting"
                  size="xsm"
                  weight="medium"
                  className="tracking-[0.1em] uppercase"
                >
                  Everywhere you think
                </Text>
              </HStack>
              <Heading level={3}>Instant on Mac. One-handed on Phone.</Heading>
              <Text color="secondary" className="leading-[1.6]">
                Summon the Mac menu bar anywhere with a global shortcut, or swipe through Today on
                iOS and Android with native haptics and offline SQLite.
              </Text>
            </VStack>

            <VStack gap={3}>
              {/* Mac Quick Capture HUD miniature */}
              <VStack gap={2} padding={4} className="obsidian-panel rounded-[16px] text-[#ecefe3]">
                <HStack hAlign="between" vAlign="center">
                  <HStack gap={1.5} vAlign="center">
                    <Icon icon={Command} size="xsm" color="inherit" className="text-[#d8ee79]" />
                    <Text type="supporting" size="xsm" color="inherit" className="text-[#95a082]">
                      Mac quick capture
                    </Text>
                  </HStack>
                  <Text
                    type="supporting"
                    size="xsm"
                    color="inherit"
                    className="rounded-md border border-[#323828] px-1.5 py-0.5 text-[#c7d0b8]"
                  >
                    ⌘⇧D
                  </Text>
                </HStack>
                <HStack gap={2} vAlign="center" className="pt-1">
                  <Icon
                    icon={Asterisk}
                    size="sm"
                    color="inherit"
                    className="shrink-0 text-[#d8ee79]"
                  />
                  <Text size="sm" color="inherit" className="flex-1 text-[#ecefe3]">
                    Ask Sam for that Kyoto ramen spot tomorrow
                  </Text>
                  <HStack
                    gap={1}
                    vAlign="center"
                    className="shrink-0 rounded-full bg-[#d8ee79] px-2.5 py-0.5 text-[#23271a]"
                  >
                    <Text size="xsm" weight="semibold" color="inherit">
                      Dump ↵
                    </Text>
                  </HStack>
                </HStack>
              </VStack>

              {/* Live sync bridge indicator */}
              <HStack hAlign="between" vAlign="center" paddingInline={2}>
                <HStack gap={1.5} vAlign="center">
                  <StatusDot variant="accent" label="Live sync" isPulsing />
                  <Text type="supporting" size="xsm">
                    Synced via WebSocket CRDT
                  </Text>
                </HStack>
                <Text type="supporting" size="xsm" hasTabularNumbers>
                  &lt; 50 ms
                </Text>
              </HStack>

              {/* Phone grouped card + swipe-to-done miniature */}
              <Section
                variant="transparent"
                padding={0}
                className="overflow-hidden rounded-[16px] border border-border bg-surface"
              >
                <HStack vAlign="stretch">
                  <HStack
                    gap={1.5}
                    vAlign="center"
                    paddingInline={3}
                    className="shrink-0 bg-accent-bg text-on-accent"
                  >
                    <Icon icon={Check} size="sm" color="inherit" />
                    <Text size="xsm" weight="semibold" color="inherit">
                      Done
                    </Text>
                  </HStack>
                  <HStack
                    gap={2}
                    vAlign="center"
                    paddingInline={3}
                    paddingBlock={3}
                    className="min-w-0 flex-1 bg-surface"
                  >
                    <VStack gap={0.5} className="min-w-0 flex-1">
                      <Text size="sm" maxLines={1}>
                        Book train tickets for Friday morning
                      </Text>
                      <HStack gap={1.5} vAlign="center">
                        <Text
                          type="supporting"
                          size="xsm"
                          color="accent"
                          className="rounded-full bg-accent-muted px-2 py-0.5"
                        >
                          Friday
                        </Text>
                        <HStack gap={1} vAlign="center">
                          <ListDot color="#c47620" size="sm" />
                          <Text type="supporting" size="xsm">
                            To do
                          </Text>
                        </HStack>
                      </HStack>
                    </VStack>
                  </HStack>
                </HStack>
                <Divider />
                <HStack gap={2} vAlign="center" paddingInline={3} paddingBlock={3}>
                  <Icon icon={Circle} size="sm" color="secondary" className="shrink-0" />
                  <VStack gap={0.5} className="min-w-0 flex-1">
                    <Text size="sm" maxLines={1}>
                      Ask Sam for that Kyoto ramen spot tomorrow
                    </Text>
                    <HStack gap={1.5} vAlign="center">
                      <Text
                        type="supporting"
                        size="xsm"
                        color="accent"
                        className="rounded-full bg-accent-muted px-2 py-0.5"
                      >
                        Tomorrow
                      </Text>
                      <HStack gap={1} vAlign="center">
                        <ListDot color="#9b84d6" size="sm" />
                        <Text type="supporting" size="xsm">
                          Ideas
                        </Text>
                      </HStack>
                    </HStack>
                  </VStack>
                </HStack>
              </Section>
            </VStack>
          </VStack>
        </Card>

        {/* Right column: Today cadence + Private sync */}
        <VStack gap={5}>
          <Card padding={6} className="card-lift flex-1 border border-border max-phone:p-4">
            <VStack gap={4} className="h-full justify-between">
              <VStack gap={2}>
                <HStack gap={2} vAlign="center">
                  <Icon icon={Sun} size="sm" color="inherit" className="text-accent" />
                  <Text
                    type="supporting"
                    size="xsm"
                    weight="medium"
                    className="tracking-[0.1em] uppercase"
                  >
                    Calm cadence
                  </Text>
                </HStack>
                <Heading level={3}>Today surfaces what matters. Quiet when it’s clear.</Heading>
                <Text color="secondary" className="leading-[1.6]">
                  Mention a day and it waits in Today until it’s due—no nagging reminders, no badge
                  anxiety. Clear your day and Dump greets you with stillness.
                </Text>
              </VStack>
              <HStack gap={2} wrap="wrap">
                <HStack
                  gap={1.5}
                  vAlign="center"
                  className="rounded-full bg-error-muted px-3 py-1 text-error"
                >
                  <StatusDot variant="error" label="Overdue" />
                  <Text size="xsm" weight="medium" color="inherit">
                    1 overdue
                  </Text>
                </HStack>
                <HStack
                  gap={1.5}
                  vAlign="center"
                  className="rounded-full bg-accent-muted px-3 py-1 text-accent"
                >
                  <Icon icon={CalendarDays} size="xsm" color="inherit" />
                  <Text size="xsm" weight="medium" color="inherit">
                    2 due today
                  </Text>
                </HStack>
                <HStack
                  gap={1.5}
                  vAlign="center"
                  className="rounded-full bg-overlay-hover px-3 py-1"
                >
                  <Icon icon={Sun} size="xsm" color="secondary" />
                  <Text type="supporting" size="xsm">
                    A clear day.
                  </Text>
                </HStack>
              </HStack>
            </VStack>
          </Card>

          <Card
            padding={6}
            className="card-lift flex-1 border border-border max-phone:p-4"
            id="private-by-design"
          >
            <VStack gap={4} className="h-full justify-between">
              <VStack gap={2}>
                <HStack gap={2} vAlign="center">
                  <Icon icon={Lock} size="sm" color="inherit" className="text-accent" />
                  <Text
                    type="supporting"
                    size="xsm"
                    weight="medium"
                    className="tracking-[0.1em] uppercase"
                  >
                    Private by architecture
                  </Text>
                </HStack>
                <Heading level={3}>Your device. Or your own server. Nowhere else.</Heading>
                <Text color="secondary" className="leading-[1.6]">
                  Start right in this browser with local storage and portable JSON backups, or relay
                  live CRDT sync through your own Cloudflare Worker—no third-party database ever
                  reads your thoughts.
                </Text>
              </VStack>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <HStack
                  gap={1.5}
                  vAlign="center"
                  className="rounded-full bg-overlay-hover px-3 py-1"
                >
                  <Icon icon={Laptop} size="xsm" color="secondary" />
                  <Text type="supporting" size="xsm">
                    IndexedDB / SQLite
                  </Text>
                </HStack>
                <Text type="supporting" size="xsm">
                  ↔
                </Text>
                <HStack
                  gap={1.5}
                  vAlign="center"
                  className="rounded-full bg-accent-muted px-3 py-1 text-accent"
                >
                  <Icon icon={Cloud} size="xsm" color="inherit" />
                  <Text size="xsm" weight="medium" color="inherit">
                    Your Worker
                  </Text>
                </HStack>
                <Text type="supporting" size="xsm">
                  ·
                </Text>
                <Code size="inherit">backup.json</Code>
              </HStack>
            </VStack>
          </Card>
        </VStack>
      </Grid>
    </VStack>
  );
}

export default function Marketing() {
  const returning = hasNotebook();
  const [onboarding, setOnboarding] = useState(false);
  useEffect(() => {
    if (!returning) void loadOnboarding();
  }, [returning]);
  const start = { returning, onStart: () => setOnboarding(true) };

  return (
    <AppShell
      height="auto"
      variant="wash"
      mobileNav={false}
      topNav={
        <TopNav
          label="Dump"
          heading={
            <Link href="/marketing" label="About Dump">
              <Brand size="compact" />
            </Link>
          }
          centerContent={
            <HStack gap={5} vAlign="center" className="max-phone:hidden">
              <Link href="#how-it-works" isStandalone>
                How it works
              </Link>
              <Link href="#private-by-design" isStandalone>
                Private & offline
              </Link>
            </HStack>
          }
          endContent={<Start {...start} variant="secondary" />}
        />
      }
    >
      <Layout
        height="auto"
        contentWidth={1120}
        content={
          <LayoutContent padding={0} className="marketing-aura overflow-x-clip">
            <VStack gap={10} padding={6} className="mx-auto max-w-[1120px] max-phone:px-4">
              {/* Act 1: Monumental Hero + Live Interactive Studio Stage */}
              <VStack gap={8} hAlign="center" paddingBlockStart={8} className="max-phone:pt-4">
                <VStack gap={4} hAlign="center" className="animate-hero-in max-w-[920px]">
                  <Heading
                    level={1}
                    type="display-1"
                    justify="center"
                    textWrap="balance"
                    className="text-[clamp(2.55rem,5.6vw,4.75rem)] leading-[1.02] font-semibold tracking-[-0.04em]"
                  >
                    Your mind is for ideas.
                    <br className="max-phone:hidden" /> Not holding onto them.
                  </Heading>
                  <Text
                    color="secondary"
                    justify="center"
                    textWrap="pretty"
                    className="max-w-[52ch] text-[18px] leading-[1.6] max-phone:text-[16px]"
                  >
                    The book someone mentioned, a half-formed plan, that link for later. Drop it in
                    one box—Dump reads dates as you type, files each thought into the right list,
                    and stays out of your way.
                  </Text>
                </VStack>

                <VStack gap={3} hAlign="center" className="animate-hero-in mb-2">
                  <HStack gap={3} vAlign="center" wrap="wrap" hAlign="center">
                    <Start {...start} size="lg" />
                    <Button
                      href="#how-it-works"
                      variant="secondary"
                      size="lg"
                      label="See how it works"
                    />
                  </HStack>
                  <Text type="supporting" size="xsm" justify="center">
                    Web · Mac menu bar · iOS & Android · Private & offline-first
                  </Text>
                </VStack>

                <LiveNotebookPreview />
              </VStack>

              {/* Act 2: High-Contrast Obsidian Interactive Anatomy Stage */}
              <ObsidianAnatomyBand />

              {/* Act 3: Asymmetric Cross-Platform Bento */}
              <EcosystemBento />

              {/* Act 4: Monumental Obsidian Closing Poster */}
              <Section
                variant="transparent"
                padding={10}
                className="obsidian-finale relative overflow-hidden rounded-[28px] max-phone:rounded-[22px] max-phone:p-7"
              >
                <VStack gap={5} hAlign="center" className="relative">
                  <HStack
                    hAlign="center"
                    vAlign="center"
                    className="size-12 -rotate-5 rounded-[14px] bg-[#d8ee79] text-[#23271a] shadow-lg"
                    aria-hidden
                  >
                    <Icon icon={Asterisk} size="lg" color="inherit" />
                  </HStack>
                  <Heading
                    level={2}
                    type="display-2"
                    justify="center"
                    textWrap="balance"
                    color="inherit"
                    className="max-w-[620px] text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-[#ecefe3]"
                  >
                    Less to carry. More room to think.
                  </Heading>
                  <Start {...start} size="lg" />
                  <Text
                    type="supporting"
                    justify="center"
                    color="inherit"
                    className="text-[#95a082]"
                  >
                    Bring your own server, or keep everything on this device.
                  </Text>
                </VStack>
              </Section>
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider padding={6}>
            <HStack gap={5} hAlign="between" vAlign="center" wrap="wrap">
              <Brand size="compact" />
              <Text type="supporting">Out of your head. Into your space.</Text>
            </HStack>
          </LayoutFooter>
        }
      />
      {onboarding && (
        <Suspense>
          <Onboarding onClose={() => setOnboarding(false)} />
        </Suspense>
      )}
    </AppShell>
  );
}
