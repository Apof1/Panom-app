// Petin gezilerden odasına getirdikleri: gezinin yeri ve resmin tarifi. Dörtlü tablolar hâlinde üretilir (pet-uret.mjs), kesilip ayrılır (pet-hazirla.mjs).
// Adları ve raf mı yer mi olduğu src/core/oda.ts içinde.
export const THINGS = {
  claude: {
    kale: 'a small round felt pigeon proudly wearing a golden sesame bread ring around its neck',
    kutuphane: 'a small brass table lamp with a red and green tartan fabric lampshade, switched on',
    topuz: 'a wobbly little stack of three old leather-bound books tied together with a coral-orange ribbon',
    kis: 'a glass snow globe on a wooden base with a tiny half-timbered house and a fir tree in the snow inside',
    yaz: 'a small woven straw basket full of almonds with a little branch of pink bougainvillea on it',
    sorf: 'a tall narrow paddle board in white and coral-orange standing upright on its own small wooden foot, with a wooden paddle leaning on it',
    maden: 'a little rough grey stone block with a cluster of glowing turquoise crystals growing out of it',
    cadi: 'a big round friendly carved pumpkin lantern with a warm light inside and a small smile',
    teras: 'a small wooden base with a row of miniature skyscrapers whose tiny windows glow warmly',
    siber: 'a small retro arcade game machine in black with glowing orange lines and simple coloured shapes on its screen',
    pijama: 'a vintage standing fan in mint green on a round foot with a short coral-orange ribbon tied to its grille',
    uzay: 'a small round toy model of a space satellite with two solar panels standing on a thin brass stand',
    kimono: 'a small bonsai maple tree with bright red leaves in a flat blue-and-white ceramic pot',
  },
  kedi: {
    kale: 'a tiny golden crown resting on a plump burgundy velvet cushion with golden tassels',
    kitaplik: 'a small old astronomical table clock with golden rings, a sun and a moon on its blue face, without any letters or numbers',
    tekne: 'an open wooden fishing crate with a bit of net and one shiny silver toy fish looking out',
    kabak: 'a small round black iron cauldron filled with balls of orange and purple yarn, one thread hanging over the rim',
    uzay: 'a glass dome on a dark wooden base in which a small glass of water floats, tilted, with a few round water drops around it',
    kar: 'an open round box of fine chocolates with a cream lace edge and a coral-orange bow',
  },
  yak: {
    dag: 'a small balanced pile of three grey mountain stones with a tiny coral-orange flag on top',
    deniz: 'a pink rubber swim ring standing upright, leaning on a small heap of sand with an orange starfish',
    simit: 'a round wooden tray on a low folding stand with a tall tower of golden sesame bread rings',
    kitaplik: 'an old clay jar with rolled papyrus scrolls in it, the biggest scroll has a large bite missing',
    uzay: 'a round grey moon rock with craters and one shiny golden four-pointed star stuck on it',
    cicek: 'a brass cow bell on a small wooden stand, tied with a coral-orange ribbon and fresh white daisies',
  },
};
/** Uyuyan petin rüyasında görünenler; resmi ruya_ + adı. Neyin rüyası oldukları src/core/ruya.ts içinde (sightOf) */
export const DREAMS = {
  dron: 'a chunky rounded cream-white toy quadcopter with four coral-orange propellers and one round camera eye, held up by a thin brass rod just above two small round grassy hills, the quadcopter much bigger than the hills',
  sahne: 'a small round wooden stage with a shiny retro microphone on a stand in the middle, two brass spotlights with lit warm lamps on its sides and a short burgundy velvet curtain behind it',
  kamera: 'a chunky cream-coloured instant camera with a coral-orange stripe and one big round lens looking at the viewer, a blank white photo coming out of its front slot',
  boya: 'a wooden painter’s palette standing upright on a small foot with five big shiny blobs of coral-orange, yellow, turquoise, burgundy and green paint, one thick paintbrush leaning on it',
  televizyon: 'a small rounded retro television in walnut wood on four short legs with two brass antennas and a softly lit turquoise screen that shows only a few simple round shapes',
  sinav: 'a small thick stack of cream paper sheets in a brass clip leaning upright on a little wooden stand, the front sheet empty except for one shiny golden five-pointed star, with a thick sharpened coral-orange pencil standing next to it',
  defter: 'an open notebook with a burgundy cover and empty cream pages leaning upright on a little wooden stand so that both pages are seen, a short brass fountain pen in front of it and a tiny plain wooden ruler leaning on its side',
  oyun: 'a small thick carved wooden game board with two rows of round hollows, tilted a little towards the viewer, the hollows filled with big shiny coral-orange, turquoise and golden glass stones',
};
/** Tablodaki eşyanın tarifi ve uygulamadaki adı */
export const tellOf = ([kind, place]) => (kind === 'ruya' ? DREAMS : THINGS[kind])[place];
export const idOf = ([kind, place]) => (kind === 'ruya' ? `ruya_${place}` : `esya_${kind}_${place}`);
/** Bir resimde dört eşya: sol üst, sağ üst, sol alt, sağ alt */
const sheets = (name, all) => all.reduce((list, x, i) => (i % 4 ? list.at(-1).push(x) : list.push([x]), list), []).map((parts, i) => ({ name: `${name}-${i + 1}`, parts }));
// Rüyanınkiler ayrı sayılır: araya girseler eski tabloların numarası kayardı
export const SHEETS = [...sheets('esyalar', Object.entries(THINGS).flatMap(([kind, list]) => Object.keys(list).map(place => [kind, place]))), ...sheets('esyalar-ruya', Object.keys(DREAMS).map(place => ['ruya', place]))];
