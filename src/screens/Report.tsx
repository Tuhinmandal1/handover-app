import React, { useState } from 'react';
import { View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, Reveal, T, useToast } from '../components/ui';
import { Chip, Photo, Ring } from '../components/extra';
import { counts, fmtDateTime, phaseOf, receiptCode } from '../core';
import { makeReport } from '../pdf';
import { shareReceipt } from '../share';
import { useNav } from '../nav';
import { useStore } from '../store';
import { fonts, useTheme } from '../theme';

export default function Report({ id }: { id: string }) {
  const { p } = useTheme(); const nav = useNav(); const toast = useToast(); const { get } = useStore();
  const h = get(id); const [busy, setBusy] = useState(false);
  if (!h) return <Screen onBack={nav.pop} title="Report"><T kind="body">Not found.</T></Screen>;
  const out = h.items.filter((i) => i.out);
  const marks = out.filter((i) => i.status === 'new');
  const frac = out.length ? (out.length - marks.length) / out.length : 1;
  const pdf = async () => { setBusy(true); try { await makeReport(h); } catch { toast('Could not create the PDF. Try again.', 'error'); } setBusy(false); };
  return (
    <Screen onBack={nav.pop} title="Report">
      <View style={{ gap: 18, paddingTop: 8 }}>
        <Reveal style={{ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: p.board, padding: 18, borderWidth: 2, borderColor: p.ink }}>
          <Ring onDark value={frac} size={78} label={`${out.length - marks.length}/${out.length}`} />
          <View style={{ flex: 1, gap: 4 }}>
            <T kind="title" color={p.boardInk}>{marks.length ? `${marks.length} new mark${marks.length > 1 ? 's' : ''}` : 'No new marks'}</T>
            <T kind="small" color={p.boardInk} style={{ opacity: 0.75 }}>{h.name}{h.deposit ? ` · deposit ₹${Number(h.deposit).toLocaleString('en-IN')}` : ''}</T>
          </View>
        </Reveal>
        {(['in', 'out'] as const).map((w, i) => { const ph = phaseOf(h, w); return (
          <Reveal key={w} delay={80 + i * 60} style={{ borderWidth: 2, borderColor: p.ink, backgroundColor: p.panel, padding: 14, gap: 4 }}>
            <T kind="label" color={p.soft}>{w === 'in' ? 'Move-in' : 'Move-out'}</T>
            {ph ? (<><T kind="mono" style={{ fontSize: 14 }} selectable>{receiptCode(ph.head)}</T><T kind="small" color={p.soft}>Sealed {fmtDateTime(ph.sealedAt)} · {counts(h, w).done} photos</T></>) : <T kind="small" color={p.soft}>Not sealed</T>}
          </Reveal>); })}
        {marks.length ? (
          <View style={{ gap: 8 }}>
            <T kind="label" color={p.soft}>New marks</T>
            {marks.map((it) => (
              <View key={it.id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', borderWidth: 2, borderColor: p.ink, backgroundColor: p.panel, padding: 10 }}>
                <View style={{ width: 56, height: 56, overflow: 'hidden', borderWidth: 2, borderColor: p.ink }}><Photo refId={it.out!.photo} h={52} w={52} /></View>
                <View style={{ flex: 1, gap: 4 }}><T kind="body" style={{ fontFamily: fonts.semi }}>{it.name}</T><T kind="small" color={p.soft}>{it.room}</T></View>
                <Chip label="New" tone="bad" />
              </View>
            ))}
          </View>
        ) : null}
        <Button label="Compare photos" icon="swap" kind="secondary" onPress={() => nav.push('compare', { id: h.id })} />
        <Button label="Create PDF report" icon="file" loading={busy} onPress={pdf} />
        {h.moveIn ? <Button label="Send move-in receipt" icon="share" kind="secondary" onPress={() => shareReceipt(h, 'in')} /> : null}
        {h.moveOut ? <Button label="Send move-out receipt" icon="share" kind="secondary" onPress={() => shareReceipt(h, 'out')} /> : null}
        <Button label="Verify the record" icon="shield" kind="secondary" onPress={() => nav.push('verify', { id: h.id })} />
      </View>
    </Screen>
  );
}
