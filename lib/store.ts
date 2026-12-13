'use client';
import { useCallback, useEffect, useState } from 'react';

export type Status = 'viva' | 'aguardando' | 'pausada' | 'banida';
export type Account = { id: string; user: string; fornecedor: string; leva: string; status: Status; createdAt: number; bannedAt?: number };
export type LinkCfg = { text: string; url: string; x: number; y: number; scale: number };
export type Post = { id: string; type: 'reel' | 'story'; mediaId: string; mediaName: string; caption: string; accountId: string; at: number; status: 'agendado' | 'publicado' | 'erro'; link?: LinkCfg; views?: number; igMediaId?: string; viewsUpdatedAt?: number };
export type Media = { id: string; name: string; kind: 'video' | 'image'; blob: Blob; added: number };

export function useLocal<T>(key: string, init: T) {
  const [v, setV] = useState<T>(init);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { const s = localStorage.getItem(key); if (s) setV(JSON.parse(s)); } catch {}
    setReady(true);
  }, [key]);
  const set = useCallback((f: T | ((p: T) => T)) => setV((p) => {
    const n = typeof f === 'function' ? (f as (p: T) => T)(p) : f;
    try { localStorage.setItem(key, JSON.stringify(n)); } catch {}
    return n;
  }), [key]);
  return [v, set, ready] as const;
}

const open = () => new Promise<IDBDatabase>((res, rej) => {
  const r = indexedDB.open('biblioteca', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('m', { keyPath: 'id' });
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
export async function mediaAll(): Promise<Media[]> {
  const db = await open();
  return new Promise((res) => { const q = db.transaction('m').objectStore('m').getAll(); q.onsuccess = () => res(q.result as Media[]); });
}
export async function mediaPut(m: Media) {
  const db = await open();
  return new Promise<void>((res) => { const t = db.transaction('m', 'readwrite'); t.objectStore('m').put(m); t.oncomplete = () => res(); });
}
export async function mediaDel(id: string) {
  const db = await open();
  return new Promise<void>((res) => { const t = db.transaction('m', 'readwrite'); t.objectStore('m').delete(id); t.oncomplete = () => res(); });
}

export const median = (a: number[]) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
export const fmtDur = (ms: number) => { const h = ms / 36e5; return h < 48 ? `${h.toFixed(1).replace('.', ',')} h` : `${(h / 24).toFixed(1).replace('.', ',')} d`; };
export const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
export const toLocalInput = (ms: number) => { const d = new Date(ms - new Date(ms).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
export const uid = () => crypto.randomUUID();

export function demo(): Account[] {
  const now = Date.now(); const out: Account[] = [];
  const mk = (forn: string, leva: string, vivas: number, aguard: number, ban: number) => {
    const base = now - Math.random() * 20 * 864e5;
    for (let i = 0; i < vivas + aguard + ban; i++) {
      const createdAt = base + i * 6e4; const st: Status = i < vivas ? 'viva' : i < vivas + aguard ? 'aguardando' : 'banida';
      out.push({ id: uid(), user: `${forn.replace(/\W+/g, '')}_${i + 1}`, fornecedor: forn, leva, status: st, createdAt, bannedAt: st === 'banida' ? createdAt + (1 + Math.random() * 40) * 36e5 : undefined });
    }
  };
  mk('arthur + ruiva', 'arthur_arthur_ruiva', 1, 0, 6);
  mk('jeni + cmuadinha', 'arthur_jenicumadinha', 2, 6, 73);
  mk('vzds + vzds', 'arthur_modelo_vzd', 0, 7, 26);
  return out;
}
