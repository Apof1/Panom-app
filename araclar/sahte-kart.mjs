// Devre widget'ını kartsız denemek için ev ağında sahte bir kart: node araclar/sahte-kart.mjs, telefonda adres <bilgisayarın adresi>:8099
// Sonuna "ekran" yazılırsa ekranlı karttır: telefonun söylediği günü yazar
import { createServer } from 'node:http';

let on = false;
createServer((q, r) => {
  let body = '';
  q.on('data', d => (body += d)).on('end', () => {
    if (q.url === '/panom/dugme') on = body === 'dugme=Yak';
    console.log(q.method, q.url, decodeURIComponent(body));
    r.end(JSON.stringify({ ad: 'Bilgisayar', deger: 23.4, birim: '°C', seviye: 0.4, dugme: on ? 'Söndür' : 'Yak', ekran: process.argv[2] === 'ekran' }));
  });
}).listen(8099, () => console.log('8099'));
