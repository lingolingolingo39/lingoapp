import { useColorScheme } from 'react-native';

import type { countColor } from '../core/progress';

const light = {
  bg: '#f2f2f7',
  card: '#ffffff',
  text: '#111111',
  muted: '#6b6b70',
  border: '#d8d8de',
  accent: '#2f6fed',
};
const dark: typeof light = {
  bg: '#000000',
  card: '#1c1c1e',
  text: '#f5f5f7',
  muted: '#9a9aa0',
  border: '#3a3a3c',
  accent: '#6aa0ff',
};

export const useTheme = () => (useColorScheme() === 'dark' ? dark : light);

/** Count badge colours: 0 red, 1 orange, 2–9 yellow, 10+ green. */
export const BADGE: Record<ReturnType<typeof countColor>, { bg: string; fg: string }> = {
  red: { bg: '#d93025', fg: '#ffffff' },
  orange: { bg: '#f28c1b', fg: '#1a1a1a' },
  yellow: { bg: '#f5d547', fg: '#1a1a1a' },
  green: { bg: '#2e9e4f', fg: '#ffffff' },
};
