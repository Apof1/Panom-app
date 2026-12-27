// Yerel modülün yerine geçen telefon: evdeki karta sorulanları tutar, gerisi sessizce boş döner. expo.js bunu ancak ondan önce yüklendiyse görür.
/**
 * soru: sırayla karta gidenler. cevap: karta giden yola ne denecek; "!yok" gibi bir neden ya da kartın yazısı
 * @type {{ soru: string[], cevap: (path: string, body: string | null, host: string) => string | Promise<string> }}
 */
export const kart = { soru: [], cevap: () => '!yok' };
const yerel = {
  askCard: async (host, port, path, body) => {
    kart.soru.push([`${host}:${port}`, path, ...(body == null ? [] : [body])].join(' '));
    const said = await kart.cevap(path, body, host);
    return said[0] === '!' ? { text: '', why: said.slice(1) } : { text: said, why: '' };
  },
};
globalThis.panomYerel = new Proxy(yerel, { get: (t, k) => t[k] ?? (async () => null) });
