import React, { useState } from 'react';
import { View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, Reveal, T } from '../components/ui';
import { Chip, CompareSlider, StatusPicker } from '../components/extra';
import { counts, fmtDate, phaseOf } from '../core';
import { useNav } from '../nav';
import { useStore } from '../store';
import { useTheme } from '../theme';

export default function Compare({ id, itemId }: { id: string; itemId?: string }) {
  const { p } = useTheme(); const nav = useNav(); const { get, update } = useStore();
  const h = get(id);
  const list = (h?.items ?? []).filter((i) => i.out);
  const [k, setK] = useState(Math.max(0, list.findIndex((i) => i.id === itemId)));
  if (!h || list.length === 0) return <Screen onBack={nav.pop} title="Compare"><T kind="body">No move-out photos to compare yet.</T></Screen>;
  const it = list[Math.min(k, list.length - 1)];
  const locked = !!phaseOf(h, 'out');
  const n = { same: 0, new: 0, old: 0 }; list.forEach((i) => n[i.status]++);
  return (
    <Screen onBack={nav.pop} title="Compare">
      <View style={{ gap: 14, paddingTop: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T kind="title" style={{ flex: 1 }} numberOfLines={1}>{it.name}</T>
          <T kind="mono" color={p.soft}>{k + 1}/{list.length}</T>
        </View>
        <T kind="small" color={p.soft}>{it.room}</T>
        <Reveal key={it.id}>
          {it.inn ? <CompareSlider a={it.inn.photo} b={it.out!.photo} height={340} /> : <T kind="body" color={p.soft}>This item had no move-in photo.</T>}
        </Reveal>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T kind="small" color={p.soft}>Move-in {it.inn ? fmtDate(it.inn.takenAt) : ''}</T>
          <T kind="small" color={p.soft}>Move-out {fmtDate(it.out!.takenAt)}</T>
        </View>
        <StatusPicker value={it.status} disabled={locked} onChange={(st) => update(h.id, (x) => ({ ...x, items: x.items.map((i) => (i.id === it.id ? { ...i, status: st } : i)) }))} />
        {it.out!.note ? <T kind="body">Note: {it.out!.note}</T> : null}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button style={{ flex: 1 }} label="Previous" kind="secondary" disabled={k === 0} onPress={() => setK(k - 1)} />
          <Button style={{ flex: 1 }} label="Next" disabled={k >= list.length - 1} onPress={() => setK(k + 1)} />
        </View>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
          <Chip label={`${n.same} same`} tone="ok" /><Chip label={`${n.new} new marks`} tone={n.new ? 'bad' : 'plain'} /><Chip label={`${n.old} already there`} />
          <Chip label={`${counts(h, 'out').done}/${counts(h, 'out').total} photographed`} tone="dark" />
        </View>
      </View>
    </Screen>
  );
}
