import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { dumpsIn, needsAttention, notebook } from '../../../src/core/views';
import { prefixFor } from '../../../src/shared/schema';
import type { ScreenProps } from '../App';
import { Composer, KeyboardSpace } from '../Composer';
import { DumpRow, failed, type GroupPosition } from '../DumpRow';
import { useSession, useSnapshot } from '../notebook';
import { radius, surfaceShadow, useColors } from '../theme';
import {
  BrandWordmark,
  EmptyState,
  headerItems,
  Icon,
  icons,
  syncLabel,
  type HeaderItem,
} from '../ui';
import { homeRows, placeTitle, rows, type Row } from '../views';

function groupPosition(data: Row[], index: number): GroupPosition {
  // Inverted FlatList draws index + 1 visually above index, and index - 1 visually below.
  const above = data[index + 1]?.type === 'dump';
  const below = data[index - 1]?.type === 'dump';
  if (!above && !below) return 'single';
  if (!above) return 'first';
  if (!below) return 'last';
  return 'middle';
}

export function NotebookScreen({ navigation, route }: ScreenProps<'Notebook'>) {
  const { place, reveal } = route.params;
  const { client } = useSession();
  const snapshot = useSnapshot();
  const colors = useColors();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const book = notebook(snapshot);
  const list = place.kind === 'list' ? book.list(place.id) : undefined;
  const gone = snapshot.ready && place.kind === 'list' && !list;
  const home = place.kind === 'home';
  const now = Date.now();
  const data = home ? homeRows(book, now) : rows(dumpsIn(place, book), now);
  const sortable = home ? book.unfiled.length : 0;
  const done = book.done.length;
  const sync = snapshot.sync;
  const storageError = snapshot.storageError;
  const listRef = useRef<FlatList<Row>>(null);
  const [highlight, setHighlight] = useState(reveal);

  useEffect(() => {
    if (gone) navigation.popToTop();
  }, [gone, navigation]);

  useEffect(() => {
    if (!highlight) return;
    const timer = setTimeout(() => setHighlight(undefined), 1600);
    return () => clearTimeout(timer);
  }, [highlight]);

  const title = placeTitle(place, book);
  useLayoutEffect(() => {
    const items: HeaderItem[] = [];
    if (sortable > 0)
      items.push({
        kind: 'button',
        label: 'Sort Inbox',
        icon: icons.sort,
        count: sortable,
        onPress: () => navigation.navigate('SortInbox'),
      });
    if (place.kind === 'list')
      items.push({
        kind: 'menu',
        label: 'List',
        icon: icons.more,
        items: [
          { id: 'edit', title: 'Edit List…', icon: icons.edit },
          { id: 'delete', title: 'Delete List…', icon: icons.remove, destructive: true },
        ],
        onSelect: (id) =>
          id === 'edit'
            ? navigation.navigate('ListEditor', { id: place.id })
            : confirmDeleteList(title, () => client.deleteList(place.id)),
      });
    if (place.kind === 'done' && done > 0)
      items.push({
        kind: 'button',
        label: 'Clear Done',
        icon: icons.remove,
        onPress: () =>
          Alert.alert(
            done === 1 ? 'Clear 1 done dump?' : `Clear ${done} done dumps?`,
            'They’re removed from every device. This can’t be undone.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Clear Done',
                style: 'destructive',
                onPress: () => {
                  try {
                    client.clearDone();
                  } catch (error) {
                    failed(error);
                  }
                },
              },
            ],
          ),
      });
    const alert = needsAttention({ sync, storageError });
    items.push(
      {
        kind: 'button',
        label: 'Search',
        icon: icons.search,
        onPress: () => navigation.navigate('Search'),
      },
      {
        kind: 'button',
        label: alert ? `Settings: ${storageError ?? syncLabel(sync)}` : 'Settings',
        icon: icons.settings,
        alert,
        onPress: () => navigation.navigate('Settings'),
      },
    );
    navigation.setOptions({
      title: home ? '' : title,
      headerLeft: home ? () => <BrandWordmark size={26} /> : undefined,
      ...headerItems(items, colors),
    });
  }, [navigation, title, home, sortable, done, sync, storageError, place, client, colors]);

  const revealIndex = reveal ? data.findIndex((row) => row.key === reveal) : -1;
  const todayIndex = home ? data.findIndex((row) => row.type === 'today') : -1;
  const [anchor] = useState(
    revealIndex >= 0
      ? { index: revealIndex, viewPosition: 0.5 }
      : todayIndex >= 0
        ? { index: todayIndex, viewPosition: 1 }
        : null,
  );
  const anchored = useRef(false);
  const settle = () => {
    if (!anchor || anchored.current) return;
    anchored.current = true;
    listRef.current?.scrollToIndex({ ...anchor, animated: false });
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {!snapshot.ready ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.tint} />
          <Text style={[styles.loadingText, { color: colors.muted }]}>Opening your notebook…</Text>
        </View>
      ) : place.kind !== 'home' && data.length === 0 ? (
        <Empty place={place.kind} prefix={list ? prefixFor(list) : null} accent={list?.color} />
      ) : (
        <FlatList
          ref={listRef}
          inverted
          data={data}
          keyExtractor={(row) => row.key}
          // Render down to the anchor row, so it can be measured and scrolled to.
          initialNumToRender={Math.max(10, (anchor?.index ?? 0) + 2)}
          onContentSizeChange={() => requestAnimationFrame(settle)}
          renderItem={({ item, index }) =>
            item.type === 'day' ? (
              <View style={styles.dayRow}>
                {item.overdue ? (
                  <View style={[styles.overdueDot, { backgroundColor: colors.destructive }]} />
                ) : null}
                <Text
                  style={[styles.day, { color: item.overdue ? colors.destructive : colors.muted }]}
                >
                  {item.label}
                </Text>
              </View>
            ) : item.type === 'today' ? (
              <View
                style={[
                  styles.today,
                  index < data.length - 1 && {
                    borderTopColor: colors.border,
                    borderTopWidth: StyleSheet.hairlineWidth,
                    marginTop: 22,
                    paddingTop: 20,
                  },
                ]}
              >
                <Text style={[styles.todayTitle, { color: colors.foreground }]}>Today</Text>
                <Text style={[styles.todaySummary, { color: colors.muted }]}>{item.summary}</Text>
              </View>
            ) : item.type === 'quiet' ? (
              <View
                style={[
                  styles.quiet,
                  surfaceShadow(scheme),
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <View style={[styles.quietWell, { backgroundColor: colors.soft }]}>
                  <Icon name={icons.sun} size={20} color={colors.tint} />
                </View>
                <Text style={[styles.quietTitle, { color: colors.foreground }]}>A clear day.</Text>
                <Text style={[styles.quietMessage, { color: colors.muted }]}>
                  Nothing due today. Give a dump a day and it waits here.
                </Text>
              </View>
            ) : item.type === 'done' ? (
              <Pressable
                onPress={() => navigation.push('Notebook', { place: { kind: 'done' } })}
                accessibilityRole="link"
                hitSlop={8}
                style={({ pressed }) => [
                  styles.doneLink,
                  {
                    backgroundColor: colors.fill,
                    borderColor: colors.border,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <Icon name={icons.done} size={14} color={colors.tint} />
                <Text style={[styles.doneText, { color: colors.foreground }]}>
                  {item.count} done
                </Text>
                <Icon name={icons.chevron} size={11} color={colors.muted} />
              </Pressable>
            ) : (
              <DumpRow
                dump={item.dump}
                book={book}
                showList={place.kind !== 'list'}
                highlighted={item.key === highlight}
                position={groupPosition(data, index)}
              />
            )
          }
          onScrollToIndexFailed={({ index, averageItemLength }) => {
            listRef.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
            setTimeout(
              () =>
                listRef.current?.scrollToIndex({
                  index,
                  viewPosition: anchor?.viewPosition ?? 0.5,
                  animated: false,
                }),
              50,
            );
          }}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          contentInsetAdjustmentBehavior="never"
          contentContainerStyle={styles.content}
        />
      )}
      {place.kind === 'done' ? (
        <KeyboardSpace />
      ) : (
        <>
          <Composer
            book={book}
            list={place.kind === 'list' ? place.id : null}
            ready={snapshot.ready}
          />
          <KeyboardSpace />
        </>
      )}
    </View>
  );
}

export function confirmDeleteList(label: string, remove: () => void) {
  Alert.alert(
    `Delete “${label}”?`,
    'Its dumps go back to the inbox to be sorted again. This can’t be undone.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete List',
        style: 'destructive',
        onPress: () => {
          try {
            remove();
          } catch (error) {
            failed(error);
          }
        },
      },
    ],
  );
}

