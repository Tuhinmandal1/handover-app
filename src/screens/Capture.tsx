import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, Linking, Pressable, ScrollView, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Field, IconButton, T, useToast } from '../components/ui';
import { SealStamp } from '../components/extra';
import { Icon } from '../components/Icon';
import { Seal, Which, referenceTime, sha } from '../core';
import { removePhoto, savePhoto } from '../photos';
import { useNav } from '../nav';
import { useStore } from '../store';
import { fonts, native, useTheme } from '../theme';

export default function Capture({ id, itemId, which }: { id: string; itemId: string; which: Which }) {
  const { p, dur, buzz } = useTheme(); const nav = useNav(); const toast = useToast(); const ins = useSafeAreaInsets();
  const { get, update } = useStore();
  const h = get(id); const item = h?.items.find((i) => i.id === itemId);
  const cam = useRef<CameraView>(null);
  const [perm, ask] = useCameraPermissions();
  const [ready, setReady] = useState(false); const [flash, setFlash] = useState(false);
  const [uri, setUri] = useState<string | null>(null); const [imported, setImported] = useState(false);
  const [note, setNote] = useState(''); const [busy, setBusy] = useState(false); const [stamped, setStamped] = useState(false);
  const takenAt = useRef(''); const white = useRef(new Animated.Value(0)).current; const press = useRef(new Animated.Value(1)).current;
  const navTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const popped = useRef(false);
  const phase = h ? (which === 'in' ? h.moveIn : h.moveOut) : undefined;
  useEffect(() => () => clearTimeout(navTimer.current), []);
  useEffect(() => {
    if (phase && !popped.current) { popped.current = true; nav.pop(); }
  }, [phase, nav]);
  if (!h || !item || phase) { return <View style={{ flex: 1, backgroundColor: p.ground }} />; }

  const shot = async () => {
    if (!ready || busy) return;
    buzz('tap'); white.setValue(0.9); Animated.timing(white, { toValue: 0, duration: dur(350), useNativeDriver: native }).start();
    try {
      const at = new Date().toISOString();
      const r = await cam.current?.takePictureAsync({ quality: 0.8 });
      if (r?.uri) { takenAt.current = at; setImported(false); setUri(r.uri); }
    } catch { toast('The camera could not take that photo. Try again.', 'error'); }
  };
  const pick = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
      if (r.canceled || !r.assets[0]) return;
      takenAt.current = new Date().toISOString(); setImported(true); setUri(r.assets[0].uri);
    } catch { toast('Could not open your photos.', 'error'); }
  };
  const use = async () => {
    if (!uri || busy) return; setBusy(true);
    try {
      const [saved, ref] = await Promise.all([savePhoto(uri), referenceTime()]);
      const hash = await sha(saved.base64);
      const seal: Seal = { photo: saved.ref, hash, takenAt: takenAt.current, refTime: ref?.iso ?? null, driftMs: ref?.driftMs ?? null, imported, note: note.replace(/\s+/g, ' ').trim().slice(0, 200) };
      const old = which === 'in' ? item.inn : item.out;
      update(h.id, (x) => ({ ...x, items: x.items.map((i) => (i.id === itemId ? (which === 'in' ? { ...i, inn: seal } : { ...i, out: seal }) : i)) }));
      if (old) removePhoto(old.photo);
      setStamped(true);
      // First photo of an item goes straight to the next empty item; a retake goes back.
      const n = h.items.length, at = h.items.findIndex((i) => i.id === itemId);
      const next = old ? undefined : Array.from({ length: n - 1 }, (_, k) => h.items[(at + 1 + k) % n]).find((i) => !(which === 'in' ? i.inn : i.out));
      clearTimeout(navTimer.current);
      navTimer.current = setTimeout(() => (next ? nav.replace('capture', { id: h.id, itemId: next.id, which }) : nav.pop()), dur(1000));
    } catch { toast('Could not save the photo. Please try again.', 'error'); setBusy(false); }
  };

  if (stamped) return (
    <View style={{ flex: 1, backgroundColor: p.board, alignItems: 'center', justifyContent: 'center', gap: 22 }}>
      <SealStamp text="Sealed" size={150} />
      <T kind="mono" color={p.boardInk}>{item.name}</T>
    </View>
  );

  if (uri) return (
    <ScrollView style={{ flex: 1, backgroundColor: p.ground }} contentContainerStyle={{ padding: 20, paddingTop: ins.top + 14, paddingBottom: ins.bottom + 24, gap: 18 }} keyboardShouldPersistTaps="handled">
      <T kind="title">{item.room}: {item.name}</T>
      <Image source={{ uri }} style={{ width: '100%', aspectRatio: 3 / 4, backgroundColor: p.line, borderWidth: 2, borderColor: p.ink }} resizeMode="cover" />
      {imported ? <T kind="small" color={p.b}>This photo comes from your gallery, so it will be marked "Imported" in the record.</T> : null}
      <Field label="Note (optional)" value={note} onChangeText={setNote} placeholder="Small crack near the corner" maxLength={200} />
      <Button label="Use this photo" icon="check" loading={busy} onPress={use} />
      <Button label="Retake" kind="secondary" disabled={busy} onPress={() => { setUri(null); setNote(''); }} />
    </ScrollView>
  );

  if (!perm) return <View style={{ flex: 1, backgroundColor: p.ground }} />;
  if (!perm.granted) return (
    <View style={{ flex: 1, backgroundColor: p.ground, padding: 24, paddingTop: ins.top + 14, gap: 18, justifyContent: 'center' }}>
      <Icon name="camera" size={36} color={p.ink} />
      <T kind="title">Allow the camera</T>
      <T kind="body" color={p.soft}>Handover needs the camera to take sealed photos. Nothing leaves your phone.</T>
      <Button label="Allow camera" onPress={async () => { const r = await ask(); if (!r.granted && !r.canAskAgain) Linking.openSettings().catch(() => {}); }} />
      <Button label="Choose from gallery instead" kind="secondary" onPress={pick} />
      <Button label="Back" kind="ghost" onPress={nav.pop} />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <CameraView ref={cam} style={{ flex: 1 }} facing="back" flash={flash ? 'on' : 'off'} onCameraReady={() => setReady(true)} />
      <Animated.View pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: '#fff', opacity: white }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 28, right: 28, top: ins.top + 90, bottom: 190 }}>
        {[{ left: 0, top: 0, bt: 3, bl: 3 }, { right: 0, top: 0, bt: 3, br: 3 }, { left: 0, bottom: 0, bb: 3, bl: 3 }, { right: 0, bottom: 0, bb: 3, br: 3 }].map((c: any, k) => (
          <View key={k} style={{ position: 'absolute', width: 34, height: 34, borderColor: p.lime, borderTopWidth: c.bt || 0, borderLeftWidth: c.bl || 0, borderRightWidth: c.br || 0, borderBottomWidth: c.bb || 0, left: c.left, right: c.right, top: c.top, bottom: c.bottom }} />
        ))}
      </View>
      <View style={{ position: 'absolute', left: 16, right: 16, top: ins.top + 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconButton icon="back" label="Back" onPress={nav.pop} />
        <View style={{ flex: 1, backgroundColor: p.board, padding: 10, borderWidth: 2, borderColor: p.lime }}>
          <T kind="label" color={p.lime} style={{ fontSize: 10 }}>{which === 'in' ? 'Move-in' : 'Move-out'} · {item.room}</T>
          <T kind="small" color={p.boardInk} style={{ fontFamily: fonts.bold }} numberOfLines={1}>{item.name}</T>
        </View>
        <IconButton icon="flash" label={flash ? 'Turn flash off' : 'Turn flash on'} onPress={() => setFlash(!flash)} />
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: ins.bottom + 24, paddingTop: 22, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 56, backgroundColor: 'rgba(6,11,21,0.55)' }}>
        <View style={{ width: 48 }} />
        <Pressable accessibilityRole="button" accessibilityLabel="Take photo" onPressIn={() => Animated.spring(press, { toValue: 0.88, useNativeDriver: native }).start()} onPressOut={() => Animated.spring(press, { toValue: 1, useNativeDriver: native, bounciness: 12 }).start()} onPress={shot}>
          <Animated.View style={{ width: 82, height: 82, borderRadius: 41, borderWidth: 5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center', opacity: ready ? 1 : 0.4, transform: [{ scale: press }] }}>
            <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: p.lime }} />
          </Animated.View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Choose from gallery" onPress={pick} style={{ width: 48, height: 48, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="image" size={22} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}
