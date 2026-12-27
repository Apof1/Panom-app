import * as Crypto from 'expo-crypto';
import nacl from 'tweetnacl';

// İkimiz'in kilidi: iki telefonun arasındaki her şey burada kapanır ve açılır, sunucu yalnızca kapalı zarf görür.
// Hazır kitaplık (tweetnacl): X25519 ile ortak anahtar, XSalsa20-Poly1305 ile zarf. Rastgelelik telefonun güvenli üretecinden.
nacl.setPRNG((out, n) => out.set(Crypto.getRandomBytes(n)));

const URL64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function encode(data: Uint8Array): string {
  let out = '';
  for (let i = 0; i < data.length; i += 3) {
    const v = (data[i] << 16) | ((data[i + 1] ?? 0) << 8) | (data[i + 2] ?? 0);
    const left = data.length - i;
    out += URL64[v >> 18] + URL64[(v >> 12) & 63] + (left > 1 ? URL64[(v >> 6) & 63] : '') + (left > 2 ? URL64[v & 63] : '');
  }
  return out;
}
export function decode(raw: string): Uint8Array {
  const out = new Uint8Array(Math.floor((raw.length * 3) / 4));
  let [bits, have, at] = [0, 0, 0];
  for (const c of raw) {
    bits = ((bits << 6) | URL64.indexOf(c)) & 0xffff;
    have += 6;
    if (have >= 8) out[at++] = (bits >> (have -= 8)) & 255;
  }
  return out;
}

export type Keys = { pub: string; sec: string };
export const newKeys = (): Keys => {
  const k = nacl.box.keyPair();
  return { pub: encode(k.publicKey), sec: encode(k.secretKey) };
};
/** Sunucuya kim olduğunu gösteren rastgele anahtar; şifrelemeyle ilgisi yoktur */
export const newToken = () => encode(nacl.randomBytes(32));
export const newId = () => encode(nacl.randomBytes(9));
/** İki telefonun, sunucuya hiç söylemeden ayrı ayrı bulduğu ortak anahtar */
export const shared = (theirs: string, mine: string) => encode(nacl.box.before(decode(theirs), decode(mine)));

const ascii = (text: string) => Uint8Array.from(text, c => c.charCodeAt(0));
/** Boyu 512'nin katına tamamlanır: "Aklımdasın" ile kısa not dışarıdan ayırt edilmez */
export function seal(data: object, key: string): string {
  const plain = JSON.stringify(data).replace(/[\u0080-\uffff]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
  const shut = nacl.secretbox(ascii(plain.padEnd(Math.ceil((plain.length + 1) / 512) * 512)), nonce, decode(key));
  const out = new Uint8Array(nonce.length + shut.length);
  out.set(nonce);
  out.set(shut, nonce.length);
  return encode(out);
}
/** Anahtar yanlışsa ya da zarfla oynanmışsa null */
export function open(raw: string, key: string): Record<string, unknown> | null {
  const data = decode(raw);
  const plain = data.length > nacl.secretbox.nonceLength ? nacl.secretbox.open(data.subarray(nacl.secretbox.nonceLength), data.subarray(0, nacl.secretbox.nonceLength), decode(key)) : null;
  if (!plain) return null;
  let text = '';
  for (let i = 0; i < plain.length; i += 4096) text += String.fromCharCode(...plain.subarray(i, i + 4096));
  try {
    const found: unknown = JSON.parse(text);
    return found && typeof found === 'object' ? (found as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** 0-O, 1-I-L karışmasın diye bu harfler yok */
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
/** Davet kodu: ilk sekizi sunucudaki yeri, kalan on altısı (80 bit) yalnızca iki telefonun bildiği sır */
export const newCode = () => Array.from(nacl.randomBytes(24), b => LETTERS[b & 31]).join('');
export const showCode = (code: string) => code.match(/.{1,4}/g)!.join('-');
/** Kodu, bağlantıyı ya da mesajın tamamını okur; eksik ya da yanlışsa null */
export function readCode(raw: string): string | null {
  const found = (text: string) => text.toUpperCase().match(/(?:[0-9A-Z]{4}-?){6}/g)?.pop();
  const code = (found(raw) ?? found(raw.replace(/\s/g, '')) ?? '').replace(/-/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return code && [...code].every(c => LETTERS.includes(c)) ? code : null;
}
export const placeOf = (code: string) => code.slice(0, 8);
/** Davet zarfının anahtarı sırdan çıkar; sunucu yalnızca kodun yerini görür */
export const keyOf = (code: string) => encode(nacl.hash(ascii(`panom-davet:${code}`)).subarray(0, nacl.secretbox.keyLength));
