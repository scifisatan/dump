import * as Haptics from 'expo-haptics';
import { useLayoutEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import type { ScreenProps } from '../App';
import { failed } from '../DumpRow';
import { useSession, useSnapshot } from '../notebook';
import { radius, surfaceShadow, useColors } from '../theme';
import { Button, Icon, icons, ListDot, Mark } from '../ui';
import { dueLabel, linkHost, notebook } from '../../../src/core/views';

export function SortInbox({ navigation }: ScreenProps<'SortInbox'>) {
  const { client } = useSession();
  const book = notebook(useSnapshot());
  const colors = useColors();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [skipped, setSkipped] = useState(0);
  const queue = book.unfiled;
  const position = queue.length > 0 ? skipped % queue.length : 0;
  const current = queue.length > 0 ? queue[position] : undefined;
  const now = Date.now();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => <Button title="Done" onPress={() => navigation.goBack()} />,
    });
  }, [navigation]);

  const act = (work: () => void) => {
    try {
      work();
      void Haptics.selectionAsync();
    } catch (error) {
      failed(error);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.foreground }]}>
            A little sorting session.
          </Text>
          {queue.length > 0 ? (
            <View style={[styles.counter, { backgroundColor: colors.soft }]}>
              <Text style={[styles.counterText, { color: colors.tint }]}>
                {position + 1} / {queue.length}
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          {queue.length === 0
            ? 'Every thought has a home. A little lighter.'
            : `${queue.length} ${queue.length === 1 ? 'thought' : 'thoughts'} to give a home. There’s no hurry.`}
        </Text>
      </View>

      {current ? (
        <>
          <View
            style={[
              styles.card,
              surfaceShadow(scheme),
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text selectable style={[styles.text, { color: colors.foreground }]}>
              {current.text}
            </Text>
            {current.due || current.tags.length > 0 || current.url ? (
              <View style={styles.meta}>
                {current.due ? (
                  <View style={[styles.metaChip, { backgroundColor: colors.soft }]}>
                    <Icon name={icons.calendar} size={11} color={colors.tint} />
                    <Text style={[styles.metaText, { color: colors.tint, fontWeight: '600' }]}>
                      {dueLabel(current.due, now)}
                    </Text>
                  </View>
                ) : null}
                {current.tags.map((tag) => (
                  <View key={tag} style={[styles.metaChip, { backgroundColor: colors.fill }]}>
                    <Text style={[styles.metaText, { color: colors.muted }]}>#{tag}</Text>
                  </View>
                ))}
                {current.url ? (
                  <View style={[styles.metaChip, { backgroundColor: colors.fill }]}>
                    <Text style={[styles.metaText, { color: colors.tint }]} numberOfLines={1}>
                      {linkHost(current.url)}
                    </Text>
                    <Icon name={icons.link} size={10} color={colors.tint} />
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>

          <View style={styles.destGroup}>
            <Text style={[styles.destHeading, { color: colors.muted }]}>File into</Text>
            <View style={styles.lists}>
              {book.lists.map((list) => (
                <Pressable
                  key={list.id}
                  onPress={() => act(() => client.file(current.id, list.id))}
                  accessibilityRole="button"
                  accessibilityLabel={`File in ${list.label}`}
                  android_ripple={{ color: colors.fill }}
                  style={({ pressed }) => [
                    styles.list,
                    {
                      backgroundColor: pressed ? colors.soft : colors.card,
                      borderColor: pressed ? colors.borderStrong : colors.border,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  <View style={[styles.dotRing, { backgroundColor: `${list.color}22` }]}>
                    <ListDot color={list.color} size={9} />
                  </View>
                  <Text style={[styles.listLabel, { color: colors.foreground }]} numberOfLines={1}>
                    {list.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={[styles.actions, { borderTopColor: colors.border }]}>
            <Button
              title="Remove"
              kind="destructive"
              onPress={() => act(() => client.remove(current.id))}
            />
            <Button
              title="Skip for now"
              kind="secondary"
              onPress={() => setSkipped((count) => count + 1)}
              style={styles.skipButton}
            />
          </View>
        </>
      ) : (
        <View
          style={[
            styles.doneCard,
            surfaceShadow(scheme),
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Mark size={44} />
          <Text style={[styles.doneTitle, { color: colors.foreground }]}>Inbox clear.</Text>
          <Text style={[styles.doneBody, { color: colors.muted }]}>
            Everything is filed where it belongs.
          </Text>
          <Button
            title="Back to My Notebook"
            kind="prominent"
            onPress={() => navigation.goBack()}
            style={styles.doneButton}
          />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 22 },
  header: { gap: 6 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: { flex: 1, fontSize: 24, fontWeight: '700', letterSpacing: -0.5 },
  counter: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  counterText: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  subtitle: { fontSize: 15, lineHeight: 21 },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 20,
    borderCurve: 'continuous',
    padding: 20,
    gap: 14,
  },
  text: { fontSize: 20, lineHeight: 28, letterSpacing: -0.2 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    maxWidth: 220,
  },
  metaText: { fontSize: 12.5 },
  destGroup: { gap: 10 },
  destHeading: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginLeft: 4,
  },
  lists: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  list: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.control,
    borderCurve: 'continuous',
    paddingHorizontal: 13,
    paddingVertical: 13,
    minHeight: 50,
    minWidth: '45%',
    flexGrow: 1,
    overflow: 'hidden',
  },
  dotRing: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listLabel: { fontSize: 15.5, fontWeight: '600', flexShrink: 1 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  skipButton: { minHeight: 42, paddingVertical: 10, paddingHorizontal: 16 },
  doneCard: {
    alignItems: 'center',
    gap: 12,
    padding: 28,
    borderRadius: 20,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 8,
  },
  doneTitle: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3, marginTop: 4 },
  doneBody: { fontSize: 15, textAlign: 'center', marginBottom: 8 },
  doneButton: { width: '100%' },
});
