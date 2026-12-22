import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, Field, Reveal, T, useToast } from '../components/ui';
import { ROOMS, makeItems, uid } from '../core';
import { useNav } from '../nav';
import { useStore } from '../store';
import { fonts, useTheme } from '../theme';

export default function NewHandover() {
  const { p, buzz } = useTheme(); const nav = useNav(); const { add } = useStore(); const toast = useToast();
  const [name, setName] = useState(''); const [landlord, setLandlord] = useState(''); const [deposit, setDeposit] = useState('');
  const [rooms, setRooms] = useState<string[]>(['Bedroom', 'Bathroom', 'Kitchen']);
  const [err, setErr] = useState<string | null>(null);

  const toggle = (r: string) => { buzz('tap'); setRooms((c) => (c.includes(r) ? c.filter((x) => x !== r) : [...c, r])); };
  const create = () => {
    const n = name.replace(/\s+/g, ' ').trim();
    if (n.length < 2) { setErr('Give this place a name, like "Flat 4B, Andheri".'); return; }
    if (!rooms.length) { toast('Choose at least one room.', 'error'); return; }
    const id = uid('h');
    add({ id, name: n, landlord: landlord.trim(), deposit: deposit.replace(/\D/g, ''), createdAt: new Date().toISOString(), items: makeItems(Object.keys(ROOMS).filter((r) => rooms.includes(r))) });
    nav.replace('detail', { id });
  };

  return (
    <Screen onBack={nav.pop} title="New handover" bottom={<Button label="Create handover" onPress={create} />}>
      <View style={{ gap: 24, paddingTop: 14 }}>
        <Reveal><Field label="Place" value={name} onChangeText={(s) => { setName(s); setErr(null); }} error={err} placeholder="Flat 4B, Andheri" maxLength={60} autoCapitalize="words" /></Reveal>
        <Reveal delay={80}><Field label="Landlord (optional)" value={landlord} onChangeText={setLandlord} placeholder="Name" maxLength={60} autoCapitalize="words" /></Reveal>
        <Reveal delay={160}><Field label="Deposit in ₹ (optional)" value={deposit} onChangeText={(s) => setDeposit(s.replace(/\D/g, '').slice(0, 9))} placeholder="30000" keyboardType="number-pad" /></Reveal>
        <Reveal delay={240} style={{ gap: 10 }}>
          <T kind="label" color={p.soft}>Rooms to photograph</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {Object.keys(ROOMS).map((r) => {
              const on = rooms.includes(r);
              return (
                <Pressable key={r} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => toggle(r)}
                  style={{ borderWidth: 2, borderColor: p.ink, backgroundColor: on ? p.ink : p.panel, paddingHorizontal: 14, minHeight: 44, justifyContent: 'center' }}>
                  <T kind="small" color={on ? p.ground : p.ink} style={{ fontFamily: fonts.semi }}>{r}</T>
                </Pressable>
              );
            })}
          </View>
          <T kind="small" color={p.soft}>You can add more items to a room after this.</T>
        </Reveal>
      </View>
    </Screen>
  );
}
