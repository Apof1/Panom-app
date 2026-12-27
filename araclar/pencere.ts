// Cam kenarının duran kareleri, telefon boyunda:  node araclar/calistir.mjs pencere <çıktı klasörü> "ad|2026-12-31T16:25|0.5|cam[|yan],…"
// Uygulamadaki dizilişin aynısı (src/ui/pencere.tsx): gök, bulut katmanları, pus, kanat, duvar. Yatma ve yansıma yoktur.
import sharp from 'sharp';

import { LAYERS, LIFT, cloudsOf, lightAt, mistOf, poseOf, skyOf, wallOf, windowOf, wingOf, wispsOf } from '../src/core/pencere';
import { INITIAL } from '../src/core/store';

const [, , , out, list = ''] = process.argv;
const frames = list.split(',').filter(Boolean);
const png = (xml: string, o = 1) => sharp(Buffer.from(o < 1 ? xml.replace('<svg ', `<svg opacity="${o}" `) : xml), { density: 144 }).png().toBuffer();
/** Şeridin pencereye düşen parçası */
async function strip(xml: string, w: number, h: number, x: number, y: number, win: { w: number; h: number }, o = 1) {
  const [left, top] = [Math.round(-x * 2), Math.round(Math.max(0, -y) * 2)];
  const high = Math.min(Math.round(h * 2) - top, Math.round((win.h - Math.max(0, y)) * 2));
  if (high <= 0 || o <= 0.01) return null;
  return { input: await sharp(await png(xml, o)).extract({ left, top, width: Math.round(win.w * 2), height: high }).toBuffer(), left: 0, top: Math.round(Math.max(0, y) * 2) };
}
(async () => {
  for (const f of frames) {
    const [name, when, at, theme, wide] = f.split('|');
    const now = Date.parse(`${when}:00+03:00`);
    const s = { ...INITIAL, theme };
    const [W, H] = wide ? [853, 384] : [384, 853];
    console.log(name, 'güneş', lightAt(s, now).alt.toFixed(1));
    const win = windowOf(W, H, wide ? 0 : 38, !!wide);
    const span = Math.round(win.w * 1.6);
    const [lift, mist, wisps] = poseOf(Number(at));
    const t = Number(at) * 40 * 60;
    const parts = [];
    for (let i = 0; i < LAYERS.length; i++) {
      const c = cloudsOf(s, now, i, win, span);
      parts.push(await strip(c.xml, c.w, c.h, ((t * LAYERS[i].speed) % span) - span, c.top + lift * LIFT * win.h, win));
    }
    parts.push(await strip(wispsOf(s, now, win, span), 2 * span, win.h, ((t * 30) % span) - span, 0, win, wisps));
    if (mist > 0.01) parts.push({ input: await png(mistOf(s, now, win.w, win.h), mist), left: 0, top: 0 });
    parts.push({ input: await png(wingOf(s, now, win.w, win.h, !!wide)), left: 0, top: 0 });
    const glass = await sharp(await png(skyOf(s, now, win.w, win.h))).composite(parts.filter(x => !!x)).png().toBuffer();
    const left = Math.max(1, Math.ceil((1 - Number(at)) * 40));
    const text = wide
      ? `<text x="${H * 0.14}" y="${H * 0.56}" font-size="${H * 0.36}" font-weight="700" fill="#F3F9FB" font-family="Segoe UI">${left}</text><text x="${H * 0.15}" y="${H * 0.67}" font-size="22" fill="#D4E2E7" font-family="Segoe UI">dk kaldı, Antalya</text>`
      : `<text x="${W / 2}" y="${win.y + win.h + 118}" font-size="100" font-weight="700" fill="#F3F9FB" text-anchor="middle" font-family="Segoe UI">${left}</text><text x="${W / 2}" y="${win.y + win.h + 150}" font-size="17" fill="#D4E2E7" text-anchor="middle" font-family="Segoe UI">dk kaldı, Antalya</text>`;
    await sharp({ create: { width: W * 2, height: H * 2, channels: 4, background: '#000000' } })
      .composite([
        { input: glass, left: Math.round(win.x * 2), top: Math.round(win.y * 2) },
        { input: await png(wallOf(s, now, W, H, win)), left: 0, top: 0 },
        { input: await png(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${text}</svg>`), left: 0, top: 0 },
      ])
      .png()
      .toFile(`${out}/${name}.png`);
  }
  console.log(frames.length, 'kare,', out);
})();
