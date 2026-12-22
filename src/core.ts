import * as Crypto from 'expo-crypto';
import { readBase64 } from './photos';

export type Which = 'in' | 'out';
export type Status = 'same' | 'new' | 'old';
export type Seal = { photo: string; hash: string; takenAt: string; refTime: string | null; driftMs: number | null; imported: boolean; note: string };
export type Item = { id: string; room: string; name: string; inn?: Seal; out?: Seal; status: Status };
export type Phase = { sealedAt: string; refTime: string | null; driftMs: number | null; head: string; links: { id: string; hash: string }[] };
export type Handover = { id: string; name: string; landlord: string; deposit: string; createdAt: string; items: Item[]; moveIn?: Phase; moveOut?: Phase };

export const sha = (s: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s);
export const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const ROOMS: Record<string, string[]> = {
  Bedroom: ['Walls', 'Ceiling', 'Floor', 'Window', 'Wardrobe'],
  Bathroom: ['Walls and tiles', 'Taps and shower', 'Toilet', 'Sink'],
  Kitchen: ['Counter and sink', 'Cabinets', 'Stove', 'Walls'],
  'Living room': ['Walls', 'Floor', 'Windows', 'Switches'],
  Balcony: ['Floor', 'Railing', 'Door'],
  Entrance: ['Main door and lock', 'Walls'],
};

export function makeItems(rooms: string[]): Item[] {
  return rooms.flatMap((r) => (ROOMS[r] || []).map((n) => ({ id: uid('i'), room: r, name: n, status: 'same' as Status })));
}

export const sealOf = (it: Item, w: Which) => (w === 'in' ? it.inn : it.out);
export const phaseOf = (h: Handover, w: Which) => (w === 'in' ? h.moveIn : h.moveOut);

/* ---------- reference time: an independent clock to compare the phone's clock with ---------- */
export async function referenceTime(): Promise<{ iso: string; driftMs: number } | null> {
  const get = async (url: string, readServerMs: (r: Response) => Promise<number | null>) => {
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 4000);
    try {
      const t0 = Date.now(); const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' }); const server = await readServerMs(r); const t1 = Date.now();
      if (server == null || Number.isNaN(server)) return null;
      return { iso: new Date(server).toISOString(), driftMs: Math.round((t0 + t1) / 2 - server) };
    } catch { return null; } finally { clearTimeout(timer); }
  };
  return (
    (await get('https://www.cloudflare.com/cdn-cgi/trace', async (r) => { const m = /ts=(\d+(?:\.\d+)?)/.exec(await r.text()); return m ? Math.round(parseFloat(m[1]) * 1000) : null; })) ||
    (await get('https://www.google.com/generate_204', async (r) => { const d = r.headers.get('date'); return d ? Date.parse(d) : null; }))
  );
}

/* ---------- the chain: every link depends on the one before it ---------- */
async function linkHash(prev: string, w: Which, it: Item, s: Seal) {
  return sha([prev, w, it.id, it.room, it.name, s.takenAt, s.refTime ?? '', s.hash, s.note, w === 'out' ? it.status : ''].join('|'));
}
export async function buildChain(items: Item[], w: Which) {
  let prev = 'handover-v1'; const links: { id: string; hash: string }[] = [];
  for (const it of items) { const s = sealOf(it, w); if (!s) continue; prev = await linkHash(prev, w, it, s); links.push({ id: it.id, hash: prev }); }
  return { head: prev, links };
}

export async function sealPhase(h: Handover, w: Which): Promise<Phase> {
  const { head, links } = await buildChain(h.items, w);
  const ref = await referenceTime();
  return { sealedAt: new Date().toISOString(), refTime: ref?.iso ?? null, driftMs: ref?.driftMs ?? null, head, links };
}

export type Problem = { id: string; name: string; reason: string };
export async function verifyPhase(h: Handover, w: Which, onStep?: (done: number, total: number) => void): Promise<{ ok: boolean; problems: Problem[]; checked: number }> {
  const ph = phaseOf(h, w); const problems: Problem[] = [];
  const items = h.items.filter((i) => sealOf(i, w));
  if (!ph) return { ok: false, problems: [], checked: 0 };
  let n = 0;
  for (const it of items) {
    const s = sealOf(it, w)!;
    try { if ((await sha(await readBase64(s.photo))) !== s.hash) problems.push({ id: it.id, name: `${it.room}: ${it.name}`, reason: 'The photo file was changed.' }); }
    catch { problems.push({ id: it.id, name: `${it.room}: ${it.name}`, reason: 'The photo file is missing.' }); }
    onStep?.(++n, items.length);
  }
  const { head } = await buildChain(h.items, w);
  if (head !== ph.head) problems.push({ id: 'chain', name: 'Whole record', reason: 'The details no longer match the sealed record.' });
  return { ok: problems.length === 0, problems, checked: items.length };
}

/* ---------- receipt code: short and easy to send in any chat ---------- */
export const receiptCode = (head: string) => 'HV-' + head.slice(0, 16).toUpperCase().match(/.{4}/g)!.join('-');
export const normCode = (s: string) => s.toUpperCase().replace(/[^A-F0-9]/g, '').slice(0, 16);

export const clockWarning = (driftMs: number | null) => (driftMs != null && Math.abs(driftMs) > 120000 ? `The phone clock was ${Math.round(Math.abs(driftMs) / 60000)} minutes ${driftMs > 0 ? 'ahead' : 'behind'}.` : null);

export const fmtDateTime = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const counts = (h: Handover, w: Which) => ({ done: h.items.filter((i) => sealOf(i, w)).length, total: h.items.length });
