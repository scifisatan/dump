import { DarkTheme, DefaultTheme, type Theme } from '@react-navigation/native';
import { Platform, useColorScheme, type ViewStyle } from 'react-native';

// Harmonized with the web app's Matcha cream & obsidian surfaces (src/themes/dump/dumpTheme.ts),
// crisp ink contrast, and Dump's signature lime actions. List colors stay category accents only.
const light = {
  background: '#f0f0e0',
  foreground: '#23271a',
  card: '#fcfcf8',
  elevated: '#ffffff',
  muted: '#5c6548',
  faint: '#8d957c',
  border: '#d8ddc7',
  borderStrong: '#b5bea0',
  fill: '#e7e9d9',
  lime: '#d8ee79',
  onLime: '#23271a',
  tint: '#49581d',
  soft: '#e4edc0',
  destructive: '#b83434',
  destructiveSoft: '#f6e1e1',
  synced: '#4d8b3f',
  pending: '#b87c24',
};
export type Colors = typeof light;

const dark: Colors = {
  background: '#12140e',
  foreground: '#ecefe3',
  card: '#1b1e15',
  elevated: '#23271c',
  muted: '#95a082',
  faint: '#636c54',
  border: '#2c3223',
  borderStrong: '#3d4531',
  fill: '#262b1f',
  lime: '#d8ee79',
  onLime: '#23271a',
  tint: '#d8ee79',
  soft: '#2d361d',
  destructive: '#f27c7c',
  destructiveSoft: '#381f20',
  synced: '#8cc77b',
  pending: '#e2b062',
};

export const useColors = () => (useColorScheme() === 'dark' ? dark : light);

export const radius = {
  chip: 10,
  control: 14,
  card: 16,
  sheet: 24,
  pill: 999,
} as const;

/** Subtle warm elevation on iOS; Android relies on tonal surfaces and hairline borders. */
export function surfaceShadow(scheme: 'light' | 'dark'): ViewStyle {
  if (Platform.OS !== 'ios') return {};
  return scheme === 'dark'
    ? {
        shadowColor: '#000000',
        shadowOpacity: 0.28,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 3 },
      }
    : {
        shadowColor: '#23271a',
        shadowOpacity: 0.06,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 3 },
      };
}

export function navigationTheme(colors: Colors, scheme: 'light' | 'dark'): Theme {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.tint,
      background: colors.background,
      card: colors.background,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}
