import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { dueLabel, notebook } from '../../../src/core/views';
import { dayChoices, parseDue } from '../../../src/shared/due';
import type { ScreenProps } from '../App';
import { failed } from '../DumpRow';
import { useSession, useSnapshot } from '../notebook';
import { radius, useColors } from '../theme';
import { Button, Icon, icons } from '../ui';

export function PickDay({ navigation, route }: ScreenProps<'PickDay'>) {
  const { client } = useSession();
  const book = notebook(useSnapshot());
  const colors = useColors();
  const dump = book.dumps.find((item) => item.id === route.params.id);
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const now = Date.now();
  const typed = text.trim() ? parseDue(text, now) : null;
  const { today, tomorrow } = dayChoices(now);
  const tomorrowWeekday = new Date(now + 86_400_000).toLocaleDateString(undefined, {
    weekday: 'short',
  });
  const todayWeekday = new Date(now).toLocaleDateString(undefined, { weekday: 'short' });

  const set = (due: string | null) => {
    try {
      client.setDue(route.params.id, due);
      void Haptics.selectionAsync();
      navigation.goBack();
    } catch (error) {
      failed(error);
    }
  };

  return (
    <View style={styles.sheet}>
      <View style={styles.heading}>
        <Text style={[styles.title, { color: colors.foreground }]}>Pick a day.</Text>
        {dump ? (
          <Text style={[styles.subtitle, { color: colors.muted }]} numberOfLines={2}>
            {dump.due ? `${dueLabel(dump.due, now)} · ` : ''}
            {dump.text}
          </Text>
        ) : null}
      </View>

      <View style={styles.quick}>
        {[
          { label: 'Today', sub: todayWeekday, value: today, icon: icons.sun },
          { label: 'Tomorrow', sub: tomorrowWeekday, value: tomorrow, icon: icons.calendar },
        ].map((option) => {
          const active = dump?.due === option.value;
          return (
            <Pressable
              key={option.label}
              onPress={() => set(option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              android_ripple={{ color: colors.fill }}
              style={({ pressed }) => [
                styles.quickCard,
                {
                  backgroundColor: active ? colors.soft : colors.background,
                  borderColor: active ? colors.tint : colors.border,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <Icon name={option.icon} size={18} color={active ? colors.tint : colors.muted} />
              <View>
                <Text
                  style={[styles.quickLabel, { color: active ? colors.tint : colors.foreground }]}
                >
                  {option.label}
                </Text>
                <Text style={[styles.quickSub, { color: colors.muted }]}>{option.sub}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <TextInput
        value={text}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChangeText={setText}
        autoFocus
        placeholder="friday, oct 24, in 3 days…"
        placeholderTextColor={colors.faint}
        returnKeyType="done"
        onSubmitEditing={() => typed && set(typed)}
        accessibilityLabel="Day"
        style={[
          styles.input,
          {
            color: colors.foreground,
            backgroundColor: colors.background,
            borderColor: focused ? colors.borderStrong : colors.border,
          },
        ]}
      />
      <Text
        style={[styles.hint, { color: text.trim() && !typed ? colors.destructive : colors.muted }]}
      >
        {!text.trim()
          ? 'Type a day the way you would in a dump.'
          : typed
            ? `Scheduled for ${dueLabel(typed, now)}`
            : 'That isn’t a day Dump knows. Try “friday” or “oct 24”.'}
      </Text>
      <Button
        title={typed ? `Move to ${dueLabel(typed, now)}` : 'Move'}
        kind="prominent"
        onPress={() => typed && set(typed)}
        disabled={!typed}
      />
      <View style={styles.footer}>
        {dump?.due ? (
          <Button title="Clear Date" kind="destructive" onPress={() => set(null)} />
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
  quick: { flexDirection: 'row', gap: 10 },
  quickCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.control,
    borderCurve: 'continuous',
    borderWidth: 1,
    overflow: 'hidden',
  },
  quickLabel: { fontSize: 15.5, fontWeight: '600' },
  quickSub: { fontSize: 12.5 },
  input: {
    fontSize: 16.5,
    borderWidth: 1,
    borderRadius: radius.control,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  hint: { fontSize: 14, marginTop: -6 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
