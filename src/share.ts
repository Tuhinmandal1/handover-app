import { Share } from 'react-native';
import { Handover, Which, fmtDateTime, phaseOf, receiptCode } from './core';

export async function shareReceipt(h: Handover, w: Which) {
  const ph = phaseOf(h, w); if (!ph) return;
  const message = `Handover receipt for ${h.name}\n${w === 'in' ? 'Move-in' : 'Move-out'} record sealed ${fmtDateTime(ph.sealedAt)}\nCode: ${receiptCode(ph.head)}\n\nThis code changes if any photo or note in the record is changed.`;
  try { await Share.share({ message }); } catch { /* the user closed the share sheet */ }
}
