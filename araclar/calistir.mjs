// node araclar/calistir.mjs <test|cizim|onizleme|sahne> [tema] [yazı tipi] [widget'lar] [saat]
// TypeScript dosyasını sahte yerel modüllerle paketler ve Node'da çalıştırır. Telefon gerekmez.
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(here);
const [mode = 'test', theme = '', font = '', only = '', clock = ''] = process.argv.slice(2);
// Aynı node_modules'u paylaşan çalışma klasörleri birbirinin dosyasını çalıştırmasın
const out = join(root, 'node_modules', `.araclar-${mode}-${process.pid}.cjs`);
mkdirSync(join(here, 'cikti'), { recursive: true });
await build({
  entryPoints: [join(here, `${mode === 'onizleme' ? 'cizim' : mode}.ts`)],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  jsx: 'automatic',
  mainFields: ['source', 'module', 'main'],
  external: ['sharp'],
  // Pet resimlerini araçlar adlarıyla diskten okur; Android denemesi resmin kendisini ister
  loader: { '.webp': mode === 'sahne' ? 'dataurl' : 'empty' },
  alias: {
    expo: join(here, 'sahte', 'expo.js'),
    'expo-crypto': join(here, 'sahte', 'sifre.js'),
    'expo-file-system': join(here, 'sahte', 'dosya.js'),
    'expo-linking': join(here, 'sahte', 'baglanti.js'),
    'expo-location': join(here, 'sahte', 'konum.js'),
    'expo-updates': join(here, 'sahte', 'guncelleme.js'),
    'expo-secure-store': join(here, 'sahte', 'guvenli.js'),
    'react-native': join(here, 'sahte', 'react-native.js'),
    '@react-native-async-storage/async-storage': join(here, 'sahte', 'kayit.js'),
  },
  outfile: out,
  logLevel: 'error',
});
const run = spawnSync(process.execPath, [out, mode, theme, font, only, clock], { cwd: root, stdio: 'inherit', env: { EXPO_PUBLIC_POSTA: 'https://posta.ornek.com', ...process.env, TZ: 'Europe/Istanbul' } });
rmSync(out, { force: true });
process.exit(run.status ?? 1);
