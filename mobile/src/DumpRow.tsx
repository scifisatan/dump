import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useRef } from 'react';
import { Alert, Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import ReanimatedSwipeable, {
  SwipeDirection,
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import {
  dueLabel,
  linkHost,
  placeOf,
  timeLabel,
  type Notebook,
  type Place,
} from '../../src/core/views';
import { dayChoices, isOverdue } from '../../src/shared/due';
import type { Dump } from '../../src/shared/schema';
import type { Screens } from './App';
import { useSession } from './notebook';
import { radius, surfaceShadow, useColors } from './theme';
import { Menu, type MenuItem } from './menu';
import { Icon, icons, ListDot, type IconName } from './ui';
import { placeTitle } from './views';

export const failed = (error: unknown) =>
  Alert.alert('That didn’t work', error instanceof Error ? error.message : String(error));

export type GroupPosition = 'single' | 'first' | 'middle' | 'last';

export function DumpRow({
  dump,
  book,
  showList,
  highlighted,
  reveal,
  position = 'single',
}: {
  dump: Dump;
  book: Notebook;
  showList: boolean;
  highlighted?: boolean;
  reveal?: (place: Place) => void;
  position?: GroupPosition;
}) {
  const { client } = useSession();
  const colors = useColors();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const navigation = useNavigation<NativeStackNavigationProp<Screens>>();
  const swipe = useRef<SwipeableMethods>(null);
  const list = showList ? book.list(dump.list) : undefined;
  const sorting = book.sorting.has(dump.id);
  const now = Date.now();
  const late = isOverdue(dump, now);
  const { today, tomorrow } = dayChoices(now);
  const pickDay = () => navigation.navigate('PickDay', { id: dump.id });

  const isTop = position === 'single' || position === 'first';
  const isBottom = position === 'single' || position === 'last';

  const act = (work: () => void) => {
    try {
      work();
    } catch (error) {
      failed(error);
    }
  };
  const toggle = () => {
    void Haptics.selectionAsync();
    act(() => client.setDone(dump.id, !dump.done));
  };
  const openLink = () => {
    if (dump.url) void WebBrowser.openBrowserAsync(dump.url).catch(failed);
  };

  const actions: MenuItem[] = [
    ...(dump.url ? [{ id: 'link', title: 'Open Link', icon: icons.link }] : []),
    ...(reveal ? [{ id: 'reveal', title: `Show in ${placeTitle(placeOf(dump), book)}` }] : []),
    {
      id: 'done',
      title: dump.done ? 'Mark as Not Done' : 'Mark as Done',
      icon: dump.done ? icons.open : icons.checked,
    },
    {
      id: 'date',
      title: dump.due ? 'Change Date' : 'Set a Date',
      icon: icons.calendar,
      items: [
        { id: 'due:today', title: 'Today', checked: dump.due === today },
        { id: 'due:tomorrow', title: 'Tomorrow', checked: dump.due === tomorrow },
        { id: 'due:pick', title: 'Pick a Day…' },
        ...(dump.due ? [{ id: 'due:clear', title: 'Clear Date' }] : []),
      ],
    },
    {
      id: 'move',
      title: 'Move To',
      icon: icons.move,
      items: [
        { id: 'file:', title: 'Inbox', checked: dump.list === null },
        ...book.lists.map((item) => ({
          id: `file:${item.id}`,
          title: item.label,
          checked: dump.list === item.id,
        })),
      ],
    },
    { id: 'copy', title: 'Copy', icon: icons.copy },
    { id: 'remove', title: 'Remove', icon: icons.remove, destructive: true },
  ];
  const select = (id: string) => {
    if (id === 'link') openLink();
    else if (id === 'reveal') reveal?.(placeOf(dump));
    else if (id === 'done') toggle();
    else if (id === 'copy') void Clipboard.setStringAsync(dump.text);
    else if (id === 'remove') act(() => client.remove(dump.id));
    else if (id === 'due:pick') pickDay();
    else if (id.startsWith('due:'))
      act(() =>
        client.setDue(
          dump.id,
          id === 'due:today' ? today : id === 'due:tomorrow' ? tomorrow : null,
        ),
      );
    else if (id.startsWith('file:')) act(() => client.file(dump.id, id.slice(5) || null));
  };

  const cardShape = {
    borderTopLeftRadius: isTop ? radius.card : 0,
    borderTopRightRadius: isTop ? radius.card : 0,
    borderBottomLeftRadius: isBottom ? radius.card : 0,
    borderBottomRightRadius: isBottom ? radius.card : 0,
    borderTopWidth: isTop ? StyleSheet.hairlineWidth : 0,
    borderBottomWidth: isBottom ? StyleSheet.hairlineWidth : 0,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  };

  return (
    <View style={[styles.frame, isBottom && styles.frameBottom, isBottom && surfaceShadow(scheme)]}>
      <View style={[styles.clip, cardShape, { backgroundColor: colors.card }]}>
        <ReanimatedSwipeable
          ref={swipe}
          friction={1.5}
          leftThreshold={64}
          rightThreshold={48}
          overshootLeft={false}
          overshootRight={false}
          renderLeftActions={() => (
            <SwipeAction
              color={colors.lime}
              tint={colors.onLime}
              icon={dump.done ? icons.open : icons.check}
              label={dump.done ? 'Not Done' : 'Done'}
            />
          )}
          renderRightActions={() => (
            <SwipeAction
              color={colors.destructive}
              tint="#ffffff"
              icon={icons.remove}
              label="Remove"
              onPress={() => act(() => client.remove(dump.id))}
            />
          )}
          onSwipeableOpen={(direction) => {
            if (direction !== SwipeDirection.RIGHT) return;
            toggle();
            swipe.current?.close();
          }}
        >
          <Menu actions={actions} onSelect={select} longPress>
            <View
              style={[styles.row, { backgroundColor: highlighted ? colors.soft : colors.card }]}
              accessible
              accessibilityLabel={dump.text}
              accessibilityActions={[
                { name: 'activate', label: dump.done ? 'Mark as not done' : 'Mark as done' },
                { name: 'remove', label: 'Remove' },
              ]}
              onAccessibilityAction={({ nativeEvent }) =>
                nativeEvent.actionName === 'remove' ? act(() => client.remove(dump.id)) : toggle()
              }
            >
              <Pressable
                onPress={toggle}
                hitSlop={11}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: dump.done }}
                accessibilityLabel={dump.done ? 'Mark as not done' : 'Mark as done'}
                style={({ pressed }) => [
                  styles.check,
                  pressed && { transform: [{ scale: 0.88 }], opacity: 0.7 },
                ]}
              >
                <Icon
                  name={dump.done ? icons.checked : icons.open}
                  size={22}
                  color={dump.done ? colors.tint : colors.faint}
                />
              </Pressable>
              <View style={styles.body}>
                <View style={styles.topLine}>
                  <Text
                    style={[
                      styles.text,
                      { color: dump.done ? colors.muted : colors.foreground },
                      dump.done && styles.struck,
                    ]}
                  >
                    {dump.text}
                  </Text>
                  <Text style={[styles.time, { color: colors.faint }]}>
                    {timeLabel(dump.created_at, now)}
                  </Text>
                </View>
                {list || sorting || dump.due || dump.tags.length > 0 || dump.url ? (
                  <View style={styles.meta}>
                    {dump.due ? (
                      <Pressable
                        onPress={pickDay}
                        accessibilityRole="button"
                        accessibilityLabel={`${late ? 'Overdue' : 'Due'} ${dueLabel(dump.due, now)}: change date`}
                        hitSlop={6}
                        style={({ pressed }) => [
                          styles.pill,
                          {
                            backgroundColor: late ? colors.destructiveSoft : colors.soft,
                            opacity: pressed ? 0.75 : 1,
                          },
                        ]}
                      >
                        <Icon
                          name={icons.calendar}
                          size={11}
                          color={late ? colors.destructive : colors.tint}
                        />
                        <Text
                          style={[
                            styles.metaText,
                            styles.metaStrong,
                            { color: late ? colors.destructive : colors.tint },
                          ]}
                        >
                          {dueLabel(dump.due, now)}
                        </Text>
                      </Pressable>
                    ) : null}
                    {list ? (
                      <Pressable
                        onPress={() =>
                          navigation.push('Notebook', { place: { kind: 'list', id: list.id } })
                        }
                        accessibilityRole="link"
                        accessibilityLabel={`Open ${list.label}`}
                        hitSlop={6}
                        style={({ pressed }) => [
                          styles.pill,
                          { backgroundColor: colors.fill, opacity: pressed ? 0.72 : 1 },
                        ]}
                      >
                        <ListDot color={list.color} size={7} />
                        <Text style={[styles.metaText, { color: colors.muted }]}>{list.label}</Text>
                      </Pressable>
                    ) : sorting ? (
                      <View style={[styles.pill, { backgroundColor: colors.soft }]}>
                        <View style={[styles.sortingDot, { backgroundColor: colors.tint }]} />
                        <Text style={[styles.metaText, { color: colors.tint }]}>Sorting…</Text>
                      </View>
                    ) : null}
                    {dump.tags.map((tag) => (
                      <View key={tag} style={[styles.pill, { backgroundColor: colors.fill }]}>
                        <Text style={[styles.metaText, { color: colors.muted }]}>#{tag}</Text>
                      </View>
                    ))}
                    {dump.url ? (
                      <Pressable
                        onPress={openLink}
                        accessibilityRole="link"
                        accessibilityLabel={`Open ${linkHost(dump.url)}`}
                        hitSlop={6}
                        style={({ pressed }) => [
                          styles.pill,
                          styles.linkPill,
                          { backgroundColor: colors.fill, opacity: pressed ? 0.72 : 1 },
                        ]}
                      >
                        <Text style={[styles.metaText, { color: colors.tint }]} numberOfLines={1}>
                          {linkHost(dump.url)}
                        </Text>
                        <Icon name={icons.link} size={10} color={colors.tint} />
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}
              </View>
            </View>
            {!isBottom ? (
              <View style={[styles.dividerWrap, { backgroundColor: colors.card }]}>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
              </View>
            ) : null}
          </Menu>
        </ReanimatedSwipeable>
      </View>
    </View>
  );
}

function SwipeAction({
  color,
  tint,
  icon,
  label,
  onPress,
}: {
  color: string;
  tint: string;
  icon: IconName;
  label: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.action, { backgroundColor: color }]}
    >
      <Icon name={icon} size={19} color={tint} />
      <Text style={[styles.actionLabel, { color: tint }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: { marginHorizontal: 14 },
  frameBottom: { marginBottom: 4 },
  clip: {
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  check: { paddingTop: 1 },
  body: { flex: 1, gap: 7 },
  topLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  text: { flex: 1, fontSize: 16, lineHeight: 22.5, letterSpacing: -0.1 },
  struck: { textDecorationLine: 'line-through' },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  linkPill: { maxWidth: 200 },
  metaText: { fontSize: 12.5, lineHeight: 16 },
  metaStrong: { fontWeight: '600' },
  sortingDot: { width: 6, height: 6, borderRadius: 3 },
  time: { fontSize: 12, paddingTop: 3, fontVariant: ['tabular-nums'] },
  dividerWrap: { paddingLeft: 48 },
  divider: { height: StyleSheet.hairlineWidth },
  action: { width: 88, alignItems: 'center', justifyContent: 'center', gap: 4 },
  actionLabel: { fontSize: 12, fontWeight: '600' },
});
