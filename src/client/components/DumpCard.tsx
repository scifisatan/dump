import { useState } from 'react';
import { CalendarDays, Check, Circle, MoreHorizontal, Trash2 } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import {
  DropdownMenu,
  DropdownMenuDivider,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSubMenu,
} from '@astryxdesign/core/DropdownMenu';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { HStack, VStack } from '@astryxdesign/core/Layout';
import { Link } from '@astryxdesign/core/Link';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Text } from '@astryxdesign/core/Text';
import { dueLabel, linkHost, timeLabel } from '../../core/views';
import { isOverdue } from '../../shared/due';
import type { Collection, Dump } from '../../shared/schema';
import { DueMenuItems, DuePicker } from './DueDate';
import { cn } from '../lib/utils';
import { ListDot } from './ListDot';

export type DumpActions = {
  complete: (dump: Dump) => void;
  remove: (dump: Dump) => void;
  file: (dump: Dump, list: string | null) => void;
  due: (dump: Dump, due: string | null) => void;
  openList: (list: string) => void;
  tag: (tag: string) => void;
};

const checked = <Icon icon={Check} size="sm" color="inherit" />;
// Compact metadata pills under a dump: uniform height and quiet weight so dates, lists and tags
// align on one clean line even on narrow phones.
const chip = 'h-6.5 gap-1 px-2 text-xs font-medium';

export function DumpCard({
  dump,
  lists,
  actions,
  showList = true,
  sorting = false,
}: {
  dump: Dump;
  lists: Collection[];
  actions: DumpActions;
  showList?: boolean;
  sorting?: boolean;
}) {
  const [picking, setPicking] = useState(false);
  const list = showList ? lists.find((item) => item.id === dump.list) : undefined;
  const now = Date.now();
  const overdue = isOverdue(dump, now);
  const hasMeta = list || sorting || dump.due || dump.tags.length > 0 || dump.url;
  const dueItems = (
    <DueMenuItems
      due={dump.due}
      set={(due) => actions.due(dump, due)}
      pick={() => setPicking(true)}
    />
  );
  return (
    <HStack
      as="article"
      gap={2}
      vAlign="start"
      paddingInline={3}
      paddingBlock={2}
      className="group animate-card-in transition-colors duration-150 hover:bg-overlay-hover max-phone:px-2.5 max-phone:py-2"
    >
      <IconButton
        variant="ghost"
        size="sm"
        label={dump.done ? `Mark incomplete: ${dump.text}` : `Complete: ${dump.text}`}
        icon={
          <Icon
            icon={dump.done ? Check : Circle}
            size="sm"
            color={dump.done ? 'inherit' : 'secondary'}
            className={dump.done ? 'text-accent' : undefined}
          />
        }
        className={cn(
          'shrink-0 transition-transform duration-150 active:scale-90',
          dump.done ? 'bg-accent-muted text-accent' : 'hover:bg-accent-muted hover:text-accent',
        )}
        onClick={() => actions.complete(dump)}
      />
      <VStack gap={1.5} className="min-w-0 flex-1 py-1">
        <Text
          as="p"
          display="block"
          hasStrikethrough={dump.done}
          color={dump.done ? 'secondary' : 'primary'}
          className="text-[15.5px] leading-[1.48] whitespace-pre-wrap wrap-anywhere"
        >
          {dump.text}
        </Text>
        {hasMeta && (
          <HStack gap={1.5} vAlign="center" wrap="wrap">
            {dump.due && (
              <DropdownMenu
                hasChevron={false}
                renderTrigger={(props) => (
                  <Button
                    {...props}
                    variant="ghost"
                    size="sm"
                    label={`${overdue ? 'Overdue' : 'Due'} ${dueLabel(dump.due!, now)}: change date`}
                    icon={<Icon icon={CalendarDays} size="xsm" color="inherit" />}
                    className={cn(
                      chip,
                      overdue ? 'bg-error-muted text-error' : 'bg-accent-muted text-accent',
                    )}
                  >
                    {dueLabel(dump.due!, now)}
                  </Button>
                )}
              >
                {dueItems}
              </DropdownMenu>
            )}
            {list && (
              <Button
                variant="ghost"
                size="sm"
                label={`Open ${list.label}`}
                icon={<ListDot color={list.color} size="sm" />}
                className={cn(
                  chip,
                  'bg-overlay-hover font-normal text-secondary hover:text-primary',
                )}
                onClick={() => actions.openList(list.id)}
              >
                {list.label}
              </Button>
            )}
            {sorting && !list && (
              <HStack gap={1.5} vAlign="center" className="h-6.5 px-1.5">
                <StatusDot variant="accent" label="Sorting" isPulsing />
                <Text type="supporting" size="xsm">
                  Sorting…
                </Text>
              </HStack>
            )}
            {dump.tags.map((tag) => (
              <Button
                key={tag}
                variant="ghost"
                size="sm"
                label={`#${tag}`}
                className={cn(
                  chip,
                  'bg-overlay-hover font-normal text-secondary hover:text-primary',
                )}
                onClick={() => actions.tag(tag)}
              />
            ))}
            {dump.url && (
              <Link href={dump.url} isExternalLink size="sm" maxLines={1} className="px-1 text-xs">
                {linkHost(dump.url)}
              </Link>
            )}
          </HStack>
        )}
      </VStack>
      <HStack gap={1} vAlign="center" className="shrink-0 pt-0.5">
        <Text
          type="supporting"
          size="xsm"
          hasTabularNumbers
          className="shrink-0 px-1 opacity-70 transition-opacity duration-150 group-hover:opacity-100"
        >
          <time
            dateTime={new Date(dump.created_at).toISOString()}
            title={new Date(dump.created_at).toLocaleString(undefined, {
              dateStyle: 'medium',
              timeStyle: 'medium',
            })}
          >
            {timeLabel(dump.created_at, now)}
          </time>
        </Text>
        <DropdownMenu
          hasChevron={false}
          alignment="end"
          menuWidth={196}
          menuMaxHeight={520}
          renderTrigger={(props) => (
            <IconButton
              {...props}
              variant="ghost"
              size="sm"
              label={`Actions: ${dump.text}`}
              icon={<Icon icon={MoreHorizontal} size="sm" />}
              className="opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 pointer-coarse:opacity-100"
            />
          )}
        >
          <DropdownMenuSubMenu label={dump.due ? 'Change date' : 'Set a date'} icon={CalendarDays}>
            {dueItems}
          </DropdownMenuSubMenu>
          <DropdownMenuDivider />
          <DropdownMenuGroup title="Move to">
            <DropdownMenuItem
              label="Inbox"
              icon={ListDot}
              endContent={!dump.list ? checked : undefined}
              onClick={() => actions.file(dump, null)}
            />
            {lists.map((item) => (
              <DropdownMenuItem
                key={item.id}
                label={item.label}
                icon={() => <ListDot color={item.color} />}
                endContent={item.id === dump.list ? checked : undefined}
                onClick={() => actions.file(dump, item.id)}
              />
            ))}
          </DropdownMenuGroup>
          <DropdownMenuDivider />
          <DropdownMenuItem
            label={dump.done ? 'Mark incomplete' : 'Mark done'}
            icon={Check}
            onClick={() => actions.complete(dump)}
          />
          <DropdownMenuItem
            label="Remove dump"
            icon={Trash2}
            variant="destructive"
            onClick={() => actions.remove(dump)}
          />
        </DropdownMenu>
      </HStack>
      {picking && (
        <DuePicker
          due={dump.due}
          save={(due) => actions.due(dump, due)}
          close={() => setPicking(false)}
        />
      )}
    </HStack>
  );
}
