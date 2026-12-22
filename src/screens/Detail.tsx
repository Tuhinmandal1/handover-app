import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Screen } from '../components/Screen';
import { Icon } from '../components/Icon';
import { Button, Field, IconButton, Reveal, Segmented, Sheet, T, useToast } from '../components/ui';
import { Chip, Photo, Ring, statusLabel } from '../components/extra';
import { shareReceipt } from '../share';
import { Which, clockWarning, counts, fmtDateTime, receiptCode, sealOf, sealPhase, phaseOf, uid, Item } from '../core';
import { useNav } from '../nav';
import { useStore } from '../store';
import { fonts, useTheme } from '../theme';

const lastTab: Record<string, Which> = {}; // Detail remounts after each photo; remember the tab
export default function Detail({ id, tab: initial }: { id: string; tab?: Which }) {
  const { p } = useTheme(); const nav = useNav(); const toast = useToast(); const { get, update, remove } = useStore();
  const h = get(id);
  const [tab, setTab] = useState<Which>(initial ?? lastTab[id] ?? 'in');
  const [sheet, setSheet] = useState<null | 'seal' | 'delete' | 'add' | 'receipt'>(null);
  const [busy, setBusy] = useState(false);
  const [newName, setNewName] = useState(''); const [newRoom, setNewRoom] = useState('');
  if (!h) return <Screen onBack={nav.pop} title="Handover"><T kind="body">This handover no longer exists.</T></Screen>;

  lastTab[id] = tab;
  const c = counts(h, tab), ph = phaseOf(h, tab), locked = !!ph;
  const outBlocked = tab === 'out' && !h.moveIn;
  const rooms = [...new Set(h.items.map((i) => i.room))];
  const frac = c.total ? c.done / c.total : 0;

  const doSeal = async () => {
    setBusy(true);
    try {
      const phase = await sealPhase(h, tab);
      update(h.id, (x) => (tab === 'in' ? { ...x, moveIn: phase } : { ...x, moveOut: phase }));
      setSheet('receipt'); toast(tab === 'in' ? 'Move-in sealed' : 'Move-out sealed');
    } catch { toast('Could not seal. Please try again.', 'error'); }
    setBusy(false);
  };
  const addItem = () => {
    const n = newName.replace(/\s+/g, ' ').trim(); const r = newRoom || rooms[0];
    if (n.length < 2 || !r) return;
    const it: Item = { id: uid('i'), room: r, name: n, status: 'same' };
    update(h.id, (x) => ({ ...x, items: [...x.items.filter((i) => i.room !== r), ...x.items.filter((i) => i.room === r), it].sort((a, b) => rooms.indexOf(a.room) - rooms.indexOf(b.room)) }));
    setNewName(''); setSheet(null); toast('Item added');
  };
  const open = (it: Item) => {
    if (outBlocked) return;
    const has = !!sealOf(it, tab);
    if (!has && !locked) nav.push('capture', { id: h.id, itemId: it.id, which: tab });
    else if (has) nav.push('item', { id: h.id, itemId: it.id, which: tab });
  };

  const bottom = outBlocked ? undefined : !locked ? (
    <Button label={tab === 'in' ? 'Seal move-in' : 'Seal move-out'} icon="lock" disabled={c.done === 0} onPress={() => setSheet('seal')} />
  ) : tab === 'in' ? (
    <Button label="Start move-out" icon="swap" onPress={() => setTab('out')} />
  ) : (
    <Button label="Compare and report" icon="file" onPress={() => nav.push('report', { id: h.id })} />
  );

  return (
    <Screen onBack={nav.pop} title={h.name} right={<IconButton icon="trash" label="Delete handover" onPress={() => setSheet('delete')} />} bottom={bottom}>
      <View style={{ gap: 20, paddingTop: 10 }}>
        <Segmented value={tab} onChange={setTab} options={[{ key: 'in', label: 'Move-in' }, { key: 'out', label: 'Move-out' }]} />

        {outBlocked ? (
          <Reveal key="blocked" style={{ borderWidth: 2, borderColor: p.ink, backgroundColor: p.panel, padding: 20, gap: 12 }}>
            <Icon name="lock" size={26} color={p.ink} />
            <T kind="title">Move-out starts after move-in is sealed</T>
            <T kind="body" color={p.soft}>Seal the move-in photos first. Then come back here on the day you leave to repeat the walk.</T>
          </Reveal>
        ) : (
          <>
            <Reveal key={tab + 'sum'} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: p.board, padding: 18, borderWidth: 2, borderColor: p.ink }}>
              <Ring onDark value={frac} size={70} label={`${c.done}/${c.total}`} />
              <View style={{ flex: 1, gap: 6 }}>
                <T kind="body" color={p.boardInk} style={{ fontFamily: fonts.bold }}>{locked ? 'Sealed' : c.done === c.total && c.total ? 'Ready to seal' : 'Photographing'}</T>
                {ph ? (
                  <Pressable onPress={() => setSheet('receipt')} accessibilityRole="button">
                    <T kind="mono" color={p.lime} style={{ fontSize: 12 }}>{receiptCode(ph.head)}</T>
                    <T kind="small" color={p.boardInk} style={{ opacity: 0.7, fontSize: 12 }}>{fmtDateTime(ph.sealedAt)}</T>
                  </Pressable>
                ) : <T kind="small" color={p.boardInk} style={{ opacity: 0.75 }}>{c.total - c.done} still to photograph</T>}
              </View>
            </Reveal>

            {rooms.map((room, ri) => (
              <Reveal key={tab + room} delay={80 + ri * 60} style={{ gap: 8 }}>
                <T kind="label" color={p.soft}>{room}</T>
                <View style={{ borderWidth: 2, borderColor: p.ink, backgroundColor: p.panel }}>
                  {h.items.filter((i) => i.room === room).map((it, k, arr) => {
                    const s = sealOf(it, tab);
                    return (
                      <Pressable key={it.id} accessibilityRole="button" accessibilityLabel={`${it.name}. ${s ? 'Photographed' : 'Not photographed'}`} onPress={() => open(it)} disabled={locked && !s}
                        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderBottomWidth: k === arr.length - 1 ? 0 : 1, borderBottomColor: p.line, backgroundColor: pressed ? p.ground : 'transparent', opacity: locked && !s ? 0.5 : 1 })}>
                        <View style={{ width: 54, height: 54, borderWidth: 2, borderColor: p.ink, overflow: 'hidden' }}><Photo refId={s?.photo} h={50} w={50} /></View>
                        <View style={{ flex: 1, gap: 4 }}>
                          <T kind="body" style={{ fontFamily: fonts.semi }} numberOfLines={1}>{it.name}</T>
                          {s ? (
                            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                              {s.imported ? <Chip label="Imported" tone="warn" /> : <Chip label="Sealed photo" tone="ok" />}
                              {tab === 'out' ? <Chip label={statusLabel[it.status]} tone={it.status === 'new' ? 'bad' : 'plain'} /> : null}
                            </View>
                          ) : <T kind="small" color={p.soft}>Tap to take a photo</T>}
                        </View>
                        <Icon name={s ? 'chevron' : 'camera'} size={s ? 16 : 22} color={p.soft} />
                      </Pressable>
                    );
                  })}
                </View>
              </Reveal>
            ))}

            {!h.moveIn ? (
              <Button label="Add an item" icon="plus" kind="secondary" onPress={() => { setNewRoom(rooms[0]); setSheet('add'); }} />
            ) : null}
          </>
        )}
      </View>

      <Sheet open={sheet === 'seal'} onClose={() => setSheet(null)}>
        <T kind="title">{tab === 'in' ? 'Seal the move-in record?' : 'Seal the move-out record?'}</T>
        <T kind="body" color={p.soft}>
          {c.done < c.total ? `${c.total - c.done} item${c.total - c.done > 1 ? 's have' : ' has'} no photo yet. ` : ''}After sealing, photos and notes cannot be changed. You will get a receipt code to send to your landlord or keep.
        </T>
        <Button label="Seal it" icon="lock" loading={busy} onPress={doSeal} />
        <Button label="Not yet" kind="secondary" onPress={() => setSheet(null)} />
      </Sheet>

      <Sheet open={sheet === 'receipt' && !!ph} onClose={() => setSheet(null)}>
        {ph ? (
          <>
            <T kind="title">Receipt code</T>
            <T kind="mono" style={{ fontSize: 22, fontFamily: fonts.monoBold }} selectable>{receiptCode(ph.head)}</T>
            <T kind="small" color={p.soft}>Sealed {fmtDateTime(ph.sealedAt)}{ph.refTime ? '. An online clock confirmed the time.' : '. No internet at the time, so only the phone clock was used.'}{clockWarning(ph.driftMs) ? ' ' + clockWarning(ph.driftMs) : ''}</T>
            <T kind="body">Send this code to your landlord or to yourself in a chat. It proves the record was not changed after today.</T>
            <Button label="Send the code" icon="share" onPress={() => shareReceipt(h, tab)} />
            <Button label="Copy" kind="secondary" icon="copy" onPress={async () => { try { await Clipboard.setStringAsync(receiptCode(ph.head)); toast('Code copied'); } catch { toast('Could not copy', 'error'); } }} />
          </>
        ) : null}
      </Sheet>

      <Sheet open={sheet === 'add'} onClose={() => setSheet(null)}>
        <T kind="title">Add an item</T>
        <Field label="Item" value={newName} onChangeText={setNewName} placeholder="Bedside lamp" maxLength={40} autoCapitalize="sentences" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {rooms.map((r) => (
            <Pressable key={r} onPress={() => setNewRoom(r)} accessibilityRole="radio" accessibilityState={{ selected: newRoom === r }} style={{ borderWidth: 2, borderColor: p.ink, backgroundColor: newRoom === r ? p.ink : 'transparent', paddingHorizontal: 12, minHeight: 40, justifyContent: 'center' }}>
              <T kind="small" color={newRoom === r ? p.ground : p.ink}>{r}</T>
            </Pressable>
          ))}
        </View>
        <Button label="Add" disabled={newName.trim().length < 2} onPress={addItem} />
      </Sheet>

      <Sheet open={sheet === 'delete'} onClose={() => setSheet(null)}>
        <T kind="title">Delete this handover?</T>
        <T kind="body" color={p.soft}>All photos and records for {h.name} are removed from this phone. This cannot be undone.</T>
        <Button label="Delete everything" kind="danger" onPress={() => { setSheet(null); delete lastTab[h.id]; remove(h.id).catch(() => {}); nav.pop(); }} />
        <Button label="Keep it" kind="secondary" onPress={() => setSheet(null)} />
      </Sheet>
    </Screen>
  );
}
