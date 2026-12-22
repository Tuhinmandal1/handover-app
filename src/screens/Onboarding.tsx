import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Screen } from '../components/Screen';
import { Button, T } from '../components/ui';
import { SealStamp } from '../components/extra';
import { native, useTheme } from '../theme';
import { useStore } from '../store';
import { useNav } from '../nav';

function Pulse({ children }: { children: React.ReactNode }) {
  const { prefs } = useTheme(); const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (prefs.reduceMotion) return; const l = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: native }), Animated.timing(v, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: native })])); l.start(); return () => l.stop(); }, [prefs.reduceMotion, v]);
  return <Animated.View style={{ transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }}>{children}</Animated.View>;
}

function Art({ n, size }: { n: number; size: number }) {
  const { p } = useTheme(); const s = size;
  if (n === 0) return (
    <Pulse><Svg width={s} height={s} viewBox="0 0 200 200">
      <Rect x="30" y="40" width="140" height="120" fill={p.panel} stroke={p.ink} strokeWidth="3" />
      <Rect x="60" y="62" width="50" height="50" fill={p.line} stroke={p.ink} strokeWidth="3" />
      <Path d="M130 70h22v60h-22z" fill={p.line} />
      <Circle cx="140" cy="122" r="14" fill="none" stroke={p.b} strokeWidth="4" />
      <Path d="M20 30h24M20 30v24M180 30h-24M180 30v24M20 170h24M20 170v-24M180 170h-24M180 170v-24" stroke={p.lime} strokeWidth="6" fill="none" />
    </Svg></Pulse>
  );
  if (n === 1) return <SealStamp text="Sealed" size={s * 0.7} />;
  return (
    <Pulse><Svg width={s} height={s} viewBox="0 0 200 200">
      <Rect x="25" y="45" width="150" height="110" fill={p.line} stroke={p.ink} strokeWidth="3" />
      <Rect x="100" y="45" width="75" height="110" fill={p.panel} stroke={p.ink} strokeWidth="3" />
      <Circle cx="140" cy="100" r="16" fill="none" stroke={p.b} strokeWidth="4" />
      <Rect x="96" y="40" width="8" height="120" fill={p.lime} stroke={p.ink} strokeWidth="2" />
    </Svg></Pulse>
  );
}

const slides = [
  { t: 'Photograph the room on day one', d: 'Walk through each room with a simple checklist. Every photo is taken inside the app.' },
  { t: 'Every photo is sealed', d: 'Each photo gets a fingerprint and a time check. If anyone changes a photo later, the seal breaks.' },
  { t: 'See what changed at move-out', d: 'Repeat the walk and drag a line to compare. The report separates new marks from ones that were already there.' },
];

export default function Onboarding() {
  const { p, dur } = useTheme();
  const nav = useNav(); const { finishOnboarding } = useStore();
  const { width } = useWindowDimensions();
  const [i, setI] = useState(0);
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => { v.setValue(0); Animated.timing(v, { toValue: 1, duration: dur(480), easing: Easing.out(Easing.cubic), useNativeDriver: native }).start(); }, [i]); // eslint-disable-line
  const done = () => { finishOnboarding(); nav.replace('home'); };
  const art = Math.min(260, width * 0.62);
  return (
    <Screen scroll={false} right={undefined}
      bottom={
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', marginBottom: 6 }}>
            {slides.map((_, k) => <View key={k} style={{ width: k === i ? 28 : 10, height: 10, backgroundColor: k === i ? p.ink : p.line }} />)}
          </View>
          <Button label={i === slides.length - 1 ? 'Get started' : 'Next'} onPress={() => (i === slides.length - 1 ? done() : setI(i + 1))} />
        </View>
      }>
      <View style={{ alignItems: 'flex-end', minHeight: 40 }}>
        {i < slides.length - 1 ? <Pressable onPress={done} accessibilityRole="button" hitSlop={12}><T kind="small" color={p.soft} style={{ textDecorationLine: 'underline' }}>Skip</T></Pressable> : null}
      </View>
      <Animated.View key={i} style={{ flex: 1, justifyContent: 'center', gap: 28, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }}>
        <View style={{ alignItems: 'center', justifyContent: 'center', height: art + 10 }}><Art n={i} size={art} /></View>
        <View style={{ gap: 12 }}>
          <T kind="display">{slides[i].t}</T>
          <T kind="body" color={p.soft}>{slides[i].d}</T>
        </View>
      </Animated.View>
    </Screen>
  );
}
