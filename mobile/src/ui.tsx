import type {
  NativeStackHeaderItemMenuAction,
  NativeStackHeaderItemMenuSubmenu,
  NativeStackNavigationOptions,
} from '@react-navigation/native-stack';
import { SymbolView, type AndroidSymbol, type SFSymbol } from 'expo-symbols';
import type { ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import type { SyncState } from '../../src/core/client';
import { Menu, type MenuItem } from './menu';
import { radius, useColors, type Colors } from './theme';

// One icon for both platforms: an SF Symbol on iOS, a Material Symbol on Android.
export type IconName = { ios: SFSymbol; android: AndroidSymbol };

export const icons = {
  inbox: { ios: 'tray', android: 'inbox' },
  done: { ios: 'checkmark.circle', android: 'task_alt' },
  open: { ios: 'circle', android: 'radio_button_unchecked' },
  checked: { ios: 'checkmark.circle.fill', android: 'check_circle' },
  settings: { ios: 'gearshape', android: 'settings' },
  add: { ios: 'plus', android: 'add' },
  remove: { ios: 'trash', android: 'delete' },
  edit: { ios: 'pencil', android: 'edit' },
  sort: { ios: 'sparkles', android: 'auto_awesome' },
  send: { ios: 'arrow.up', android: 'arrow_upward' },
  link: { ios: 'arrow.up.right', android: 'north_east' },
  more: { ios: 'ellipsis', android: 'more_horiz' },
  chevron: { ios: 'chevron.right', android: 'chevron_right' },
  check: { ios: 'checkmark', android: 'check' },
  move: { ios: 'folder', android: 'drive_file_move' },
  copy: { ios: 'doc.on.doc', android: 'content_copy' },
  search: { ios: 'magnifyingglass', android: 'search' },
  close: { ios: 'xmark', android: 'close' },
  calendar: { ios: 'calendar', android: 'calendar_today' },
  sun: { ios: 'sun.max', android: 'light_mode' },
  asterisk: { ios: 'asterisk', android: 'emergency' },
} satisfies Record<string, IconName>;

export function Icon({
  name,
  size = 20,
  color,
  style,
}: {
  name: IconName;
  size?: number;
  color: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <SymbolView
      name={name}
      size={size}
      tintColor={color}
      style={[{ width: size, height: size }, style]}
    />
  );
}

export function ListDot({ color, size = 8 }: { color?: string; size?: number }) {
  const colors = useColors();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color ?? 'transparent',
        borderWidth: color ? 0 : 1.25,
        borderColor: colors.muted,
      }}
    />
  );
}

// The Dump mark: a tilted lime tile with the six-arm asterisk (public/favicon.svg).
export function Mark({ size = 40 }: { size?: number }) {
  const unit = size / 64;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: 18 * unit,
        borderCurve: 'continuous',
        backgroundColor: '#d8ee79',
        transform: [{ rotate: '-5deg' }],
      }}
    >
      {[90, 30, -30].map((degrees) => (
        <View
          key={degrees}
          style={{
            position: 'absolute',
            left: 32 * unit - 17 * unit,
            top: 32 * unit - 3.5 * unit,
            width: 34 * unit,
            height: 7 * unit,
            borderRadius: 3.5 * unit,
            backgroundColor: '#23271a',
            transform: [{ rotate: `${degrees}deg` }],
          }}
        />
      ))}
    </View>
  );
}

export function BrandWordmark({ size = 28 }: { size?: number }) {
  const colors = useColors();
  return (
    <View style={styles.brand}>
      <Mark size={size} />
      <Text style={[styles.wordmark, { color: colors.foreground }]}>
        dump<Text style={{ color: colors.muted }}>.</Text>
      </Text>
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  message,
  accent,
}: {
  icon: IconName;
  title: string;
  message: string;
  accent?: string;
}) {
  const colors = useColors();
  return (
    <View style={styles.empty}>
      <View
        style={[styles.emptyWell, { backgroundColor: colors.fill, borderColor: colors.border }]}
      >
        <Icon name={icon} size={26} color={accent ?? colors.tint} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{title}</Text>
      <Text style={[styles.emptyMessage, { color: colors.muted }]}>{message}</Text>
    </View>
  );
}

