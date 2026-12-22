import React, { useEffect } from 'react';
import { StatusBar, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { Unbounded_600SemiBold } from '@expo-google-fonts/unbounded/600SemiBold';
import { Unbounded_800ExtraBold } from '@expo-google-fonts/unbounded/800ExtraBold';
import { SchibstedGrotesk_400Regular } from '@expo-google-fonts/schibsted-grotesk/400Regular';
import { SchibstedGrotesk_500Medium } from '@expo-google-fonts/schibsted-grotesk/500Medium';
import { SchibstedGrotesk_600SemiBold } from '@expo-google-fonts/schibsted-grotesk/600SemiBold';
import { SchibstedGrotesk_700Bold } from '@expo-google-fonts/schibsted-grotesk/700Bold';
import { DMMono_400Regular } from '@expo-google-fonts/dm-mono/400Regular';
import { DMMono_500Medium } from '@expo-google-fonts/dm-mono/500Medium';
import { ThemeProvider, useTheme } from './src/theme';
import { StoreProvider, useStore } from './src/store';
import { Navigator } from './src/nav';
import { ToastProvider } from './src/components/ui';
import Onboarding from './src/screens/Onboarding';
import Home from './src/screens/Home';
import NewHandover from './src/screens/NewHandover';
import Detail from './src/screens/Detail';
import Capture from './src/screens/Capture';
import Item from './src/screens/Item';
import Verify from './src/screens/Verify';
import Compare from './src/screens/Compare';
import Report from './src/screens/Report';
import Settings from './src/screens/Settings';

SplashScreen.preventAutoHideAsync().catch(() => {});

const screens = { onboarding: Onboarding, home: Home, new: NewHandover, detail: Detail, capture: Capture, item: Item, verify: Verify, compare: Compare, report: Report, settings: Settings };

function Root() {
  const { p, dark } = useTheme(); const { ready, onboarded } = useStore(); const ins = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: p.ground }}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <ToastProvider top={ins.top}>
        {ready ? <Navigator initial={onboarded ? 'home' : 'onboarding'} screens={screens} /> : null}
      </ToastProvider>
    </View>
  );
}

export default function App() {
  const [ok, err] = useFonts({ Unbounded_600SemiBold, Unbounded_800ExtraBold, SchibstedGrotesk_400Regular, SchibstedGrotesk_500Medium, SchibstedGrotesk_600SemiBold, SchibstedGrotesk_700Bold, DMMono_400Regular, DMMono_500Medium });
  useEffect(() => { if (ok || err) SplashScreen.hideAsync().catch(() => {}); }, [ok, err]);
  if (!ok && !err) return null;
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StoreProvider>
          <Root />
        </StoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
