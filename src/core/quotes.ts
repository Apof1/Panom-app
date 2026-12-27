/** Atasözleri: söyleyeni belli olmayan, ortak miras. Yıldızlar arasındaki, sözün ağır yeridir: Afiş onu büyütür (afis.ts) */
const MARKED = [
  'Damlaya damlaya *göl* olur.', '*Sabreden* derviş muradına ermiş.', 'Ağaç *yaşken* eğilir.', 'Bugünün işini *yarına* bırakma.', 'Bir elin nesi var, *iki elin* sesi var.',
  '*Dost* kara günde belli olur.', 'İşleyen *demir* ışıldar.', 'Ne ekersen *onu* biçersin.', '*Güneş* girmeyen eve doktor girer.', '*Sakla* samanı, gelir zamanı.',
  '*Tatlı dil* yılanı deliğinden çıkarır.', 'Taşıma *su* ile değirmen dönmez.', 'Üzüm üzüme *baka baka* kararır.', 'Az veren *candan*, çok veren maldan.', '*Akıl* akıldan üstündür.',
  '*Bal* tutan parmağını yalar.', '*Çalma* kapıyı, çalarlar kapını.', 'Denize düşen *yılana* sarılır.', '*El* elden üstündür.', '*Gülü* seven dikenine katlanır.',
  'Her işin başı *sağlık*.', 'Her yokuşun bir *inişi* vardır.', 'Isıracak köpek *dişini* göstermez.', '*İyilik* yap denize at, balık bilmezse Halik bilir.', 'Keskin *sirke* küpüne zarar.',
  '*Komşu* komşunun külüne muhtaçtır.', '*Lafla* peynir gemisi yürümez.', '*Mart* kapıdan baktırır, kazma kürek yaktırır.', 'Nerede *birlik*, orada dirlik.', '*Öfkeyle* kalkan zararla oturur.',
  'Rüzgâr eken *fırtına* biçer.', '*Son* pişmanlık fayda etmez.', '*Su* uyur, düşman uyumaz.', 'Söz gümüşse *sükût* altındır.', '*Tencere* yuvarlanmış, kapağını bulmuş.',
  '*Vakit* nakittir.', 'Yalancının *mumu* yatsıya kadar yanar.', 'Yuvarlanan *taş* yosun tutmaz.', 'Zararın neresinden dönersen *kârdır*.', '*Acele* işe şeytan karışır.',
  '*Aç* ayı oynamaz.', 'Bakarsan *bağ*, bakmazsan dağ olur.', 'Bin bilsen de bir bilene *danış*.', 'Çok yaşayan bilmez, çok *gezen* bilir.', '*Emek* olmadan yemek olmaz.',
  '*Gün* doğmadan neler doğar.', 'Hatasız *kul* olmaz.', '*İnsan* yedisinde neyse yetmişinde de odur.', 'Kendi *düşen* ağlamaz.', '*Mum* dibine ışık vermez.',
  'Önce *can*, sonra canan.', 'Perşembenin *gelişi* çarşambadan bellidir.', '*Sora sora* Bağdat bulunur.', '*Terzi* kendi söküğünü dikemez.', '*Ucuz* etin yahnisi yavan olur.',
  'Ummadığın *taş* baş yarar.', '*Yavaş* atın çiftesi pek olur.', 'Yerin *kulağı* vardır.', '*Zaman* her şeyin ilacıdır.', 'Bir fincan *kahvenin* kırk yıl hatırı vardır.',
];
const bare = (x: string) => x.replace(/\*/g, '');
export const PROVERBS = MARKED.map(bare);
/** Atasözünün ağır yeri işaretli hâli */
export const STRESSED = new Map(MARKED.map(x => [bare(x), x]));
