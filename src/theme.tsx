import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Platform, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';

export type Palette = {
  ground: string; panel: string; ink: string; soft: string; line: string;
  a: string; b: string; c: string; lime: string; limeInk: string;
  board: string; boardInk: string; danger: string; scrim: string;
};

const light: Palette = {
  ground: '#E3E8EC', panel: '#F2F5F7', ink: '#101B30', soft: '#4F5D77', line: '#B7C2CF',
  a: '#2B4BFF', b: '#D7263D', c: '#16875A', lime: '#F5D300', limeInk: '#101B30',
  board: '#0C1626', boardInk: '#E7ECF3', danger: '#D7263D', scrim: 'rgba(12,22,38,0.6)',
};
const dark: Palette = {
  ground: '#0A1120', panel: '#111B2E', ink: '#E7ECF3', soft: '#92A1BA', line: '#26364F',
  a: '#7C93FF', b: '#FF5A6E', c: '#3FCB8E', lime: '#F5D300', limeInk: '#101B30',
  board: '#060B15', boardInk: '#E7ECF3', danger: '#FF5A6E', scrim: 'rgba(3,6,12,0.75)',
};

export const fonts = {
  body: 'SchibstedGrotesk_400Regular',
  medium: 'SchibstedGrotesk_500Medium',
  semi: 'SchibstedGrotesk_600SemiBold',
  bold: 'SchibstedGrotesk_700Bold',
  black: 'Unbounded_800ExtraBold',
  title: 'Unbounded_600SemiBold',
  mono: 'DMMono_400Regular',
  monoBold: 'DMMono_500Medium',
};

export const native = Platform.OS !== 'web';

type Prefs = { theme: 'system' | 'light' | 'dark'; reduceMotion: boolean; haptics: boolean };
type Ctx = {
  p: Palette; dark: boolean; prefs: Prefs; setPrefs: (n: Partial<Prefs>) => void;
  dur: (ms: number) => number; buzz: (kind?: 'tap' | 'ok' | 'error') => void;
};
const ThemeCtx = createContext<Ctx>(null as unknown as Ctx);
export const useTheme = () => useContext(ThemeCtx);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [prefs, setPrefsState] = useState<Prefs>({ theme: 'system', reduceMotion: false, haptics: true });

  useEffect(() => {
    (async () => {
      let saved: Partial<Prefs> | null = null;
      try { saved = JSON.parse((await AsyncStorage.getItem('handover.prefs')) || 'null'); } catch {}
      let sysReduce = false;
      try { sysReduce = await AccessibilityInfo.isReduceMotionEnabled(); } catch {}
      setPrefsState((cur) => ({ ...cur, reduceMotion: sysReduce, ...(saved || {}) }));
    })();
  }, []);

  const value = useMemo<Ctx>(() => {
    const isDark = prefs.theme === 'system' ? system === 'dark' : prefs.theme === 'dark';
    return {
      p: isDark ? dark : light,
      dark: isDark,
      prefs,
      setPrefs: (n) =>
        setPrefsState((cur) => {
          const next = { ...cur, ...n };
          AsyncStorage.setItem('handover.prefs', JSON.stringify(next)).catch(() => {});
          return next;
        }),
      dur: (ms) => (prefs.reduceMotion ? 0 : ms),
      buzz: (kind = 'tap') => {
        if (!prefs.haptics || !native) return;
        try {
          if (kind === 'tap') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          else Haptics.notificationAsync(kind === 'ok' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
        } catch {}
      },
    };
  }, [prefs, system]);

  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export const badgeColors = (p: Palette) => [p.a, p.b, p.c];
export const letterFor = (i: number) => String.fromCharCode(65 + (i % 26));
