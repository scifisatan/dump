import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { SearchBarCommands } from 'react-native-screens';
import type { ScreenProps } from '../App';
import { DumpRow, type GroupPosition } from '../DumpRow';
import { useSession, useSnapshot } from '../notebook';
import { radius, useColors } from '../theme';
import { EmptyState, Icon, icons, ListDot, Row, Section } from '../ui';
import { Menu } from '../menu';
import { dumpsIn, notebook, search, type Place } from '../../../src/core/views';
import { confirmDeleteList } from './Notebook';

function resultPosition(length: number, index: number): GroupPosition {
  if (length <= 1) return 'single';
  if (index === 0) return 'first';
  if (index === length - 1) return 'last';
  return 'middle';
}

export function Search({ navigation }: ScreenProps<'Search'>) {
  const { client } = useSession();
  const snapshot = useSnapshot();
  const colors = useColors();
  const book = notebook(snapshot);
  const [query, setQuery] = useState('');
  const bar = useRef<SearchBarCommands>(null);
  const results = search(query, book);
  const searching = query.trim().length > 0;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerSearchBarOptions: {
        ref: bar,
        placeholder: 'Search thoughts, links, #tags…',
        hideWhenScrolling: false,
        autoFocus: true,
        onChangeText: (event) => setQuery(event.nativeEvent.text),
        onCancelButtonPress: () => setQuery(''),
        textColor: colors.foreground,
        tintColor: colors.tint,
      },
    });
  }, [navigation, colors]);

  // The search bar takes focus once the screen has slid in (autoFocus covers only Android).
  useEffect(() => {
    const timer = setTimeout(() => bar.current?.focus(), 350);
    return () => clearTimeout(timer);
  }, []);

  const show = (place: Place, reveal?: string) => navigation.replace('Notebook', { place, reveal });

  if (searching)
    return (
      <FlatList
        data={results}
        keyExtractor={(dump) => dump.id}
        ListHeaderComponent={
          results.length > 0 ? (
            <Text style={[styles.resultCount, { color: colors.muted }]}>
              {results.length === 1 ? '1 match' : `${results.length} matches`}
            </Text>
          ) : null
        }
        renderItem={({ item, index }) => (
          <DumpRow
            dump={item}
            book={book}
            showList
            position={resultPosition(results.length, index)}
            reveal={(place) => show(place, item.id)}
          />
        )}
        contentContainerStyle={styles.results}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.noResults}>
            <EmptyState
              icon={icons.search}
              title={`No matches for “${query.trim()}”`}
              message="Try a shorter word, a tag, or a link domain."
            />
          </View>
        }
      />
    );

  const count = (value: number) =>
    value > 0 ? (
      <View style={[styles.countBadge, { backgroundColor: colors.fill }]}>
        <Text style={[styles.count, { color: colors.muted }]}>{value}</Text>
      </View>
    ) : null;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Section title="Lists">
        {book.lists.map((list) => (
          <Menu
            key={list.id}
            longPress
            actions={[
              { id: 'edit', title: 'Edit List…', icon: icons.edit },
              { id: 'delete', title: 'Delete List…', icon: icons.remove, destructive: true },
            ]}
            onSelect={(id) =>
              id === 'edit'
                ? navigation.navigate('ListEditor', { id: list.id })
                : confirmDeleteList(list.label, () => client.deleteList(list.id))
            }
          >
            <Row onPress={() => show({ kind: 'list', id: list.id })}>
              <View style={[styles.iconWell, { backgroundColor: `${list.color}22` }]}>
                <ListDot color={list.color} size={10} />
              </View>
              <Text style={[styles.label, { color: colors.foreground }]}>{list.label}</Text>
              {count(dumpsIn({ kind: 'list', id: list.id }, book).length)}
              <Icon name={icons.chevron} size={13} color={colors.faint} />
            </Row>
          </Menu>
        ))}
        <Row
          onPress={() => navigation.navigate('ListEditor', {})}
          last
          accessibilityLabel="New List"
        >
          <View style={[styles.iconWell, { backgroundColor: colors.soft }]}>
            <Icon name={icons.add} size={16} color={colors.tint} />
          </View>
          <Text style={[styles.label, styles.accentLabel, { color: colors.tint }]}>New List</Text>
        </Row>
      </Section>
      <Section title="Archive">
        <Row onPress={() => show({ kind: 'done' })} last>
          <View style={[styles.iconWell, { backgroundColor: colors.fill }]}>
            <Icon name={icons.done} size={17} color={colors.tint} />
          </View>
          <Text style={[styles.label, { color: colors.foreground }]}>Done</Text>
          {count(book.done.length)}
          <Icon name={icons.chevron} size={13} color={colors.faint} />
        </Row>
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 44 },
  results: { paddingBottom: 32 },
  resultCount: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 8,
  },
  iconWell: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { flex: 1, fontSize: 16.5, fontWeight: '500' },
  accentLabel: { fontWeight: '600' },
  countBadge: {
    minWidth: 26,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  count: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  noResults: { paddingTop: 72 },
});
