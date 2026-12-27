// npm test: karşılamayı yalnızca telefonunda Panom'un hiçbir izi olmayan görür.
// Kayıt süreçte bir kez okunur, o yüzden her durum kendi sürecinde denenir.
import { spawnSync } from 'node:child_process';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { INITIAL, endWelcome, isLoaded, opened, reachWelcome, readState, update } from '../src/core/store';
import { depo } from './sahte/kayit.js';

const KEY = 'panom.state.v1';
const { welcome: _, ...before } = INITIAL;
/** Bu sürümden önceki dolu bir kayıt */
const OLD = JSON.stringify({ ...before, notes: [{ id: 1, text: 'Süt' }], theme: 'kiyi', pet: { ...INITIAL.pet, days: 12 } });
const fail = () => Promise.reject(new Error('okunamadı'));
/** Diskin durumu; sonuç: kayıt okunduktan sonra kim olduğu, "okunmadı" ise sayfa hiçbir şey sormaz */
const CASES: Record<string, [disk: () => void, want: string]> = {
  'kayıt ve başka iz yok: yeni gelen': [() => {}, 'yeni'],
  'başka kitaplığın kaydı Panom’un izi değildir': [() => depo.set('expo.bir.sey', '1'), 'yeni'],
  'dolu kaydı olan: eski kullanıcı': [() => depo.set(KEY, OLD), ''],
  'bomboş da olsa kaydı olan: eski kullanıcı': [() => depo.set(KEY, '{}'), ''],
  'yarım kalmış boş yazı: yeni sayılmaz': [() => depo.set(KEY, ''), ''],
  'asıl kayıt yok ama kapağı duruyor: yeni sayılmaz': [() => depo.set('panom.kapak', '{}'), ''],
  'öteki kayıtlara bakılamadı: yeni sayılmaz': [() => { AsyncStorage.getAllKeys = fail; }, ''],
  'okuma başarısız: yeni sayılmaz': [() => { AsyncStorage.getItem = fail; }, 'okunmadı'],
  'bozuk kayıt: yeni sayılmaz, kayıt yerinde kalır': [() => depo.set(KEY, '{"notes":['), 'okunmadı'],
  'önce okunamayan kayıt sonra okunur: eski kullanıcı': [() => { depo.set(KEY, OLD); const get = AsyncStorage.getItem; let first = true; AsyncStorage.getItem = key => (first ? ((first = false), fail()) : get(key)); }, ''],
  'geç okunan kayıt: eski kullanıcı': [() => { depo.set(KEY, OLD); const get = AsyncStorage.getItem; AsyncStorage.getItem = key => new Promise(done => setTimeout(() => done(get(key)), 300)); }, ''],
  'bir kez sorulan': [() => depo.set(KEY, JSON.stringify({ ...INITIAL, welcome: 'oldu' })), 'oldu'],
  'ikinci sayfada kapatan: yine karşılanır': [() => depo.set(KEY, JSON.stringify({ ...INITIAL, welcome: 'yeni', welcomeAt: 1 })), 'yeni'],
  'kaydı olan, sayfa numarası kalsa da karşılanmaz': [() => depo.set(KEY, JSON.stringify({ ...before, welcomeAt: 2 })), ''],
};

const name = process.argv[3];
if (name) {
  const [disk, want] = CASES[name];
  disk();
  (async () => {
    const disks = JSON.stringify([...depo]);
    const reading = readState().catch(() => null);
    // Okuma bitmeden sayfa yalnızca isLoaded'a ve INITIAL'a bakabilir
    const early = isLoaded() || INITIAL.welcome !== '';
    const s = (await reading) ?? (await readState().catch(() => null));
    const got = isLoaded() && s ? s.welcome : 'okunmadı';
    if (early || got !== want || (got === 'okunmadı' && JSON.stringify([...depo]) !== disks)) process.exitCode = 1;
    if (got !== 'yeni') return;
    // Karşılanmadan önce yazılan kayıt (hava, widget) onu eski kullanıcı yapmaz; sorulunca bir daha sorulmaz
    const after = async (part: object) => { await update(x => ({ ...x, ...part })); return opened(depo.get(KEY), [KEY]).welcome; };
    if ((await after({ month: 1 })) !== 'yeni') process.exitCode = 1;
    // Sayfa açılınca görülmüş sayılmaz: ikinci sayfaya varıp kapatan oraya döner; bitiren ya da geçen bir daha görmez
    const [kept, at] = [name.startsWith('ikinci') ? 1 : 0, async () => opened(depo.get(KEY), [KEY]).welcomeAt];
    if (s!.welcomeAt !== kept || (await at()) !== kept) process.exitCode = 1;
    await update(reachWelcome(2));
    if ((await at()) !== 2 || opened(depo.get(KEY), [KEY]).welcome !== 'yeni') process.exitCode = 1;
    await update(endWelcome);
    if (opened(depo.get(KEY), [KEY]).welcome !== 'oldu' || (await at()) !== 0 || reachWelcome(1)(await readState()).welcomeAt !== 0) process.exitCode = 1;
  })();
} else
  for (const x of Object.keys(CASES)) {
    const pass = !spawnSync(process.execPath, [process.argv[1], 'ilk', x], { stdio: 'inherit' }).status;
    console.log(pass ? 'tamam' : 'HATA', `karşılama: ${x}`);
    if (!pass) process.exitCode = 1;
  }