function Empty({
  place,
  prefix,
  accent,
}: {
  place: 'list' | 'done';
  prefix: string | null;
  accent?: string;
}) {
  if (place === 'done')
    return (
      <EmptyState
        icon={icons.done}
        title="Small wins will live here."
        message="Check off a thought when you’re finished with it."
      />
    );
  return (
    <EmptyState
      icon={icons.move}
      accent={accent}
      title="Room for something good."
      message={`Dump something here, or type ${prefix ?? '!list'} anywhere.`}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 15 },
  content: { paddingTop: 12, paddingBottom: 16 },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 7,
  },
  overdueDot: { width: 6, height: 6, borderRadius: 3 },
  day: {
    fontSize: 11.5,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  today: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 4,
    gap: 3,
  },
  todayTitle: { fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  todaySummary: { fontSize: 14.5, lineHeight: 20 },
  quiet: {
    marginHorizontal: 14,
    marginTop: 14,
    paddingVertical: 26,
    paddingHorizontal: 22,
    borderRadius: radius.card,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    gap: 8,
  },
  quietWell: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  quietTitle: { fontSize: 17, fontWeight: '700', letterSpacing: -0.2 },
  quietMessage: { fontSize: 14.5, lineHeight: 20.5, textAlign: 'center', maxWidth: 260 },
  doneLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    marginVertical: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  doneText: { fontSize: 13.5, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
