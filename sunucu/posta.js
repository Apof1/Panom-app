// İkimiz'in postanesi (Cloudflare Worker + D1): iki telefon arasında kapalı zarf taşır, içini okuyamaz, alınan zarfı siler.
// Yayın: cd sunucu && npx wrangler deploy. Tablo değişirse önce: npx wrangler d1 migrations apply panom --remote
// Son APK'nın sürümünü de söyler, uygulama kendisininkiyle karşılaştırır (src/core/surum.ts)
import surum from './surum.json';

const DAY = 86400000;
/** Bir isteğin en büyük boyu: üstüne çizilmiş bir fotoğraf sığar */
const MOST = 420 * 1024;
/** Bir telefonda bekleyebilecek zarf, aynı anda açık durabilecek davet; bütün postanede bekleyebilecek zarf ve kayıtlı telefon: kötüye kullanan ücretsiz sınırı bitiremesin */
const WAITING = 200;
const OPEN = 40;
const ALL_MAIL = 1000;
const PHONES = 2000;

const ID = /^[0-9A-HJKMNP-TV-Z]{8}$/;
const TOKEN = /^[\w-]{43}$/;
const BODY = /^[\w-]{40,410000}$/;
const PUSH = /^Expo(nent)?PushToken\[[\w-]{10,80}\]$/;

const answer = (data = {}, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const stop = (status, error) => {
  throw answer({ error }, status);
};
const hashOf = async token => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))), b => b.toString(16).padStart(2, '0')).join('');

async function read(request, shape) {
  if (Number(request.headers.get('Content-Length')) > MOST) stop(413, 'büyük');
  const raw = await request.text();
  if (raw.length > MOST) stop(413, 'büyük');
  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {}
  for (const [name, form] of Object.entries(shape)) if (typeof data?.[name] !== 'string' || !form.test(data[name])) stop(400, name);
  return data;
}

