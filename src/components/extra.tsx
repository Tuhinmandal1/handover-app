import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, PanResponder, Pressable, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { fonts, native, useTheme } from '../theme';
import { Icon } from './Icon';
import { T } from './ui';
import { photoUri } from '../photos';
import { Status } from '../core';

const AnimCircle = Animated.createAnimatedComponent(Circle);

export function Ring({ value, size = 64, stroke = 7, label, onDark }: { value: number; size?: number; stroke?: number; label?: string; onDark?: boolean }) {
  const { p, dur } = useTheme();
  const v = useRef(new Animated.Value(0)).current;
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  useEffect(() => { Animated.timing(v, { toValue: Math.min(1, Math.max(0, value)), duration: dur(900), easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [value]); // eslint-disable-line
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={onDark ? '#26364F' : p.line} strokeWidth={stroke} fill="none" />
        <AnimCircle cx={size / 2} cy={size / 2} r={r} stroke={value >= 1 ? (onDark ? '#3FCB8E' : p.c) : onDark ? p.lime : p.a} strokeWidth={stroke} fill="none" strokeDasharray={`${c} ${c}`} strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [c, 0] }) as any} strokeLinecap="butt" />
      </Svg>
      {label ? <T kind="small" color={onDark ? p.boardInk : undefined} style={{ fontFamily: fonts.monoBold, fontSize: size * 0.22 }}>{label}</T> : null}
    </View>
  );
}

export function Chip({ label, tone = 'plain' }: { label: string; tone?: 'plain' | 'ok' | 'bad' | 'warn' | 'dark' }) {
  const { p } = useTheme();
  const bg = tone === 'ok' ? p.c : tone === 'bad' ? p.b : tone === 'warn' ? p.lime : tone === 'dark' ? p.board : p.line;
  const fg = tone === 'plain' ? p.ink : tone === 'warn' ? p.limeInk : '#fff';
  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 8, paddingVertical: 5, alignSelf: 'flex-start' }}>
      <T kind="label" color={fg} style={{ fontSize: 10, lineHeight: 12, letterSpacing: 0.8 }}>{label}</T>
    </View>
  );
}

export const statusLabel: Record<Status, string> = { same: 'Same', new: 'New mark', old: 'Already there' };
export function StatusPicker({ value, onChange, disabled }: { value: Status; onChange: (s: Status) => void; disabled?: boolean }) {
  const { p, buzz } = useTheme();
  const opts: Status[] = ['same', 'new', 'old'];
  return (
    <View style={{ flexDirection: 'row', gap: 8, opacity: disabled ? 0.55 : 1 }}>
      {opts.map((o) => {
        const on = value === o; const col = o === 'new' ? p.b : o === 'old' ? p.soft : p.c;
        return (
          <Pressable key={o} disabled={disabled} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { buzz('tap'); onChange(o); }}
            style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: on ? col : p.line, backgroundColor: on ? col : 'transparent', paddingHorizontal: 4 }}>
            <T kind="small" color={on ? '#fff' : p.ink} style={{ fontFamily: fonts.semi, fontSize: 13, textAlign: 'center' }}>{statusLabel[o]}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Photo({ refId, h, w }: { refId?: string; h: number; w?: number | string }) {
  const { p } = useTheme();
  if (!refId) return <View style={{ height: h, width: w as any, backgroundColor: p.line, alignItems: 'center', justifyContent: 'center' }}><Icon name="camera" size={22} color={p.soft} /></View>;
  return <Image source={{ uri: photoUri(refId) }} style={{ height: h, width: w as any, backgroundColor: p.line }} resizeMode="cover" />;
}

/** Drag the line: move-in on the left, move-out on the right. */
export function CompareSlider({ a, b, height }: { a?: string; b?: string; height: number }) {
  const { p, buzz } = useTheme();
  const [w, setW] = useState(0);
  const pos = useRef(new Animated.Value(0)).current;
  const cur = useRef(0); const wRef = useRef(0);
  const set = (x: number) => { const c = Math.min(wRef.current, Math.max(0, x)); cur.current = c; pos.setValue(c); };
  useEffect(() => { wRef.current = w; set(w / 2); }, [w]); // eslint-disable-line
  const start = useRef(0);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { start.current = e.nativeEvent.locationX; set(e.nativeEvent.locationX); buzz('tap'); },
    onPanResponderMove: (_, g) => set(start.current + g.dx),
  })).current;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height, borderWidth: 2, borderColor: p.ink, backgroundColor: p.line, overflow: 'hidden' }} {...pan.panHandlers}>
      {w > 0 && (
        <>
          <Photo refId={b} h={height - 4} w={w - 4} />
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: pos, overflow: 'hidden' }}>
            <Photo refId={a} h={height - 4} w={w - 4} />
          </Animated.View>
          <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, width: 4, marginLeft: -2, backgroundColor: p.lime, transform: [{ translateX: pos }] }}>
            <View style={{ position: 'absolute', top: '50%', left: -21, width: 46, height: 46, marginTop: -23, backgroundColor: p.lime, borderWidth: 3, borderColor: '#101B30', alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={26} height={14} viewBox="0 0 26 14"><Path d="M8 1 2 7l6 6M18 1l6 6-6 6" stroke="#101B30" strokeWidth={2.5} fill="none" /></Svg>
            </View>
          </Animated.View>
          <View pointerEvents="none" style={{ position: 'absolute', left: 8, top: 8, backgroundColor: p.board, paddingHorizontal: 8, paddingVertical: 5 }}><T kind="label" color={p.boardInk} style={{ fontSize: 10 }}>Move-in</T></View>
          <View pointerEvents="none" style={{ position: 'absolute', right: 8, top: 8, backgroundColor: p.b, paddingHorizontal: 8, paddingVertical: 5 }}><T kind="label" color="#fff" style={{ fontSize: 10 }}>Move-out</T></View>
        </>
      )}
    </View>
  );
}

/** Wax-seal stamp that presses down, used after a photo is sealed. */
export function SealStamp({ text = 'Sealed', size = 120 }: { text?: string; size?: number }) {
  const { p, dur, buzz } = useTheme();
  const s = useRef(new Animated.Value(0)).current;
  useEffect(() => { buzz('ok'); Animated.spring(s, { toValue: 1, bounciness: 14, speed: 12, useNativeDriver: native }).start(); }, []); // eslint-disable-line
  return (
    <Animated.View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: p.b, alignItems: 'center', justifyContent: 'center', opacity: s, transform: [{ scale: s.interpolate({ inputRange: [0, 1], outputRange: [2.4, 1] }) }, { rotate: s.interpolate({ inputRange: [0, 1], outputRange: [dur(1) ? '-30deg' : '-8deg', '-8deg'] }) }], borderWidth: 6, borderColor: 'rgba(255,255,255,0.25)' }}>
      <T kind="title" color="#fff" style={{ fontSize: size * 0.17 }}>{text}</T>
    </Animated.View>
  );
}

/** Logo mark: four camera corners and a tape-yellow dot. */
export function Mark({ size = 28, color }: { size?: number; color?: string }) {
  const { p } = useTheme(); const c = color ?? p.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Path d="M4 4h9v3H7v6H4zM28 4v9h-3V7h-6V4zM4 28v-9h3v6h6v3zM28 28h-9v-3h6v-6h3z" fill={c} />
      <Circle cx={16} cy={16} r={4} fill={p.lime} />
    </Svg>
  );
}
