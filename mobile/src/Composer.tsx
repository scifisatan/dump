import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, useColorScheme } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dueLabel, type Notebook } from '../../src/core/views';
import { parseDue } from '../../src/shared/due';
import { listPrefix } from '../../src/shared/schema';
import { useSession } from './notebook';
import { radius, surfaceShadow, useColors } from './theme';
import { Icon, icons, ListDot } from './ui';

export function Composer({
  book,
  list,
  ready,
}: {
  book: Notebook;
  list: string | null;
  ready: boolean;
}) {
  const { client } = useSession();
  const colors = useColors();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  const latest = useRef('');
  const type = (text: string) => {
    latest.current = text;
    setDraft(text);
  };
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  const [skipped, setSkipped] = useState<string | null>(null);
  const prefix = listPrefix(draft, book.lists);
  const target = prefix ? book.list(prefix.list) : undefined;
  const read = parseDue(draft, Date.now());
  const due = read === skipped ? null : read;
  const blank = draft.trim().length === 0;

  // iOS applies a pending autocorrection as the tap on the button ends, and that change reaches JS
  // just after the press. The button saves a frame later, so the dump gets the corrected word and
  // the day it names, and the composer clears after the correction instead of being refilled by it.
  const save = () => {
    const text = latest.current;
    if (text.trim().length === 0 || !ready) return;
    const day = parseDue(text, Date.now());
    try {
      const dump = client.capture(text, list, day === skipped ? null : day);
      type('');
      setSkipped(null);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setNote(
        list !== null && dump.list !== list
          ? { text: `Saved to ${book.listLabel(dump.list)}` }
          : null,
      );
    } catch (error) {
      setNote({ text: error instanceof Error ? error.message : String(error), error: true });
    }
  };

  return (
    <View style={[styles.bar, { backgroundColor: colors.background }]}>
      {note ? (
        <View style={styles.tray}>
          <View
            style={[
              styles.chip,
              { backgroundColor: note.error ? colors.destructiveSoft : colors.soft },
            ]}
          >
            {note.error ? null : <Icon name={icons.checked} size={13} color={colors.tint} />}
            <Text
              style={[styles.chipText, { color: note.error ? colors.destructive : colors.tint }]}
            >
              {note.text}
            </Text>
          </View>
        </View>
      ) : target || due ? (
        <View style={styles.tray}>
          {target ? (
            <View style={[styles.chip, { backgroundColor: colors.fill }]}>
              <ListDot color={target.color} size={7} />
              <Text style={[styles.chipText, { color: colors.foreground }]}>{target.label}</Text>
            </View>
          ) : null}
          {due ? (
            <View style={[styles.chip, { backgroundColor: colors.soft }]}>
              <Icon name={icons.calendar} size={12} color={colors.tint} />
              <Text
                style={[styles.chipText, styles.chipStrong, { color: colors.tint }]}
                accessibilityLabel={`Due ${dueLabel(due, Date.now())}`}
              >
                {dueLabel(due, Date.now())}
              </Text>
              <Pressable
                onPress={() => setSkipped(due)}
                accessibilityRole="button"
                accessibilityLabel="Save without a date"
                hitSlop={10}
                style={styles.skip}
              >
                <Icon name={icons.close} size={11} color={colors.tint} />
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : null}
      <View
        style={[
          styles.field,
          surfaceShadow(scheme),
          {
            backgroundColor: colors.elevated,
            borderColor: focused ? colors.borderStrong : colors.border,
          },
        ]}
      >
        <View style={styles.lead}>
          <Icon
            name={icons.asterisk}
            size={15}
            color={focused || !blank ? colors.tint : colors.faint}
          />
        </View>
        <TextInput
          value={draft}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChangeText={(text) => {
            type(text);
            if (text) setNote(null);
          }}
          placeholder="What’s on your mind?"
          placeholderTextColor={colors.faint}
          multiline
          editable={ready}
          accessibilityLabel="New dump"
          style={[styles.input, { color: colors.foreground }]}
        />
        <Pressable
          onPress={() => requestAnimationFrame(save)}
          disabled={blank || !ready}
          accessibilityRole="button"
          accessibilityLabel="Save"
          hitSlop={8}
          style={({ pressed }) => [
            styles.send,
            {
              backgroundColor: blank ? colors.fill : colors.lime,
              transform: [{ scale: pressed && !blank ? 0.92 : 1 }],
            },
          ]}
        >
          <Icon name={icons.send} size={17} color={blank ? colors.faint : colors.onLime} />
        </Pressable>
      </View>
    </View>
  );
}

export function KeyboardSpace() {
  const { bottom } = useSafeAreaInsets();
  const { height } = useReanimatedKeyboardAnimation();
  const style = useAnimatedStyle(() => ({ height: Math.max(-height.value, bottom) }));
  return <Animated.View style={style} />;
}

const styles = StyleSheet.create({
  bar: {
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 10,
    gap: 8,
  },
  tray: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  chipText: { fontSize: 13 },
  chipStrong: { fontWeight: '600' },
  skip: { marginLeft: 2 },
  field: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderWidth: 1,
    borderRadius: 24,
    borderCurve: 'continuous',
    paddingLeft: 13,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 8,
  },
  lead: {
    height: 34,
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontSize: 16.5,
    lineHeight: 22,
    maxHeight: 140,
    paddingTop: 6,
    paddingBottom: 6,
    textAlignVertical: 'top',
  },
  send: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
