// node araclar/ornek-resim.mjs: vitrindeki örneklerin kapaklarını ve fotoğrafını kartpostallardan keser, src/core/ornek-resim.ts'e yazar.
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';

const [W, H] = [1080, 1440];
/** Kartpostalın bir parçası: sol, üst, genişlik (resmin katı) ve çıkacak boy */
const cut = (card, [x, y, w], [a, b], quality) =>
  sharp(`assets/kart/${card}.webp`).extract({ left: Math.round(x * W), top: Math.round(y * H), width: Math.round(w * W), height: Math.round((w * W * b) / a) }).resize(a, b).jpeg({ quality, mozjpeg: true }).toBuffer();
const PARTS = {
  foto: await cut('claude_kale', [0.12, 0.03, 0.88], [300, 340], 66),
  dizi: await cut('claude_kis', [0.1, 0, 0.8], [210, 300], 64),
  album: await cut('kedi_kale', [0.08, 0.04, 0.84], [220, 220], 64),
  neon: await cut('claude_siber', [0.14, 0.14, 0.72], [150, 150], 60),
  kitap: await cut('claude_kutuphane', [0.1, 0.2, 0.8], [150, 150], 60),
  deniz: await cut('kedi_tekne', [0.12, 0.17, 0.82], [150, 150], 60),
  uzay: await cut('yak_uzay', [0.08, 0.02, 0.9], [150, 150], 60),
};
// Kotlin'deki flowOf'un benzeri: kapağın birkaç renge inmiş, koyulmuş hâli
PARTS.akis = await sharp(await sharp(PARTS.album).resize(4, 4, { fit: 'fill' }).png().toBuffer()).resize(48, 48, { fit: 'fill' }).modulate({ saturation: 1.5, brightness: 0.85 }).jpeg({ quality: 70 }).toBuffer();
writeFileSync('src/core/ornek-resim.ts', `/** araclar/ornek-resim.mjs yazar, elle değiştirme. Base64 JPEG */\nexport const PICTURES = {\n${Object.entries(PARTS).map(([k, b]) => `  ${k}: '${b.toString('base64')}',`).join('\n')}\n};\n`);
console.log(Object.entries(PARTS).map(([k, b]) => `${k} ${(b.length / 1024).toFixed(1)}`).join(', '), 'KB, toplam', (Object.values(PARTS).reduce((s, b) => s + b.length, 0) / 1024).toFixed(0));
if (process.argv[2]) {
  let x = 0;
  const all = await Promise.all(Object.values(PARTS).map(async b => ({ b, m: await sharp(b).metadata() })));
  await sharp({ create: { width: all.reduce((s, { m }) => s + m.width + 8, 0), height: 345, channels: 3, background: '#234' } }).composite(all.map(({ b, m }) => { const left = x; x += m.width + 8; return { input: b, left, top: 0 }; })).png().toFile(process.argv[2]);
}
