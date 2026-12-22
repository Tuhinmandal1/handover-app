import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Screen } from '../components/Screen';
import { Icon } from '../components/Icon';
import { Button, Field, Reveal, T } from '../components/ui';
import { Ring } from '../components/extra';
import { Problem, Which, fmtDateTime, normCode, phaseOf, receiptCode, verifyPhase } from '../core';
import { useNav } from '../nav';
import { useStore } from '../store';
import { fonts, useTheme } from '../theme';

type R = { w: Which; ok: boolean; problems: Problem[]; checked: number };

export default function Verify({ id }: { id: string }) {
  const { p } = useTheme(); const nav = useNav(); const { get } = useStore();
  const h = get(id);
  const [res, setRes] = useState<R[] | null>(null); const [prog, setProg] = useState(0);
  const [code, setCode] = useState(''); const [run, setRun] = useState(0);
  const alive = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { alive.current = false; clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (!h) return; setRes(null); setProg(0); clearTimeout(timer.current);
    (async () => {
      const out: R[] = []; const ws = (['in', 'out'] as Which[]).filter((w) => phaseOf(h, w));
      for (let k = 0; k < ws.length; k++) {
        const r = await verifyPhase(h, ws[k], (d, t) => alive.current && setProg((k + d / Math.max(t, 1)) / ws.length));
        out.push({ w: ws[k], ok: r.ok, problems: r.problems, checked: r.checked });
      }
      if (alive.current) { setProg(1); timer.current = setTimeout(() => { if (alive.current) setRes(out); }, 350); }
    })();
  }, [run]);
  if (!h) return <Screen onBack={nav.pop} title="Verify"><T kind="body">Not found.</T></Screen>;
  const typed = normCode(code);
  const match = typed.length === 16 ? (['in', 'out'] as Which[]).find((w) => phaseOf(h, w)?.head.slice(0, 16).toUpperCase() === typed) : undefined;
  const allOk = !!res && res.length > 0 && res.every((r) => r.ok);
  return (
    <Screen onBack={nav.pop} title="Verify record">
      <View style={{ gap: 18, paddingTop: 8 }}>
        {!res ? (
          <Reveal style={{ alignItems: 'center', gap: 14, paddingVertical: 30 }}>
            <Ring value={prog} size={110} stroke={9} label={`${Math.round(prog * 100)}%`} />
            <T kind="body" color={p.soft}>Re-reading every photo and rebuilding the seal</T>
          </Reveal>
        ) : res.length === 0 ? (
          <T kind="body">Nothing is sealed yet. Seal move-in first, then verify.</T>
        ) : (
          <>
            <Reveal style={{ alignItems: 'center', gap: 10, padding: 22, borderWidth: 2, borderColor: p.ink, backgroundColor: allOk ? p.panel : p.panel }}>
              <Icon name={allOk ? 'shield' : 'close'} size={54} color={allOk ? p.c : p.danger} />
              <T kind="title" color={allOk ? p.c : p.danger} style={{ textAlign: 'center' }}>{allOk ? 'Record is intact' : 'Something was changed'}</T>
              <T kind="body" color={p.soft} style={{ textAlign: 'center' }}>{allOk ? 'Every photo matches what was sealed.' : 'The items below no longer match the sealed record.'}</T>
            </Reveal>
            {res.map((r, i) => (
              <Reveal key={r.w} delay={100 + i * 80} style={{ borderWidth: 2, borderColor: p.ink, backgroundColor: p.panel, padding: 14, gap: 6 }}>
                <T kind="label" color={p.soft}>{r.w === 'in' ? 'Move-in' : 'Move-out'} · sealed {fmtDateTime(phaseOf(h, r.w)!.sealedAt)}</T>
                <T kind="body" color={r.ok ? p.c : p.danger}>{r.ok ? `${r.checked} photos checked, all match` : `${r.problems.length} problem${r.problems.length > 1 ? 's' : ''}`}</T>
                {r.problems.map((x) => <T key={x.id} kind="small">• {x.name}: {x.reason}</T>)}
              </Reveal>
            ))}
          </>
        )}
        <View style={{ gap: 8, marginTop: 6 }}>
          <T kind="label" color={p.soft}>Check a receipt code</T>
          <T kind="small" color={p.soft}>Type the code you sent earlier. It should match the record on this phone.</T>
          <Field label="Receipt code" value={code} onChangeText={(t) => setCode(t.toUpperCase())} placeholder="HV-XXXX-XXXX-XXXX-XXXX" autoCapitalize="none" maxLength={28} />
          {typed.length === 16 ? (
            <T kind="body" color={match ? p.c : p.danger} style={{ fontFamily: fonts.bold }}>
              {match ? `Matches the ${match === 'in' ? 'move-in' : 'move-out'} record (${receiptCode(phaseOf(h, match)!.head)})` : 'This code does not match any sealed record here.'}
            </T>
          ) : null}
        </View>
        <Button label="Run the check again" kind="secondary" icon="swap" onPress={() => setRun((n) => n + 1)} />
      </View>
    </Screen>
  );
}
