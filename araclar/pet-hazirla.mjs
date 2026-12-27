// node araclar/pet-hazirla.mjs: araclar/cikti/pet/ içindeki ham resimleri uygulamaya girecek hâle getirir (assets/pet/*.webp)
// ve src/core/pet-art.ts listesini yazar. Göz kırpan kare, ayakta duran resmin üstüne yalnızca göz bölgesi alınarak kurulur: gerisi kıpırdamaz.
// Bütün ham resimler bu klasörde olmalıdır: eskileri siler, baştan kurar.
// node araclar/pet-hazirla.mjs esyalar-ruya: yalnız adında bu geçen tabloları keser ve listeye ekler, ötekilere dokunmaz.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

import { SHEETS, idOf } from './esya.mjs';

const [RAW, OUT] = ['araclar/cikti/pet', 'assets/pet'];
const [W, H] = [560, 700];
/** Gözlerin yeri: sol, üst, sağ, alt; resmin katı */
const EYES = { claude: [0.29, 0.235, 0.71, 0.39], kedi: [0.24, 0.29, 0.76, 0.44], yak: [0.2, 0.28, 0.68, 0.45] };

const [CARDS, LIST] = ['assets/kart', 'src/core/pet-art.ts'];
const only = process.argv.slice(2);
/** Baştan kurarken bakılanlar; yalnız tablo kesilirken hiçbiri */
const raws = only.length ? [] : readdirSync(RAW).sort();
if (!only.length) {
  // Ham resimler depoda değildir: başka bir çalışma klasöründe silip yerine koyacak bir şey bulamazdı
  const lost = existsSync(CARDS) ? readdirSync(CARDS).filter(f => !raws.includes(`ani-${f.slice(0, -5).replaceAll('_', '-')}.png`)) : [];
  if (lost.length) throw new Error(`Ham resimler bu klasörde eksik (${lost.length} kartpostalınki yok), hiçbir şey silinmedi`);
  rmSync(OUT, { recursive: true, force: true });
}
mkdirSync(OUT, { recursive: true });
/** Araçlar ve boş köşeler karedir */
const fit = f => sharp(f).ensureAlpha().resize(W, /[/](arac|ev)-/.test(f) ? W : H, { fit: 'fill' });
const names = [];
for (const file of raws.filter(f => f.endsWith('.png') && !/^(ani|oda|esyalar|katman|ham)-/.test(f))) {
  const name = file.slice(0, -4);
  let picture = fit(`${RAW}/${file}`);
  if (name.endsWith('-kirp')) {
    const [l, t, r, b] = EYES[name.split('-')[0]];
    const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><filter id="f"><feGaussianBlur stdDeviation="7"/></filter></defs><rect x="${l * W}" y="${t * H}" width="${(r - l) * W}" height="${(b - t) * H}" rx="40" fill="#fff" filter="url(#f)"/></svg>`);
    const eyes = await picture.composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
    picture = fit(`${RAW}/${name.slice(0, -5)}.png`).composite([{ input: eyes }]);
  }
  const id = name.replaceAll('-', '_');
  await picture.webp({ quality: 82, alphaQuality: 88, effort: 6 }).toFile(`${OUT}/${id}.webp`);
  names.push(id);
}
// Kukla katmanları: her parça kendi dolu alanına kırpılır, yeri (sol, üst, en, boy; resmin katı) pet-art.ts içine yazılır.
// Kirpan baş, baş katmanının üstüne yalnızca göz bölgesi alınarak kurulur ve onunla aynı yerden kırpılır
const cuts = {};
/** Eteğin ucu: bacak katmanı varsa gövde buradan aşağısını bırakır, bacaklar eteğin altında kalçadan döner */
const HEM = { 'claude-hirka': 0.797, 'claude-kis': 0.812 };
/** Kedinin patisi papyonun altından başlar: omzu papyonu örtmesin */
const TOP = { 'kedi-pati': 0.635 };
/** Claude'un gövde katmanında baş da durur: bu yol (resmin katı) silinir. Omuz çizgisini izler, kışlıkta örgüyü de alır: üstünde kalan saç uçları eğilen başın yanında havada duruyordu */
const FACE = {
  'claude-hirka': 'M0 0H1V.5H.62V.481L.61 .4755 .6 .4715 .59 .4675 .57 .461 .55 .455H.45L.43 .4595 .41 .466 .4 .47 .39 .4745 .38 .481V.5H0Z',
  'claude-kis': 'M0 0H1V.6H.624L.614 .485 .613 .474 .606 .46 .6 .4385 .58 .443 .54 .4515 .52 .4555 .5 .457 .475 .4555 .44 .4475 .4 .4375 .393 .437 .39 .455 .375 .463H0Z',
  'claude-pijama': 'M0 0H1V.465H.595V.455H.405V.465H0Z',
};
FACE['claude-topuz'] = FACE['claude-pijama'];
/** Gövde katmanının arkasına asıl resimden konan yer (sol, üst, sağ, alt): kedinin çenesiyle papyonu arasında zemin görünmesin */
const UNDER = { kedi: [0.3, 0.5, 0.7, 0.64] };
for (const file of raws.filter(f => /^katman-.*[.]png$/.test(f) && !f.endsWith('-kirp.png'))) {
  const name = file.slice(0, -4);
  // katman-<pet>[-<kıyafet>]-<parça>; parça adında da tire olabilir (bacak-on)
  const [, who, part] = name.match(/^katman-((?:claude-[a-z]+)|yak|kedi)-(.+)$/);
  const pair = part.startsWith('bacak');
  // Pijamanın bacak resmi şortuyla geldi: kullanılmaz
  if (part === 'bacak' && !HEM[who]) continue;
  const face = part === 'govde' && FACE[who] ? [{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 1 1" preserveAspectRatio="none"><path d="${FACE[who]}"/></svg>`), blend: 'dest-out' }] : [];
  const { data } = await fit(`${RAW}/${file}`).composite(face).raw().toBuffer({ resolveWithObject: true });
  if (part === 'govde' && HEM[who] && existsSync(`${RAW}/katman-${who}-bacak.png`)) data.fill(0, Math.round(HEM[who] * H) * W * 4);
  if (TOP[`${who}-${part}`]) data.fill(0, 0, Math.round(TOP[`${who}-${part}`] * H) * W * 4);
  if (part === 'govde' && UNDER[who]) {
    const [x0, y0, x1, y1] = UNDER[who];
    const { data: base } = await fit(`${RAW}/${who}-dur.png`).raw().toBuffer({ resolveWithObject: true });
    for (let y = Math.round(y0 * H); y < y1 * H; y++)
      for (let x = Math.round(x0 * W); x < x1 * W; x++) {
        const i = (y * W + x) * 4;
        const [a, b] = [data[i + 3] / 255, base[i + 3] / 255];
        const out = a + b * (1 - a);
        if (!out) continue;
        for (let c = 0; c < 3; c++) data[i + c] = Math.round((data[i + c] * a + base[i + c] * b * (1 - a)) / out);
        data[i + 3] = Math.round(out * 255);
      }
  }
  const whole = () => sharp(data, { raw: { width: W, height: H, channels: 4 } });
  const save = (picture, box, as) => picture.extract(box).webp({ quality: 82, alphaQuality: 88, effort: 6 }).toFile(`${OUT}/${as}.webp`).then(() => names.push(as));
  /** x0 ile x1 arasındaki dolu alan, iki piksel payla */
  const boxOf = (x0, x1) => {
    let [l, t, r, b] = [W, H, 0, 0];
    for (let y = 0; y < H; y++) for (let x = x0; x < x1; x++) if (data[(y * W + x) * 4 + 3] > 8) [l, t, r, b] = [Math.min(l, x), Math.min(t, y), Math.max(r, x), Math.max(b, y)];
    const [left, top] = [Math.max(x0, l - 2), Math.max(0, t - 2)];
    return { left, top, width: Math.min(x1, r + 3) - left, height: Math.min(H, b + 3) - top };
  };
  const id = name.replaceAll('-', '_');
  // Bacak resmi iki bacaktır: aralarındaki boş sütundan ikiye ayrılır
  const all = boxOf(0, W);
  const empty = x => { for (let y = 0; y < H; y++) if (data[(y * W + x) * 4 + 3] > 8) return false; return true; };
  const mid = Math.round(all.left + all.width / 2);
  let gap = mid;
  for (let d = 0; pair && d < all.width / 2; d++) if (empty(mid + d) || empty(mid - d)) { gap = empty(mid + d) ? mid + d : mid - d; break; }
  const pieces = pair ? [[`${id}_sol`, boxOf(0, gap)], [`${id}_sag`, boxOf(gap, W)]] : [[id, all]];
  for (const [as, box] of pieces) {
    await save(whole(), box, as);
    cuts[as] = [box.left / W, box.top / H, box.width / W, box.height / H];
  }
  const box = pieces[0][1];
  if (existsSync(`${RAW}/${name}-kirp.png`)) {
    const [el, et, er, eb] = EYES[name.split('-')[1]];
    const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><filter id="f"><feGaussianBlur stdDeviation="7"/></filter></defs><rect x="${el * W}" y="${et * H}" width="${(er - el) * W}" height="${(eb - et) * H}" rx="40" fill="#fff" filter="url(#f)"/></svg>`);
    const eyes = await fit(`${RAW}/${name}-kirp.png`).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
    await save(sharp(await fit(`${RAW}/${file}`).composite([{ input: eyes }]).png().toBuffer()), box, `${id}_kirp`);
  }
}
names.sort();
// Petin odası: gündüzü ve gecesi
for (const file of raws.filter(f => /^oda-.*\.png$/.test(f))) {
  const id = file.slice(0, -4).replaceAll('-', '_');
  await sharp(`${RAW}/${file}`).resize(1600, 900, { fit: 'cover' }).webp({ quality: 80, effort: 6, smartSubsample: true }).toFile(`${OUT}/${id}.webp`);
  names.push(id);
}
// Odadaki ve rüyadaki eşyalar: tablodan kesilir. Odadaki karenin altına basar, rüyadaki ortasındadır
const SIDE = 320;
for (const { name, parts } of SHEETS.filter(x => !only.length || only.some(o => x.name.includes(o)))) {
  const file = `${RAW}/${name}.png`;
  if (!existsSync(file)) continue;
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (const [i, [kind, place]] of parts.entries()) {
    // Kendi çeyreğindeki en dıştaki dolu noktalar
    const [x0, y0] = [(i % 2) * (info.width >> 1), (i >> 1) * (info.height >> 1)];
    let [l, t, r, b] = [Infinity, Infinity, -1, -1];
    for (let y = y0; y < y0 + (info.height >> 1); y++) for (let x = x0; x < x0 + (info.width >> 1); x++) if (data[(y * info.width + x) * 4 + 3] > 40) [l, t, r, b] = [Math.min(l, x), Math.min(t, y), Math.max(r, x), Math.max(b, y)];
    if (r < 0) throw new Error(`${name}: ${kind} ${place} boş`);
    // Kenara değen eşya komşusunun çeyreğine taşmış olabilir
    if (l === x0 || t === y0 || r === x0 + (info.width >> 1) - 1 || b === y0 + (info.height >> 1) - 1) console.log('BAK', name, kind, place, 'çeyreğinin kenarına değiyor');
    const id = idOf([kind, place]);
    const cut = await sharp(file).ensureAlpha().extract({ left: l, top: t, width: r - l + 1, height: b - t + 1 }).resize(SIDE - 8, SIDE - 8, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
    await sharp({ create: { width: SIDE, height: SIDE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: cut.data, left: Math.round((SIDE - cut.info.width) / 2), top: Math.round((SIDE - cut.info.height) / (kind === 'ruya' ? 2 : 1)) }]).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(`${OUT}/${id}.webp`);
    names.push(id);
  }
}
const line = n => `  ${n}: require('../../assets/pet/${n}.webp'),`;
if (only.length) {
  const old = readFileSync(LIST, 'utf8');
  const fresh = names.filter(n => !old.includes(line(n)));
  if (fresh.length) writeFileSync(LIST, old.replace('\n};\n', `\n${fresh.map(line).join('\n')}\n};\n`));
  console.log(names.length, 'resim kesildi,', fresh.length, 'yeni:', names.join(' '));
  process.exit(0);
}
writeFileSync(LIST, `/** araclar/pet-hazirla.mjs yazar, elle değiştirme */\nexport const ART: Record<string, number> = {\n${names.map(line).join('\n')}\n};\n/** Kukla katmanlarının resimdeki yeri: sol, üst, en, boy; resmin katı */\nexport const CUT: Record<string, number[]> = {\n${Object.entries(cuts).map(([n, c]) => `  ${n}: [${c.map(x => +x.toFixed(4)).join(', ')}],`).join('\n')}\n};\n`);

// Gezi kartpostalları: ani-*.png
rmSync(CARDS, { recursive: true, force: true });
mkdirSync(CARDS, { recursive: true });
const cards = raws.filter(f => f.startsWith('ani-') && f.endsWith('.png')).map(f => [f.slice(4, -4).replaceAll('-', '_'), `${RAW}/${f}`]);
for (const [id, file] of cards) await sharp(file).resize(1080, 1440, { fit: 'cover' }).webp({ quality: 82, effort: 6, smartSubsample: true }).toFile(`${CARDS}/${id}.webp`);
writeFileSync('src/core/cards.ts', `/** araclar/pet-hazirla.mjs yazar, elle değiştirme */\nexport const CARDS: Record<string, number> = {\n${cards.map(([id]) => `  ${id}: require('../../assets/kart/${id}.webp'),`).join('\n')}\n};\n`);
console.log(cards.length, 'kartpostal', (cards.reduce((s, [id]) => s + statSync(`${CARDS}/${id}.webp`).size, 0) / 1048576).toFixed(1), 'MB');
const size = names.reduce((s, n) => s + statSync(`${OUT}/${n}.webp`).size, 0);
console.log(names.length, 'resim', (size / 1048576).toFixed(1), 'MB');
