// Bugün'ün tepesindeki pet önümüzdeki dakikalarda ne zaman el sallar, ne zaman yürür: huyu yalnız saatten hesaplandığı için önceden bilinir.
// node araclar/pet-saati.mjs [claude|yak|kedi] [telefonun saati bilgisayardan kaç ms ileride]
// Fark: adb shell date +%s%3N ile bilgisayarın saati. O ana denk gelen kısa bir screenrecord yeter, beklemek gerekmez.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const [kind = 'claude', ahead = '0'] = process.argv.slice(2);
const src = join(dirname(fileURLToPath(import.meta.url)), '../src/core/canli.ts');
const { outputFiles } = await build({ entryPoints: [src], bundle: true, write: false, format: 'esm' });
const { ACTS, CODE, REST, live } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
const who = { kind, pose: 'dur', roam: 0.35, mate: 0, greet: true, sleepy: false, tiny: true, more: true, rig: true };
const v = [...REST];
const now = Date.now();
let last = 0;
for (let at = now; at < now + 10 * 60000; at += 100) {
  live(v, (at + +ahead) % 86400000, who, 0, 0, 0, 0, 0, 1);
  if (v[CODE] !== last && ['selam', 'yürü'].includes(ACTS[v[CODE]])) console.log(new Date(at).toTimeString().slice(0, 8), ACTS[v[CODE]]);
  last = v[CODE];
}
