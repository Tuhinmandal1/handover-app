import React from 'react';
import { Pressable, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, IconButton, Reveal, T } from '../components/ui';
import { Chip, Mark, Ring } from '../components/extra';
import { counts, fmtDate } from '../core';
import { useNav } from '../nav';
import { useStore } from '../store';
import { fonts, useTheme } from '../theme';

export default function Home() {
  const { p } = useTheme(); const nav = useNav(); const { list } = useStore();
  return (
    <Screen
      right={<IconButton icon="gear" label="Settings" onPress={() => nav.push('settings')} />}
      bottom={list.length > 0 ? <Button label="New handover" icon="plus" onPress={() => nav.push('new')} /> : undefined}
    >
      <View style={{ gap: 22, paddingTop: 6 }}>
        <Reveal>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <Mark size={30} /><T kind="title">Handover</T>
          </View>
          <T kind="display">Your rooms,{'\n'}on record.</T>
        </Reveal>

        {list.length === 0 ? (
          <Reveal delay={150} style={{ gap: 18, borderWidth: 2, borderColor: p.ink, borderStyle: 'dashed', padding: 22, backgroundColor: p.panel }}>
            <Mark size={44} />
            <T kind="title">No handovers yet</T>
            <T kind="body" color={p.soft}>Start one when you move into a new place. It takes about ten minutes to photograph a flat.</T>
            <Button label="Start your first handover" icon="plus" onPress={() => nav.push('new')} />
          </Reveal>
        ) : (
          <View style={{ gap: 14 }}>
            {list.map((h, i) => {
              const a = counts(h, 'in'), b = counts(h, 'out');
              const state = h.moveOut ? 'Move-out sealed' : h.moveIn ? 'Move-in sealed' : 'Move-in in progress';
              const frac = h.moveIn ? (b.total ? b.done / b.total : 0) : a.total ? a.done / a.total : 0;
              return (
                <Reveal key={h.id} delay={120 + i * 70}>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${h.name}. ${state}`} onPress={() => nav.push('detail', { id: h.id })}
                    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, borderWidth: 2, borderColor: p.ink, backgroundColor: p.panel, padding: 16, transform: [{ translateY: pressed ? 2 : 0 }] })}>
                    <Ring value={frac} size={62} label={`${Math.round(frac * 100)}%`} />
                    <View style={{ flex: 1, gap: 6 }}>
                      <T kind="body" numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 18 }}>{h.name}</T>
                      <T kind="small" color={p.soft}>Started {fmtDate(h.createdAt)}</T>
                      <Chip label={state} tone={h.moveOut ? 'ok' : h.moveIn ? 'dark' : 'warn'} />
                    </View>
                  </Pressable>
                </Reveal>
              );
            })}
          </View>
        )}
      </View>
    </Screen>
  );
}
