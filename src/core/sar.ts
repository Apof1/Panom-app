/**
 * Adresle taşınan yazı. Yönlendirici sorguyu yoluna göre iki ile dört kez çözer; her çözülüşte "%50" bozulur, "&" ile "#" yazıyı böler, satırlar birleşir.
 * Sarılmış yazıda harf, rakam, "~" ve "." kalır: kaç kez çözülse de aynıdır
 */
export const wrapText = (v: string): string => `~~${v.replace(/[^\p{L}\p{N}]/gu, c => `~${c.codePointAt(0)!.toString(36)}.`)}`;
/** Sarılmamış yazı olduğu gibi döner */
export const openText = (v: string): string => (v.startsWith('~~') ? v.slice(2).replace(/~([\da-z]+)\./g, (_, x) => String.fromCodePoint(parseInt(x, 36))) : v);
