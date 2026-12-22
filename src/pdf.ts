import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Handover, Seal, fmtDateTime, phaseOf, receiptCode } from './core';
import { readBase64 } from './photos';
import { statusLabel } from './components/extra';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export async function makeReport(h: Handover) {
  const img = async (s?: Seal) => (s ? `<img src="data:image/jpeg;base64,${await readBase64(s.photo)}"><div class="m">${esc(fmtDateTime(s.takenAt))}${s.imported ? ' · imported' : ''}<br>${s.hash.slice(0, 16)}…</div>` : '<div class="none">No photo</div>');
  const ph = (w: 'in' | 'out') => { const p = phaseOf(h, w); return p ? `${receiptCode(p.head)} · sealed ${esc(fmtDateTime(p.sealedAt))}${p.refTime ? ' · online clock checked' : ' · phone clock only'}` : 'Not sealed'; };
  const rooms = [...new Set(h.items.map((i) => i.room))];
  let body = '';
  for (const r of rooms) {
    body += `<h2>${esc(r)}</h2>`;
    for (const it of h.items.filter((i) => i.room === r)) {
      body += `<div class="row"><h3>${esc(it.name)}${it.out ? ` <span class="tag ${it.status}">${statusLabel[it.status]}</span>` : ''}</h3><div class="pair"><div>${await img(it.inn)}${it.inn?.note ? `<p>${esc(it.inn.note)}</p>` : ''}</div><div>${await img(it.out)}${it.out?.note ? `<p>${esc(it.out.note)}</p>` : ''}</div></div></div>`;
    }
  }
  const html = `<html><head><meta charset="utf-8"><style>
    body{font-family:Helvetica,Arial,sans-serif;color:#101B30;padding:24px;font-size:12px}
    h1{font-size:24px;margin:0 0 4px}h2{margin:26px 0 8px;font-size:16px;border-bottom:2px solid #101B30;padding-bottom:4px}h3{font-size:13px;margin:0 0 6px}
    .meta p{margin:2px 0}.row{page-break-inside:avoid;margin-bottom:14px}.pair{display:flex;gap:12px}.pair>div{flex:1}
    img{width:100%;border:1px solid #101B30}.m{font-family:monospace;font-size:9px;color:#4F5D77;margin-top:3px}.none{border:1px dashed #999;padding:30px;text-align:center;color:#777}
    .tag{font-size:10px;padding:2px 6px;color:#fff;background:#16875A}.tag.new{background:#D7263D}.tag.old{background:#4F5D77}
    .note{margin-top:20px;font-size:10px;color:#4F5D77}</style></head><body>
    <h1>Handover report</h1><div class="meta"><p><b>${esc(h.name)}</b></p>${h.landlord ? `<p>Landlord: ${esc(h.landlord)}</p>` : ''}${h.deposit ? `<p>Deposit: ₹${Number(h.deposit).toLocaleString('en-IN')}</p>` : ''}
    <p>Move-in record: ${ph('in')}</p><p>Move-out record: ${ph('out')}</p></div>
    <p class="note">Left: move-in photos. Right: move-out photos. The receipt codes change if any photo or note in a record is changed after sealing.</p>${body}</body></html>`;
  if (Platform.OS === 'web') { await Print.printAsync({ html }); return; }
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Handover report', UTI: 'com.adobe.pdf' });
}
