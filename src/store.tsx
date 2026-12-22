import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Handover } from './core';
import { removeAllPhotos, removePhoto } from './photos';

const KEY = 'handover.v1';
type Ctx = {
  list: Handover[]; ready: boolean; onboarded: boolean; finishOnboarding: () => void;
  get: (id: string) => Handover | undefined;
  add: (h: Handover) => void;
  update: (id: string, fn: (h: Handover) => Handover) => void;
  remove: (id: string) => Promise<void>;
  wipe: () => Promise<void>;
};
const C = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(C);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Handover[]>([]);
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(true);
  const ref = useRef<Handover[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) { const d = JSON.parse(raw); ref.current = d.list || []; setList(ref.current); setOnboarded(!!d.onboarded); }
        else setOnboarded(false);
      } catch { setOnboarded(false); }
      setReady(true);
    })();
  }, []);

  const persist = useCallback((next: Handover[], ob = true) => {
    ref.current = next; setList(next);
    AsyncStorage.setItem(KEY, JSON.stringify({ list: next, onboarded: ob })).catch(() => {});
  }, []);

  const value: Ctx = {
    list, ready, onboarded,
    finishOnboarding: () => { setOnboarded(true); persist(ref.current, true); },
    get: (id) => list.find((h) => h.id === id),
    add: (h) => persist([h, ...ref.current]),
    update: (id, fn) => persist(ref.current.map((h) => (h.id === id ? fn(h) : h))),
    remove: async (id) => {
      const h = ref.current.find((x) => x.id === id);
      persist(ref.current.filter((x) => x.id !== id));
      if (h) for (const it of h.items) { if (it.inn) await removePhoto(it.inn.photo); if (it.out) await removePhoto(it.out.photo); }
    },
    wipe: async () => { await removeAllPhotos(); persist([]); },
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}
