import { Platform } from 'react-native';
import * as FS from 'expo-file-system/legacy';
import * as IM from 'expo-image-manipulator';

// Photos live in the app's private folder. On web (only used for testing) they stay as data URIs.
const WEB = Platform.OS === 'web';
const dir = () => `${FS.documentDirectory}handover/`;
const strip = (s: string) => s.replace(/^data:image\/\w+;base64,/, '');

/** Shrinks the picture, stores it and returns its reference and base64 (the bytes that get hashed). */
export async function savePhoto(srcUri: string): Promise<{ ref: string; base64: string }> {
  const m = await IM.manipulateAsync(srcUri, [{ resize: { width: 1280 } }], { compress: 0.7, format: IM.SaveFormat.JPEG, base64: true });
  const b64 = strip(m.base64 || '');
  if (!b64) throw new Error('Could not read that photo.');
  if (WEB) return { ref: 'data:image/jpeg;base64,' + b64, base64: b64 };
  await FS.makeDirectoryAsync(dir(), { intermediates: true }).catch(() => {});
  const name = `p_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
  await FS.writeAsStringAsync(dir() + name, b64, { encoding: FS.EncodingType.Base64 });
  return { ref: name, base64: b64 };
}

export const photoUri = (ref: string) => (ref.startsWith('data:') ? ref : dir() + ref);

export async function readBase64(ref: string): Promise<string> {
  if (ref.startsWith('data:')) return strip(ref);
  return FS.readAsStringAsync(dir() + ref, { encoding: FS.EncodingType.Base64 });
}

export async function removePhoto(ref: string) {
  if (!ref.startsWith('data:')) await FS.deleteAsync(dir() + ref, { idempotent: true }).catch(() => {});
}

export async function removeAllPhotos() {
  if (!WEB) await FS.deleteAsync(dir(), { idempotent: true }).catch(() => {});
}
