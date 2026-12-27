import { SERVER } from './posta';
import { dayKey, readState, update, type Release, type State, within } from './store';
import { HOUR, send } from './weather';

/** 1.10.0, 1.9.2'den yenidir */
export function newer(a: string, b: string): boolean {
  const [x, y] = [a, b].map(v => v.split('.').map(Number));
  const i = x.findIndex((v, k) => v !== y[k]);
  return i >= 0 && x[i] > y[i];
}
/** Sunucunun cevabı (sunucu/surum.json). Biçimi bozuksa null: adresi tarayıcıda açılır */
export function readRelease(raw: unknown): Release | null {
  const { version, name, url, until } = (raw ?? {}) as Record<string, unknown>;
  const fits = (v: unknown, form: RegExp): v is string => typeof v === 'string' && form.test(v);
  return fits(version, /^\d+\.\d+\.\d+$/) && fits(name, /^\p{L}{1,20}$/u) && fits(url, /^https:\/\/expo\.dev\/artifacts\/eas\/[\w.-]+\.apk$/) && fits(until, /^\d{4}-\d{2}-\d{2}$/) ? { version, name, url, until } : null;
}
/** Kurulu olandan (mine) yeni ve indirilebilen sürüm. shortcut: Expo'nun bağlantısı iki hafta açık kalır, sonra uyarı susar; kaçıran olursa APK'yı kalıcı bir yere koy */
export const offered = (s: State, mine: string | undefined, now: number): Release | null => {
  const { last } = s.release;
  return last && mine && newer(last.version, mine) && last.until >= dayKey(now) ? last : null;
};
/** Yarım günde bir bakar; kim olduğunu söylemez */
export async function checkRelease(now = Date.now()): Promise<void> {
  if (within((await readState()).release.got, 12 * HOUR, now)) return;
  const r = await send(`${SERVER}/surum`);
  if (!r.ok) return;
  const last = readRelease(await r.json());
  await update(s => ({ ...s, release: { ...s.release, last: last ?? s.release.last, got: now } }));
}
