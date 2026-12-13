import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { notebook } from '../../../src/core/views';
import { LIST_COLORS, paletteFor } from '../../../src/shared/schema';
import type { ScreenProps } from '../App';
import { useSession, useSnapshot } from '../notebook';
import { radius, useColors } from '../theme';
import { Button, Icon, icons, ListDot } from '../ui';
import { confirmDeleteList } from './Notebook';

export function ListEditor({ navigation, route }: ScreenProps<'ListEditor'>) {
  const { client } = useSession();
  const book = notebook(useSnapshot());
  const colors = useColors();
  const existing = route.params.id ? book.list(route.params.id) : undefined;
  const [label, setLabel] = useState(existing?.label ?? '');
  const [color, setColor] = useState(existing?.color.toLowerCase() ?? LIST_COLORS[0]);
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = label.trim();
  const palette = paletteFor(color);

  const save = () => {
    if (!name) return;
    try {
      const list = client.saveList(name, color, existing?.id);
      void Haptics.selectionAsync();
      navigation.goBack();
      if (!existing) navigation.push('Notebook', { place: { kind: 'list', id: list.id } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  };

  return (
    <View style={styles.sheet}>
      <View style={styles.heading}>
        <Text style={[styles.title, { color: colors.foreground }]}>
          {existing ? 'Make it yours.' : 'A home for something.'}
        </Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>
          {existing
            ? 'Update your list’s name and color.'
            : 'Start with a name. You can change it whenever you like.'}
        </Text>
      </View>

      <View
        style={[styles.preview, { backgroundColor: colors.background, borderColor: colors.border }]}
      >
        <ListDot color={color} size={10} />
        <Text
          style={[styles.previewText, { color: name ? colors.foreground : colors.faint }]}
          numberOfLines={1}
        >
          {name || 'Untitled list'}
        </Text>
      </View>

      <TextInput
        value={label}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChangeText={(text) => {
          setLabel(text);
          setError(null);
        }}
        maxLength={40}
        autoFocus={!existing}
        placeholder="Books, weekend plans, someday…"
        placeholderTextColor={colors.faint}
        returnKeyType="done"
        onSubmitEditing={save}
        accessibilityLabel="List name"
        style={[
          styles.input,
          {
            color: colors.foreground,
            backgroundColor: colors.background,
            borderColor: focused ? colors.borderStrong : colors.border,
          },
        ]}
      />
      <View style={styles.palette} accessibilityRole="radiogroup" accessibilityLabel="Color">
        {palette.map((value) => {
          const selected = color === value;
          return (
            <Pressable
              key={value}
              onPress={() => {
                setColor(value);
                void Haptics.selectionAsync();
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={`Color ${value}`}
              hitSlop={4}
              style={({ pressed }) => [
                styles.swatchRing,
                {
                  borderColor: selected ? colors.foreground : 'transparent',
                  transform: [{ scale: pressed ? 0.92 : 1 }],
                },
              ]}
            >
              <View style={[styles.swatch, { backgroundColor: value }]}>
                {selected ? <Icon name={icons.check} size={14} color="#ffffff" /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text> : null}
      <Button
        title={existing ? 'Save Changes' : 'Create List'}
        kind="prominent"
        onPress={save}
        disabled={!name}
      />
      <View style={styles.footer}>
        {existing ? (
          <Button
            title="Delete List…"
            kind="destructive"
            onPress={() =>
              confirmDeleteList(existing.label, () => {
                client.deleteList(existing.id);
                navigation.goBack();
              })
            }
          />
        ) : (
          <View />
        )}
        <Button title="Cancel" onPress={() => navigation.goBack()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { padding: 24, paddingTop: 28, gap: 16 },
  heading: { gap: 4 },
  title: { fontSize: 23, fontWeight: '700', letterSpacing: -0.4 },
  subtitle: { fontSize: 14.5, lineHeight: 20 },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  previewText: { fontSize: 14.5, fontWeight: '600', maxWidth: 220 },
  input: {
    fontSize: 16.5,
    borderWidth: 1,
    borderRadius: radius.control,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatchRing: { padding: 3, borderRadius: 20, borderWidth: 2 },
  swatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: { fontSize: 14 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