export function syncLabel(sync: SyncState) {
  switch (sync) {
    case 'synced':
      return 'Synced';
    case 'syncing':
    case 'connecting':
      return 'Syncing…';
    case 'offline':
      return 'Offline · saved on this phone';
    case 'error':
      return 'Sync paused · retrying';
    case 'local':
      return 'On this phone only';
    case 'signed-out':
      return 'Signed out · enter the owner key';
  }
}

export function syncTint(sync: SyncState, colors: Colors) {
  switch (sync) {
    case 'synced':
      return colors.synced;
    case 'syncing':
    case 'connecting':
    case 'error':
      return colors.pending;
    case 'offline':
    case 'local':
      return colors.faint;
    case 'signed-out':
      return colors.destructive;
  }
}

export function Section({
  title,
  footer,
  children,
}: {
  title?: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={styles.section}>
      {title ? <Text style={[styles.sectionTitle, { color: colors.muted }]}>{title}</Text> : null}
      <View
        style={[styles.sectionBody, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        {children}
      </View>
      {typeof footer === 'string' ? (
        <Text style={[styles.sectionFooter, { color: colors.muted }]}>{footer}</Text>
      ) : (
        footer
      )}
    </View>
  );
}

export function Row({
  children,
  onPress,
  last,
  style,
  accessibilityLabel,
}: {
  children: ReactNode;
  onPress?: () => void;
  last?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const colors = useColors();
  const border = last
    ? null
    : { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth };
  if (!onPress) return <View style={[styles.row, border, style]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      android_ripple={{ color: colors.fill }}
      style={({ pressed }) => [
        styles.row,
        border,
        pressed && Platform.OS === 'ios' && { backgroundColor: colors.fill },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

export function Button({
  title,
  onPress,
  kind = 'plain',
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  kind?: 'plain' | 'secondary' | 'prominent' | 'destructive';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const text: TextStyle =
    kind === 'prominent'
      ? { color: colors.onLime, fontWeight: '600' }
      : kind === 'secondary'
        ? { color: colors.foreground, fontWeight: '600' }
        : {
            color: kind === 'destructive' ? colors.destructive : colors.tint,
            fontWeight: kind === 'plain' ? '500' : '600',
          };
  const pill = kind === 'prominent' || kind === 'secondary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      hitSlop={8}
      android_ripple={pill ? { color: colors.border } : undefined}
      style={({ pressed }) => [
        pill && [
          styles.pillButton,
          {
            backgroundColor: kind === 'prominent' ? colors.lime : colors.fill,
            borderColor: kind === 'secondary' ? colors.border : 'transparent',
            borderWidth: kind === 'secondary' ? StyleSheet.hairlineWidth : 0,
          },
        ],
        !pill && styles.plainButton,
        {
          opacity: disabled ? 0.38 : pressed ? 0.72 : 1,
          transform: [{ scale: pill && pressed && !disabled ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      <Text style={[styles.buttonText, text]}>{title}</Text>
    </Pressable>
  );
}

// Header buttons and menus: native bar items on iOS, crisp 44pt+ Material icon targets on Android.
export type HeaderItem =
  | {
      kind: 'button';
      label: string;
      icon: IconName;
      onPress: () => void;
      prominent?: boolean;
      alert?: boolean;
      count?: number;
    }
  | {
      kind: 'menu';
      label: string;
      icon: IconName;
      items: MenuItem[];
      onSelect: (id: string) => void;
    };

export function headerItems(items: HeaderItem[], colors: Colors): NativeStackNavigationOptions {
  if (Platform.OS === 'ios')
    return {
      unstable_headerRightItems: () =>
        items.map((item) =>
          item.kind === 'button'
            ? {
                type: 'button',
                label: item.label,
                icon: { type: 'sfSymbol', name: item.icon.ios },
                onPress: item.onPress,
                variant: item.prominent ? 'prominent' : 'plain',
                tintColor: item.prominent ? colors.lime : undefined,
                badge: item.alert
                  ? { value: '!', style: { backgroundColor: colors.destructive, color: '#ffffff' } }
                  : item.count && item.count > 0
                    ? {
                        value: String(item.count),
                        style: { backgroundColor: colors.lime, color: colors.onLime },
                      }
                    : undefined,
              }
            : {
                type: 'menu',
                label: item.label,
                icon: { type: 'sfSymbol', name: item.icon.ios },
                menu: { items: item.items.map((entry) => nativeMenuEntry(entry, item.onSelect)) },
              },
        ),
    };
  return {
    headerRight: () => (
      <View style={styles.headerItems}>
        {items.map((item) =>
          item.kind === 'button' ? (
            <Pressable
              key={item.label}
              onPress={item.onPress}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              hitSlop={4}
              android_ripple={{ color: colors.fill, borderless: !item.count }}
              style={({ pressed }) => [
                item.count
                  ? [
                      styles.headerPill,
                      {
                        backgroundColor: colors.fill,
                        borderColor: colors.border,
                      },
                    ]
                  : styles.headerButton,
                pressed && { opacity: 0.65 },
              ]}
            >
              <Icon
                name={item.icon}
                size={item.count ? 18 : 22}
                color={item.count ? colors.tint : colors.foreground}
              />
              {item.count ? (
                <Text style={[styles.headerCount, { color: colors.foreground }]}>{item.count}</Text>
              ) : null}
              {item.alert ? (
                <View
                  style={[
                    styles.alert,
                    { backgroundColor: colors.destructive, borderColor: colors.background },
                  ]}
                />
              ) : null}
            </Pressable>
          ) : (
            <Menu key={item.label} actions={item.items} onSelect={item.onSelect}>
              <View
                accessibilityRole="button"
                accessibilityLabel={item.label}
                style={styles.headerButton}
              >
                <Icon name={item.icon} size={22} color={colors.foreground} />
              </View>
            </Menu>
          ),
        )}
      </View>
    ),
  };
}

function nativeMenuEntry(
  entry: MenuItem,
  onSelect: (id: string) => void,
): NativeStackHeaderItemMenuAction | NativeStackHeaderItemMenuSubmenu {
  const icon = entry.icon && { type: 'sfSymbol' as const, name: entry.icon.ios };
  if (entry.items)
    return {
      type: 'submenu',
      label: entry.title,
      icon,
      items: entry.items.map((child) => nativeMenuEntry(child, onSelect)),
    };
  return {
    type: 'action',
    label: entry.title,
    icon,
    destructive: entry.destructive,
    state: entry.checked ? 'on' : undefined,
    onPress: () => onSelect(entry.id),
  };
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wordmark: { fontSize: 21, fontWeight: '700', letterSpacing: -0.9 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 10,
  },
  emptyWell: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3, textAlign: 'center' },
  emptyMessage: { fontSize: 15, lineHeight: 22, textAlign: 'center', maxWidth: 290 },
  section: { marginHorizontal: 16, marginTop: 24 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginLeft: 14,
    marginBottom: 8,
  },
  sectionBody: {
    borderRadius: radius.card,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  sectionFooter: { fontSize: 13, lineHeight: 19, marginHorizontal: 14, marginTop: 8 },
  row: {
    minHeight: 50,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pillButton: {
    minHeight: 48,
    borderRadius: radius.control,
    borderCurve: 'continuous',
    paddingHorizontal: 18,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  plainButton: {
    minHeight: 36,
    justifyContent: 'center',
    paddingVertical: 4,
  },
  buttonText: { fontSize: 16, letterSpacing: -0.1 },
  headerItems: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPill: {
    height: 34,
    paddingHorizontal: 11,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginRight: 2,
  },
  headerCount: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  alert: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
  },
});
