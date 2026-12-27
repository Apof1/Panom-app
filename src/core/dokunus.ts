/** Bu kadar ara (ms) ve bu kadar yer (dp) içindeki iki dokunuş, çift dokunuştur. Yeni çıkan düğmeyi görüp basmak daha uzun, komşu düğmeye basmak daha uzak */
const [SOON, NEAR] = [500, 30];
let last = { who: '', x: 0, y: 0, at: 0 };

/**
 * Dokunuş bu düğmeye sayılsın mı. Çift dokunuşun ikincisi, ilk düğmenin yerine o anda gelen başka bir düğmeye sayılmaz: kayan satırın çöpüne,
 * × kapanınca çıkan kalbe, kapanan sayfanın altındaki sekmeye. Aynı düğmeye ve başka yere hızlı dokunuşlar hep sayılır.
 */
export function counts(who: string, x: number, y: number, at: number): boolean {
  const stray = who !== last.who && Math.abs(at - last.at) < SOON && Math.hypot(x - last.x, y - last.y) < NEAR;
  // Sayılmayan dokunuş süreyi uzatmaz: art arda basan yarım saniyede bir yine sayılır
  if (!stray) last = { who, x, y, at };
  return !stray;
}

/** Az önce beliren düğme (geri alma satırı) duyar mı: art arda silen parmağın altında çıkar, ilk yarım saniyedeki dokunuş ona değil, silinecek satıra gidiyordu */
export const hears = (shown: number, at: number): boolean => at - shown >= SOON;
