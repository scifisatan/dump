import { useEffect, useState } from 'react';
import { Asterisk, CalendarDays, ChevronRight, Trash2 } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Divider } from '@astryxdesign/core/Divider';
import { Icon } from '@astryxdesign/core/Icon';
import { HStack, Layout, LayoutContent, VStack } from '@astryxdesign/core/Layout';
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import { dueLabel, linkHost } from '../../core/views';
import type { Collection, Dump } from '../../shared/schema';
import type { DumpActions } from './DumpCard';
import { ListDot } from './ListDot';

export function TriageDialog({
  dumps,
  lists,
  actions,
  close,
}: {
  dumps: Dump[];
  lists: Collection[];
  actions: DumpActions;
  close: () => void;
}) {
  const [index, setIndex] = useState(0);
  const current = dumps.length ? dumps[index % dumps.length] : undefined;
  const now = Date.now();
  useEffect(() => {
    function shortcuts(event: KeyboardEvent) {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      )
        return;
      if (!current) return;
      const list = /^[1-9]$/.test(event.key) ? lists[Number(event.key) - 1] : undefined;
      if (list) {
        event.preventDefault();
        actions.file(current, list.id);
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setIndex((value) => value + 1);
      }
      if (event.key === 'Backspace') {
        event.preventDefault();
        actions.remove(current);
      }
    }
    document.addEventListener('keydown', shortcuts);
    return () => document.removeEventListener('keydown', shortcuts);
  }, [current, lists, actions]);
  return (
    <Dialog
      isOpen
      width={520}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Layout
        header={
          <DialogHeader
            title="A little sorting session."
            subtitle={
              dumps.length
                ? `${dumps.length} ${dumps.length === 1 ? 'thought' : 'thoughts'} to give a home. There’s no hurry.`
                : 'Every thought has a home. A little lighter.'
            }
            onOpenChange={() => close()}
          />
        }
        content={
          <LayoutContent padding={5}>
            {current ? (
              <VStack gap={4}>
                <Card variant="muted" padding={4} className="border border-border">
                  <VStack gap={2}>
                    <Text
                      as="p"
                      display="block"
                      className="text-[18px] leading-[1.5] whitespace-pre-wrap wrap-anywhere"
                    >
                      {current.text}
                    </Text>
                    {(current.due || current.tags.length > 0 || current.url) && (
                      <HStack gap={1.5} vAlign="center" wrap="wrap">
                        {current.due && (
                          <HStack
                            gap={1}
                            vAlign="center"
                            className="rounded-full bg-accent-muted px-2 py-0.5 text-accent"
                          >
                            <Icon icon={CalendarDays} size="xsm" color="inherit" />
                            <Text type="supporting" size="xsm" color="inherit" weight="medium">
                              {dueLabel(current.due, now)}
                            </Text>
                          </HStack>
                        )}
                        {current.tags.map((tag) => (
                          <Text
                            key={tag}
                            type="supporting"
                            size="xsm"
                            className="rounded-full bg-overlay-hover px-2 py-0.5"
                          >
                            #{tag}
                          </Text>
                        ))}
                        {current.url && (
                          <Link href={current.url} isExternalLink size="sm" maxLines={1}>
                            {linkHost(current.url)}
                          </Link>
                        )}
                      </HStack>
                    )}
                  </VStack>
                </Card>
                <VStack gap={2}>
                  <Text
                    type="supporting"
                    size="xsm"
                    weight="medium"
                    className="tracking-[0.1em] uppercase"
                  >
                    File into
                  </Text>
                  <HStack gap={2} wrap="wrap">
                    {lists.map((list, listIndex) => (
                      <Button
                        key={list.id}
                        size="sm"
                        variant="secondary"
                        label={list.label}
                        icon={<ListDot color={list.color} />}
                        onClick={() => actions.file(current, list.id)}
                      >
                        {list.label}
                        {listIndex < 9 && (
                          <Text
                            type="supporting"
                            size="xsm"
                            color="inherit"
                            hasTabularNumbers
                            className="ml-1.5 opacity-60"
                          >
                            {listIndex + 1}
                          </Text>
                        )}
                      </Button>
                    ))}
                  </HStack>
                </VStack>
                <Divider />
                <HStack hAlign="between" gap={1}>
                  <Button
                    variant="ghost"
                    size="sm"
                    label="Remove"
                    icon={<Icon icon={Trash2} size="sm" color="inherit" />}
                    onClick={() => actions.remove(current)}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    label="Skip"
                    endContent={<Icon icon={ChevronRight} size="sm" color="inherit" />}
                    onClick={() => setIndex((value) => value + 1)}
                  />
                </HStack>
              </VStack>
            ) : (
              <VStack gap={4} hAlign="center" padding={5}>
                <Icon icon={Asterisk} size="lg" color="inherit" className="text-accent" />
                <Button variant="primary" label="Back to my space" onClick={close} />
              </VStack>
            )}
          </LayoutContent>
        }
      />
    </Dialog>
  );
}
