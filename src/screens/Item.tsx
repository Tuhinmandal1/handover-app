import React, { useState } from 'react';
import { View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, Field, Reveal, T } from '../components/ui';
import { Chip, Photo, StatusPicker } from '../components/extra';
import { Which, clockWarning, fmtDateTime, phaseOf, sealOf } from '../core';
import { useNav } from '../nav';
import { useStore } from '../store';
import { useTheme } from '../theme';

export default function ItemScreen({ id, itemId, which }: { id: string; itemId: string; which: Which }) {
  const { p } = useTheme(); const nav = useNav(); const { get, update } = useStore();
  const h = get(id); const it = h?.items.find((i) => i.id === itemId);
  const s = it ? sealOf(it, which) : undefined;
  const [note, setNote] = useState(s?.note ?? '');
  if (!h || !it || !s) return <Screen onBack={nav.pop} title="Photo"><T kind="body">This photo is not available.</T></Screen>;
  const locked = !!phaseOf(h, which);
  const warn = clockWarning(s.driftMs);
  const onNote = (t: string) => {
    setNote(t); if (locked) return;
    const n = t.slice(0, 200);
    update(h.id, (x) => ({
      ...x,
      items: x.items.map((i) => {
        if (i.id !== it.id) return i;
        if (which === 'in') return i.inn ? { ...i, inn: { ...i.inn, note: n } } : i;
        return i.out ? { ...i, out: { ...i.out, note: n } } : i;
      }),
    }));
  };
  return (
    <Screen onBack={nav.pop} title={it.name}>
      <View style={{ gap: 16, paddingTop: 8 }}>
        <Reveal><View style={{ borderWidth: 2, borderColor: p.ink }}><Photo refId={s.photo} h={340} w="100%" /></View></Reveal>
        <Reveal delay={80} style={{ borderWidth: 2, borderColor: p.ink, backgroundColor: p.panel, padding: 16, gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            <Chip label={which === 'in' ? 'Move-in' : 'Move-out'} tone="dark" />
            {s.imported ? <Chip label="Imported from gallery" tone="warn" /> : <Chip label="Taken in the app" tone="ok" />}
            {locked ? <Chip label="Sealed" tone="ok" /> : null}
            {s.refTime ? <Chip label="Online clock checked" tone="ok" /> : <Chip label="Phone clock only" tone="warn" />}
          </View>
          <T kind="small" color={p.soft}>{it.room}</T>
          <T kind="body">Taken {fmtDateTime(s.takenAt)}</T>
          {s.refTime ? <T kind="small" color={p.soft}>Online clock said {fmtDateTime(s.refTime)}</T> : null}
          {warn ? <T kind="small" color={p.danger}>{warn}</T> : null}
          <T kind="label" color={p.soft}>Fingerprint</T>
          <T kind="mono" style={{ fontSize: 11 }} selectable>{s.hash}</T>
        </Reveal>
        {locked ? (
          s.note ? <T kind="body">Note: {s.note}</T> : null
        ) : (
          <Field label="Note (optional)" value={note} onChangeText={onNote} placeholder="Small scratch near the handle" maxLength={200} autoCapitalize="sentences" />
        )}
        {which === 'out' ? (
          <View style={{ gap: 8 }}>
            <T kind="label" color={p.soft}>Compared with move-in</T>
            <StatusPicker value={it.status} disabled={locked} onChange={(st) => update(h.id, (x) => ({ ...x, items: x.items.map((i) => (i.id === it.id ? { ...i, status: st } : i)) }))} />
            {it.inn ? <Button label="Compare side by side" icon="swap" kind="secondary" onPress={() => { nav.push('compare', { id: h.id, itemId: it.id }); }} /> : null}
          </View>
        ) : null}
        {!locked ? <Button label="Retake photo" icon="camera" kind="secondary" onPress={() => { nav.push('capture', { id: h.id, itemId: it.id, which }); }} /> : null}
      </View>
    </Screen>
  );
}