/** İçeriksiz dürtme: telefon uyanır, zarfı kendisi alır. quiet: ekranda bir şey göstermeyecek haber; Google böyle dürtmeleri sık ve öncelikli görürse ötekileri de geciktirir */
async function ring(db, device, quiet = false) {
  if (!device?.push) return;
  const r = await fetch('https://exp.host/--/api/v2/push/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: device.push, data: { posta: 1 }, priority: quiet ? 'normal' : 'high', contentAvailable: true, ttl: DAY / 1000 }) });
  const { data } = await r.json();
  if (data?.details?.error === 'DeviceNotRegistered') await db.prepare('UPDATE device SET push = NULL WHERE hash = ?').bind(device.hash).run();
}

async function route(request, db, now, later) {
  const url = new URL(request.url);
  const [, what, id] = url.pathname.split('/');
  const ask = `${request.method} ${what}`;
  const run = (sql, ...values) => db.prepare(sql).bind(...values);

  if (ask === 'GET surum') return answer(surum);
  // Davet: kimliği olmayan telefonlar da sorabilir
  if (ask === 'POST invite') {
    const d = await read(request, { id: ID, token: TOKEN, body: BODY });
    if ((await run('SELECT COUNT(*) AS n FROM invite WHERE until > ?', now).first()).n >= OPEN) stop(429, 'kalabalık');
    if ((await run('SELECT COUNT(*) AS n FROM device').first()).n >= PHONES) stop(429, 'kalabalık');
    const pair = crypto.randomUUID();
    if (!(await run('INSERT INTO invite (id, pair, body, until) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id', d.id, pair, d.body, now + DAY).first())) stop(409, 'id');
    await run('INSERT INTO device (hash, pair, at) VALUES (?, ?, ?)', await hashOf(d.token), pair, now).run();
    return answer();
  }
  if (ask === 'GET invite') {
    const row = ID.test(id) && (await run('SELECT body FROM invite WHERE id = ? AND until > ?', id, now).first());
    return row ? answer(row) : stop(404, 'davet');
  }
  if (ask === 'POST join') {
    const d = await read(request, { id: ID, token: TOKEN, body: BODY });
    // Tek adımda silinir: aynı davetle iki kişi giremez
    const row = await run('DELETE FROM invite WHERE id = ? AND until > ? RETURNING pair', d.id, now).first();
    const host = row && (await run('SELECT hash, push FROM device WHERE pair = ?', row.pair).first());
    if (!host) stop(404, 'davet');
    await db.batch([run('INSERT INTO device (hash, pair, at) VALUES (?, ?, ?)', await hashOf(d.token), row.pair, now), run('INSERT INTO mail (dest, body, at) VALUES (?, ?, ?)', host.hash, d.body, now)]);
    later(ring(db, host));
    return answer();
  }

  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
  const me = TOKEN.test(token) && (await run('SELECT hash, pair FROM device WHERE hash = ?', await hashOf(token)).first());
  if (!me) stop(401, 'kimlik');
  const other = () => run('SELECT hash, push FROM device WHERE pair = ? AND hash <> ?', me.pair, me.hash).first();

  if (ask === 'GET mail') {
    // Fotoğraflı zarf büyüktür: beşer beşer verilir
    const { results } = await run('SELECT id, body FROM mail WHERE dest = ? ORDER BY id LIMIT 6', me.hash).all();
    return answer({ mail: results.slice(0, 5), more: results.length > 5 });
  }
  if (ask === 'DELETE mail') {
    await run('DELETE FROM mail WHERE dest = ? AND id <= ?', me.hash, Number(id) || 0).run();
    return answer();
  }
  if (ask === 'POST mail') {
    const { body, quiet } = await read(request, { body: BODY });
    const to = (await other()) ?? stop(409, 'yalnız');
    const { yours, all } = await run('SELECT COUNT(*) AS "all", COALESCE(SUM(dest = ?), 0) AS yours FROM mail', to.hash).first();
    if (yours >= WAITING || all >= ALL_MAIL) stop(429, 'dolu');
    await run('INSERT INTO mail (dest, body, at) VALUES (?, ?, ?)', to.hash, body, now).run();
    later(ring(db, to, quiet === true));
    return answer();
  }
  if (ask === 'PUT device') {
    const { push } = await read(request, { push: PUSH });
    await run('UPDATE device SET push = ? WHERE hash = ?', push, me.hash).run();
    return answer();
  }
  if (ask === 'DELETE pair') {
    const to = await other();
    await db.batch([run('DELETE FROM mail WHERE dest IN (SELECT hash FROM device WHERE pair = ?)', me.pair), run('DELETE FROM invite WHERE pair = ?', me.pair), run('DELETE FROM device WHERE pair = ?', me.pair)]);
    later(ring(db, to));
    return answer();
  }
  return stop(404, 'yol');
}

/** Davet bağlantısının sayfası. Kod adresin # işaretinden sonrasındadır: tarayıcı orayı sunucuya göndermez */
function page() {
  const nonce = crypto.randomUUID();
  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><meta property="og:title" content="Panom daveti"><meta property="og:description" content="Seninle çizim ve not paylaşmak isteyen biri var."><title>Panom daveti</title>
<style nonce="${nonce}">body{margin:0;min-height:100vh;display:grid;place-items:center;background:linear-gradient(#24464a,#0c1a1e);color:#eef6f6;font:17px/1.5 system-ui,sans-serif}main{max-width:340px;padding:24px;text-align:center}h1{font-size:26px;margin:0 0 8px}a{display:block;margin:24px 0;padding:15px;border-radius:28px;background:#c4dfe0;color:#12282b;font-weight:700;text-decoration:none}code{display:block;padding:14px;border-radius:14px;background:#ffffff1a;font-size:17px;user-select:all;overflow-wrap:anywhere}small{color:#b9cccc}</style></head>
<body><main><h1>Panom daveti</h1><p id="m">Seninle çizim ve not paylaşmak isteyen biri var.</p><div id="v" hidden><a id="a">Panom’da aç</a><p><small>Panom açılmazsa bu kodu uygulamada İkimiz sayfasına yapıştır:</small></p><code id="k"></code></div></main>
<script nonce="${nonce}">const k=location.hash.slice(1).toUpperCase();if(/^[0-9A-Z-]{24,30}$/.test(k)){a.href='intent://ikimiz?kod='+k+'#Intent;scheme=panom;package=com.panom.widgets;end';document.getElementById('k').textContent=k;v.hidden=false}else m.textContent='Bağlantı eksik kopyalanmış. Mesajın tamamına dokun.'</script></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; frame-ancestors 'none'; base-uri 'none'`, 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' } });
}

export default {
  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname === '/d') return page();
    try {
      return await route(request, env.DB, Date.now(), job => ctx.waitUntil(job.catch(() => {})));
    } catch (e) {
      if (e instanceof Response) return e;
      console.error(e?.message);
      return answer({ error: 'sunucu' }, 500);
    }
  },
  /** Her gece: alınmamış zarf otuz günde, kullanılmamış davet ve sahibi iki günde silinir */
  async scheduled(_event, { DB }) {
    const now = Date.now();
    const run = (sql, at) => DB.prepare(sql).bind(at);
    await DB.batch([
      run('DELETE FROM mail WHERE at < ?', now - 30 * DAY),
      run('DELETE FROM invite WHERE until < ?', now),
      run('DELETE FROM device WHERE at < ? AND pair IN (SELECT pair FROM device GROUP BY pair HAVING COUNT(*) = 1)', now - 2 * DAY),
    ]);
  },
};
