import React, { useState } from 'react';
import { View } from 'react-native';
import Constants from 'expo-constants';
import { Screen } from '../components/Screen';
import { Button, Segmented, Sheet, T, Toggle, useToast } from '../components/ui';
import { useNav } from '../nav';
import { useStore } from '../store';
import { useTheme } from '../theme';

export default function Settings() {
  const { p, prefs, setPrefs } = useTheme(); const nav = useNav(); const toast = useToast(); const { wipe, list } = useStore();
  const [sheet, setSheet] = useState(false);
  return (
    <Screen onBack={nav.pop} title="Settings">
      <View style={{ gap: 20, paddingTop: 8 }}>
        <View style={{ gap: 8 }}>
          <T kind="label" color={p.soft}>Appearance</T>
          <Segmented value={prefs.theme} onChange={(t) => setPrefs({ theme: t })} options={[{ key: 'system', label: 'Auto' }, { key: 'light', label: 'Light' }, { key: 'dark', label: 'Dark' }]} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T kind="body">Reduce motion</T><Toggle label="Reduce motion" value={prefs.reduceMotion} onChange={(v) => setPrefs({ reduceMotion: v })} /></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T kind="body">Vibration</T><Toggle label="Vibration" value={prefs.haptics} onChange={(v) => setPrefs({ haptics: v })} /></View>
        <View style={{ borderWidth: 2, borderColor: p.ink, backgroundColor: p.panel, padding: 16, gap: 6 }}>
          <T kind="title">Handover {Constants.expoConfig?.version ?? '1.0.0'}</T>
          <T kind="body" color={p.soft}>Everything stays on this phone. There is no account and no server. Uninstalling the app erases your records, so send yourself the receipt codes and the PDF reports.</T>
          <T kind="small" color={p.soft}>Handover helps you keep evidence. It is not legal advice.</T>
        </View>
        <Button label="Delete all data" kind="danger" icon="trash" disabled={list.length === 0} onPress={() => setSheet(true)} />
      </View>
      <Sheet open={sheet} onClose={() => setSheet(false)}>
        <T kind="title">Delete everything?</T>
        <T kind="body" color={p.soft}>All handovers, photos and receipts on this phone are removed. This cannot be undone.</T>
        <Button label="Delete all" kind="danger" onPress={async () => { setSheet(false); await wipe(); toast('All data deleted'); nav.pop(); }} />
        <Button label="Keep it" kind="secondary" onPress={() => setSheet(false)} />
      </Sheet>
    </Screen>
  );
}
