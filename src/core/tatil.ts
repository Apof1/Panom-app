/** Günü değişmeyen resmî tatiller, ay ve gün */
const FIXED: Record<string, string> = { '01-01': 'Yılbaşı', '04-23': '23 Nisan', '05-01': '1 Mayıs', '05-19': '19 Mayıs', '07-15': '15 Temmuz', '08-30': '30 Ağustos', '10-29': '29 Ekim' };
/**
 * Ramazan (üç gün) ve Kurban Bayramı'nın (dört gün) ilk günleri, Diyanet'in yayımladığı yıllık listelerden (vakithesaplama.diyanet.gov.tr).
 * 2031'de biter. Sonrası eklenmezse bayramda da ders görünür: fazladan yazan bir ders, gizlenen gerçek bir dersten iyidir
 */
const FEASTS = [['2027-03-09', '2027-05-16'], ['2028-02-26', '2028-05-05'], ['2029-02-14', '2029-04-24'], ['2030-02-04', '2030-04-13'], ['2031-01-24', '2031-04-02']];
const daysFrom = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/** Resmî tatilin adı. key: YYYY-AA-GG */
export function holidayOf(key: string): string | undefined {
  const feast = FEASTS.some(first => first.some((x, i) => daysFrom(x, key) >= 0 && daysFrom(x, key) < 3 + i));
  return FIXED[key.slice(5)] ?? (feast ? 'Bayram' : undefined);
}
/** O gün derslerin durduğu saat: tatilde baştan, arifede ve 28 Ekim'de öğleden sonra birden (2429 sayılı yasa). Boşsa ders vardır */
export const offFrom = (key: string): string => (holidayOf(key) ? '00:00' : key.endsWith('-10-28') || FEASTS.flat().some(x => daysFrom(key, x) === 1) ? '13:00' : '');
