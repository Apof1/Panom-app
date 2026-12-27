// node araclar/simge.mjs: uygulama simgesini ve açılış ekranını araclar/cikti/pet/simge.png'den yeniden yapar. Sonra yeni APK gerekir.
import sharp from 'sharp';

const ART = 'araclar/cikti/pet/simge.png';
const N = 1024;
/** Uyarlanan simgede ekranda görünen kısım 108 birimin 72'sidir */
const SEEN = Math.round((N * 72) / 108);
const svg = body => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" viewBox="0 0 ${N} ${N}">${body}</svg>`);
const art = size => sharp(ART).trim().resize(size, size, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
const place = async (size, dy = 0) => {
  const { data, info } = await art(size);
  return { input: data, left: Math.round((N - info.width) / 2), top: Math.round((N - info.height) / 2 + dy) };
};
/** Çocuğun ve kartın altına yumuşak gölge */
const shadow = async ({ input, left, top }, drop) => {
  const { width, height } = await sharp(input).metadata();
  const alpha = await sharp(input).ensureAlpha().extractChannel(3).linear(0.45, 0).toBuffer();
  const dark = await sharp({ create: { width, height, channels: 3, background: '#06231E' } }).joinChannel(alpha).png().toBuffer();
  const sheet = await sharp({ create: { width: N, height: N, channels: 4, background: '#00000000' } }).composite([{ input: dark, left, top: top + drop }]).png().toBuffer();
  return { input: await sharp(sheet).blur(drop).png().toBuffer(), left: 0, top: 0 };
};
const ground = svg(`<defs>
  <linearGradient id="g" x1="0.15" y1="0" x2="0.85" y2="1"><stop offset="0" stop-color="#7CC4AF"/><stop offset="0.5" stop-color="#2F7F6D"/><stop offset="1" stop-color="#0F3B34"/></linearGradient>
  <radialGradient id="l" cx="0.5" cy="0.4" r="0.36"><stop offset="0" stop-color="#E9FFF2" stop-opacity="0.55"/><stop offset="1" stop-color="#E9FFF2" stop-opacity="0"/></radialGradient>
</defs><rect width="${N}" height="${N}" fill="url(#g)"/><rect width="${N}" height="${N}" fill="url(#l)"/>`);
const clear = { create: { width: N, height: N, channels: 4, background: '#00000000' } };

const front = await place(Math.round(SEEN * 0.89), 2);
await sharp(clear).composite([await shadow(front, 14), front]).png({ compressionLevel: 9 }).toFile('assets/android-icon-foreground.png');
await sharp(ground).png({ compressionLevel: 9 }).toFile('assets/android-icon-background.png');
const whole = await place(Math.round(N * 0.89), 3);
// Uyarlanmayan yerler için tek parça: zemin görünen kısmı kadar büyütülür
const seen = await sharp(await sharp(ground).extract({ left: (N - SEEN) >> 1, top: (N - SEEN) >> 1, width: SEEN, height: SEEN }).toBuffer()).resize(N, N).toBuffer();
await sharp(seen).composite([await shadow(whole, 20), whole]).flatten().png({ compressionLevel: 9 }).toFile('assets/icon.png');
// Açılışta Android resmi 192 dp'lik bir daireyle keser. Bu boy ve kaydırmayla resmi çevreleyen daire tam o daire olur,
// kartın köşeleri kesilmez; app.json'daki imageWidth o yüzden 192'yi geçmemeli
const splash = await place(Math.round(N * 0.845), -Math.round(N * 0.072));
await sharp(clear).composite([splash]).png({ compressionLevel: 9 }).toFile('assets/acilis.png');

// Tek renkli simge: Android duvar kâğıdının rengine boyar. Aynı kompozisyonun yalın çizimi, 420 birimlik kareden
const k = SEEN / 420;
const face = 'M140 168C158 160 186 146 206 126C222 144 262 160 292 166C294 206 266 228 216 228C168 228 138 206 140 168Z';
await sharp(svg(`<defs><mask id="m"><rect width="420" height="420" fill="#fff"/><path d="${face}" fill="#000"/><circle cx="142" cy="102" r="25" fill="#000"/></mask>
  <mask id="c"><rect width="420" height="420" fill="#fff"/><circle cx="142" cy="312" r="46" fill="#000"/><path d="M248 316L276 342L332 284" fill="none" stroke="#000" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/></mask></defs>
  <g transform="translate(${(N - SEEN) / 2} ${(N - SEEN) / 2}) scale(${k})" fill="#fff">
  <path mask="url(#m)" d="M98 226C80 214 82 186 100 164C94 82 146 28 218 28C290 28 342 82 336 164C354 186 356 214 338 226Z"/>
  ${[0, 45, 90, 135].map(a => `<path d="M142 84L142 120" stroke="#fff" stroke-width="8" stroke-linecap="round" transform="rotate(${a} 142 102)"/>`).join('')}
  <g fill="none" stroke="#fff" stroke-width="7"><circle cx="180" cy="184" r="25"/><circle cx="252" cy="184" r="25"/><path d="M205 180Q216 174 227 180"/></g>
  <circle cx="180" cy="185" r="9"/><circle cx="252" cy="185" r="9"/>
  <rect mask="url(#c)" x="48" y="236" width="344" height="156" rx="34"/></g>`)).png({ compressionLevel: 9 }).toFile('assets/android-icon-monochrome.png');
