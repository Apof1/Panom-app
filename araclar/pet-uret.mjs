// node araclar/pet-uret.mjs [ad parçası...]: eksik pet resimlerini Nano Banana 3 ile üretir. Ücretlidir (resim başına yaklaşık 3,4 sent).
// Anahtar GEMINI_API_KEY adlı Windows kullanıcı değişkeninden okunur. Ham resimler araclar/cikti/pet/ içine iner, depoya girmez.
// Bir resmi yenilemek için dosyasını silip adıyla çalıştır. Uygulamaya giren hâllerini pet-hazirla.mjs çıkarır.
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

import { SHEETS, tellOf } from './esya.mjs';

const OUT = 'araclar/cikti/pet';
/** Karakterlerin ilk çizimleri burada değildir: klasörü PET_CIZIM ile gösterilir */
const ART = process.env.PET_CIZIM ?? 'cizimler';
mkdirSync(OUT, { recursive: true });

const LOOK = 'Style: high-quality 3D render like a modern animated-film character or a premium collectible vinyl figure, exactly the same rendering style, materials, proportions and soft studio lighting with a warm rim light as the first reference image. No outlines, not 2D.';
const CLEAN = 'Full figure visible with a little empty margin on every side. Transparent background, no floor, no cast shadow, no glow, no text.';
const SAME = 'Keep the same camera, the same figure size and the same position in the frame as in the first reference image. Keep the face, eyes, hair colour, freckles, glasses and proportions identical.';

const WEAR = {
  hirka: null,
  topuz: ['claude_topuz.png', 'her hair in a loose messy bun with strands framing the face and the coral starburst clip at the bun, an open cream cable-knit cardigan over a rust-orange blouse, a long brown pleated skirt and brown loafers'],
  kis: ['claude_kis.png', 'winter clothes: a cream knitted beanie with a pompom, her hair in one loose side braid with the coral starburst clip beside it, a long cream knitted scarf, a camel wool coat over a cream sweater, dark trousers, brown lace-up winter boots and beige mittens'],
  yaz: ['claude_yaz.png', 'summer clothes: a wide straw sun hat, her hair in one loose side braid with the coral starburst clip, a knee-length white short-sleeved dress with small orange flowers and a fabric belt, brown leather sandals'],
  pijama: ['claude_yaz_pijama.png', 'cosy pyjamas: her hair in a messy bun with the coral starburst clip, a loose cream t-shirt with a small embroidered daisy on the pocket, loose cream knee-length pyjama shorts with small daisies, soft cream slippers'],
};
/** Dolabın geri kalanı: yalnızca en çok görünen pozlar çizilir, ötekilerde ayakta durur */
const EXTRA = {
  ankara: ['claude_ankara_kalesi.png', 'an elegant knee-length burgundy wool coat with a cream cable-knit scarf and cream knitted gloves, dark tights, brown ankle boots, her hair in one loose side braid with the coral starburst clip'],
  macera: ['claude_minecraft_maceraci.png', 'explorer clothes: a brown leather jacket, a green knitted scarf, olive cargo trousers with a utility belt, sturdy brown lace-up boots and a small canvas backpack, her hair in one loose side braid with the coral starburst clip'],
  aksam: ['claude_aksam.png', 'an elegant modest floor-length long-sleeved black evening gown without any slit, small gold earrings, a thin gold bracelet, black flat shoes, her hair in one loose side braid with the coral starburst clip'],
  siber: ['claude_siberpunk.png', 'cyberpunk streetwear: an oversized black hoodie with glowing orange piping lines, black cargo trousers with orange details, chunky black and orange high-top sneakers, her hair in one loose side braid with the coral starburst clip'],
  cadi: ['claude_cadi.png', 'a friendly autumn witch costume: a wide pointed dark-green witch hat with the coral starburst flower on its band, a dark-green cape over a cream cable-knit sweater, a tiered long brown skirt, orange and brown striped stockings, brown lace-up boots, her hair in one loose side braid'],
  uzay: ['claude_uzay.png', 'a white astronaut suit with rust-orange panels, a life-support backpack, white space boots and light grey gloves, no helmet on the head, no flags or logos, her hair in one loose side braid with the coral starburst clip'],
  kimono: ['gemini_portre.png', 'a samurai-inspired outfit: a black kimono top and wide black hakama trousers under a flowing white haori coat with orange lining and golden geometric flower crests, a white sash, wooden sandals with white socks, a golden geometric flower hair ornament with a white ribbon, her usual shoulder-length copper bob. No sword, no letters'],
  sorf: ['claude_sorf.png', 'surfer clothes: a coral-orange long-sleeved rash guard with a small white daisy on the chest, black knee-length board shorts, bare feet, a shell necklace, her hair in one loose side braid with the coral starburst clip'],
};
const EXTRA_POSES = ['ye', 'sevin', 'sevgi', 'dans'];
/** Kişi pozları. {hand}: kedi ve yak için pati ya da ön ayak */
const POSES = {
  ye: 'happily eating a big round chocolate-chip cookie: holding it with both {hands} just below the mouth, one bite missing, cheeks a little puffed, eyes happily closed in upward curves.',
  ic: 'drinking a glass of water: holding a clear glass half full of water with both {hands} near the mouth, content smile, eyes gently closed.',
  sevin: 'cheering: both {arms} thrown high up in the air, big open-mouthed laugh, eyes happily closed in upward curves.',
  sevgi: 'being loved: both {hands} held together in front of the chest, shy happy smile, strongly blushing cheeks, eyes happily closed in upward curves, head tilted a little.',
  oku: 'reading: holding an open hardcover book in front of the chest with both {hands} and looking down at the pages with a small calm smile. The book must not cover the face.',
  dans: 'dancing to music: one {arm} up and the other out to the side, one foot lifted, hips swung to one side, joyful open smile, wearing small coral-coloured headphones.',
  semsiye: 'standing in the rain under a coral-orange umbrella, holding its wooden handle with one {hand}, the whole umbrella visible above the head, gentle smile. Make the figure a little smaller so the umbrella fits in the frame. No raindrops.',
  ac: 'hungry: both {hands} on the belly, a sad little pout, eyebrows raised in the middle, big pleading eyes looking at the viewer.',
  mektup: 'delivering a letter: holding a cream envelope with a round red wax seal towards the viewer with both {hands} at chest height, excited open smile.',
  yorgun: 'very tired: drooping shoulders, {arms} hanging down, half-closed heavy eyelids, tiny flat mouth, head tilted to one side.',
};
const PEOPLE = { hands: 'hands', hand: 'hand', arms: 'arms', arm: 'arm' };
const PAWS = { hands: 'front paws', hand: 'front paw', arms: 'front paws', arm: 'front paw' };
const HOOFS = { hands: 'front hooves', hand: 'front hoof', arms: 'front legs', arm: 'front leg' };
const say = (t, w) => t.replace(/\{(\w+)\}/g, (_, k) => w[k]);

/** ad -> { refs, text }. Sıra önemli: ana resimler pozlardan önce gelir */
const jobs = [];
const art = f => `${ART}/${f}`;
const made = f => `${OUT}/${f}.png`;
for (const [wear, info] of Object.entries({ ...WEAR, ...EXTRA })) {
  if (info)
    jobs.push({ name: `claude-${wear}-dur`, level: 0, refs: [made('claude-hirka-dur'), art(info[0])], text: `The first image is a 3D chibi figure of a character. The second image shows the same character in other clothes. Render the first figure again, same person, same standing pose, arms loosely at her sides, open happy smile, now wearing the clothes of the second image: ${info[1]}. ${SAME} ${LOOK} ${CLEAN} No props.` });
  for (const [pose, text] of Object.entries(POSES)) if (wear in WEAR || EXTRA_POSES.includes(pose)) jobs.push({ name: `claude-${wear}-${pose}`, level: 1, refs: [made(`claude-${wear}-dur`)], text: `The same 3D chibi figure as in the reference image, same person and exactly the same clothes, now ${say(text, PEOPLE)} Feet on the same ground line. ${SAME} ${LOOK} ${CLEAN}` });
  jobs.push({ name: `claude-${wear}-dur-kirp`, level: 1, refs: [made(`claude-${wear}-dur`)], text: `Edit only the eyes of this figure: both eyes are now gently closed, as in the middle of a blink, with simple dark curved lash lines behind the glasses. Everything else stays pixel-identical: same mouth, hair, clothes, pose, size, position and light. ${CLEAN}` });
}
jobs.push({ name: 'claude-pijama-uyu', level: 1, refs: [made('claude-pijama-dur')], text: `The same 3D chibi figure as in the reference image, same person and same pyjamas, now sleeping peacefully: lying in a small cosy bed seen from the front and slightly above, head on a big cream pillow and turned to the viewer, without glasses, eyes closed, tiny smile, covered up to the chin with a thick sage-green quilt with small daisies. The glasses lie folded on the quilt. Keep the face, freckles and hair identical. The complete bed is visible and centred in the lower two thirds of the frame. ${LOOK} ${CLEAN}` });
jobs.push({ name: 'kedi-dur', level: 0, refs: [made('claude-hirka-dur'), art('claude_yaz_pijama.png'), art('claude_topuz.png')], text: `The first image shows the 3D rendering style. The other images contain a small black cat. Make a 3D chibi mascot figure of that black cat: a fluffy little black cat with a big round head, small body, large amber eyes, pink nose, tiny fang, long curved tail and a coral-orange bow tie. It sits upright facing the viewer, front paws together, friendly but slightly smug smile. Only the cat, no person. ${LOOK} ${CLEAN} No props.` });
jobs.push({ name: 'yak-dur', level: 0, refs: [made('claude-hirka-dur'), art('sticker_claude_ironing.png')], text: `The first image shows the 3D rendering style. The second image is a sticker that contains a funny brown yak. Make a 3D chibi mascot figure of that yak: big head, small sturdy body, long shaggy dark-brown fur down to the hooves, a fringe of fur over the forehead with a small golden four-pointed star on it, cream curved horns, big slightly crossed round white eyes, tan muzzle and a small pink tongue sticking out. It stands facing the viewer with a silly happy expression. Only the yak, no person, no banner. ${LOOK} ${CLEAN} No props.` });
for (const [kind, words, sleep] of [
  ['kedi', PAWS, 'curled up in a ball on a round cream cushion, tail around the body, eyes closed, seen from the front'],
  ['yak', HOOFS, 'lying down on a small round patch of green grass with the legs folded under the shaggy fur, eyes closed, tongue still sticking out a little, seen from the front'],
]) {
  for (const [pose, text] of Object.entries(POSES)) jobs.push({ name: `${kind}-${pose}`, level: 1, refs: [made(`${kind}-dur`)], text: `The same 3D chibi ${kind === 'kedi' ? 'black cat' : 'yak'} figure as in the reference image, now standing or sitting upright and ${say(text, words)} Keep the same camera, figure size and position, and the same face, fur, colours and proportions. ${LOOK} ${CLEAN}` });
  jobs.push({ name: `${kind}-uyu`, level: 1, refs: [made(`${kind}-dur`)], text: `The same 3D chibi ${kind === 'kedi' ? 'black cat' : 'yak'} figure as in the reference image, now sleeping: ${sleep}. Same face, fur, colours and proportions. ${LOOK} ${CLEAN}` });
  jobs.push({ name: `${kind}-dur-kirp`, level: 1, refs: [made(`${kind}-dur`)], text: `Edit only the eyes of this figure: both eyes are now gently closed, as in the middle of a blink. Everything else stays pixel-identical: same mouth, fur, pose, size, position and light. ${CLEAN}` });
}

/** Piksel'in ve Ironing'in geziden getirdikleri: yalnızca ayakta, göz kırparken ve sevinirken çizilir */
const GIFTS = {
  kedi: {
    pelerin: 'a tiny burgundy velvet royal cape with a cream fur collar and a small golden crown tilted on the head',
    gozluk: 'round thin gold reading glasses and a small brown tweed vest with a coral-orange bow tie',
    denizci: 'a white and navy sailor collar with a coral-orange knot and a small round white sailor cap',
    cadi: 'a small pointed dark-green witch hat with an orange band and a short dark-green cape',
    uzay: 'a small white astronaut suit with rust-orange panels, no helmet, no flags or logos',
    atki: 'a long chunky cream knitted scarf and a cream knitted beanie with a pompom, the ears peeking out',
  },
  yak: {
    dagci: 'a colourful knitted Himalayan hat with ear flaps and tassels between the horns and a striped wool scarf',
    plaj: 'big round sunglasses, a straw sun hat between the horns and a necklace of orange and white flowers',
    simitci: 'a white baker apron with a small red cap, and one golden sesame bread ring hanging on each horn',
    profesor: 'round glasses, a black graduation cap between the horns and a coral-orange bow tie',
    uzay: 'a small white astronaut suit with rust-orange panels, no helmet, no flags or logos',
    tac: 'a big crown of fresh white daisies between the horns and a daisy garland around the neck',
  },
};
for (const [kind, list] of Object.entries(GIFTS)) {
  const who = kind === 'kedi' ? 'black cat' : 'yak';
  const same = `Keep the same camera, figure size and position, and the same face, fur, colours and proportions. ${LOOK} ${CLEAN}`;
  for (const [wear, text] of Object.entries(list)) {
    jobs.push({ name: `${kind}-${wear}-dur`, level: 0, refs: [made(`${kind}-dur`)], text: `Exactly the same 3D chibi ${who} figure as in the reference image, in the same pose, now wearing ${text}. The eyes stay fully visible. ${same} No other props.` });
    jobs.push({ name: `${kind}-${wear}-dur-kirp`, level: 1, refs: [made(`${kind}-${wear}-dur`)], text: `Edit only the eyes of this figure: both eyes are now gently closed, as in the middle of a blink. Everything else stays pixel-identical: same mouth, fur, clothes, pose, size, position and light. ${CLEAN}` });
    jobs.push({ name: `${kind}-${wear}-sevin`, level: 1, refs: [made(`${kind}-${wear}-dur`)], text: `The same 3D chibi ${who} figure as in the reference image with exactly the same clothes, now ${say(POSES.sevin, kind === 'kedi' ? PAWS : HOOFS)} ${same}` });
  }
}

// Yolculuk: petin bindiği araçlar ve o yokken evde duran köşesi
const WHO = {
  claude: ['claude-hirka-dur', 'the young woman of the reference image in her burnt-orange cable-knit cardigan and round glasses, with a long cream scarf fluttering behind her'],
  kedi: ['kedi-dur', 'the small fluffy black cat of the reference image with the coral-orange bow tie'],
  yak: ['yak-dur', 'the funny shaggy brown yak of the reference image with the golden star on its fringe and the tongue sticking out'],
};
const RIDES = {
  ucak: 'a tiny open-cockpit vintage toy propeller airplane in cream and coral-orange with short rounded wings and small wheels; the spinning propeller is a soft translucent disc',
  araba: 'a tiny retro convertible car in sage green with cream details and a brown leather suitcase strapped to its back',
  tekne: 'a tiny wooden sailing boat with one cream sail and a small coral-orange pennant, the whole hull visible',
  roket: 'a tiny round toy rocket in white and rust-orange that flies horizontally with a small warm flame behind it; the pilot looks out of a big open hatch on top',
};
for (const [kind, [ref, who]] of Object.entries(WHO))
  for (const [ride, what] of Object.entries(RIDES))
    jobs.push({ name: `arac-${kind}-${ride}`, level: 1, square: true, refs: [made(ref)], text: `A 3D chibi vehicle for a travel animation. The pilot is ${who}: keep exactly this character and the rendering style. The character rides ${what}. Seen exactly from the side, facing and moving to the RIGHT. The character is big compared with the vehicle, head and upper body fully visible, looking ahead with a happy excited face. ${LOOK} The complete vehicle is visible, centred, with a little empty margin on every side. Transparent background: no ground, no road, no water, no clouds, no shadow, no text, no logos, no flags.` });
const HOME = {
  claude: 'a small cosy round armchair with a burnt-orange cable-knit cardigan thrown over its back, an open book lying face down on the seat, and a small wooden stool with a steaming cup of tea and one coral-orange daisy in a tiny vase',
  kedi: 'a round cream cushion with the soft dent of a cat that has just left, a ball of coral-orange yarn with a loose thread and a small grey toy mouse beside it',
  yak: 'a small round patch of flattened green grass with daisies, a thick old book with a big bite missing from its corner and a small brass bell on a coral-orange ribbon',
};
for (const [kind, what] of Object.entries(HOME))
  jobs.push({ name: `ev-${kind}`, level: 1, square: true, refs: [made(WHO[kind][0])], text: `Use the reference image only for the 3D rendering style and the colours, do not draw the character. Draw only the empty favourite place of this character, who is out for a walk: ${what}. Seen from the front and slightly above, the objects stand close together and fill the lower three quarters of the frame. No person, no animal. ${LOOK} ${CLEAN}` });

// Pet odası: üç petin odası da aynı düzendedir, eşyaların yeri birdir (src/core/oda.ts). Önce Claude'unki, ötekiler ve geceleri ondan
const ROOM = 'The room is completely EMPTY of objects: nothing stands on the shelves, nothing on the floor except the rug. No person, no animal, no text.';
jobs.push({ name: 'oda-claude', level: 0, room: true, refs: [made('claude-hirka-dur')], text: `Use the reference image only for the 3D rendering style and the warm colours, do not draw the person. A cosy little room for a doll, seen exactly straight from the front like a dollhouse with one open side, camera at the height of the middle of the wall, no perspective tilt. The composition is perfectly symmetrical: a flat cream-coloured back wall with a subtle texture fills the upper 72 percent of the picture; a warm honey-coloured wooden floor fills the lower 28 percent. In the middle of the wall a big round window with a cream wooden frame and sage-green curtains shows a soft blue morning sky with one small cloud. On the wall to the left of the window hang two long, thick, EMPTY wooden wall shelves one above the other, reaching from the left edge of the picture almost to the window; on the right side of the window exactly the same two EMPTY shelves, reaching from the window to the right edge. The upper shelves are at 30 percent of the picture height from the top, the lower shelves at 52 percent. A round cream woollen rug lies on the floor in the middle. ${ROOM} Soft warm daylight. ${LOOK}` });
const PLACES = {
  kedi: 'the wall is painted deep teal-blue with a few tiny golden stars, the shelves and the window frame are dark walnut wood, the curtains are coral-orange, the floor is dark walnut planks and the rug is warm amber',
  yak: 'the wall is made of light round wooden logs of a mountain cabin, the shelves are rough pine planks, the curtains are red-and-white checked wool, the window shows snowy mountain peaks, the floor is wide pine planks and the rug is a fluffy round patch that looks like fresh green grass',
};
const KEEP = 'Keep exactly the same camera, the same layout and the same position and size of the wall, floor, window, rug and all four shelves as in the reference image.';
for (const [kind, what] of Object.entries(PLACES)) jobs.push({ name: `oda-${kind}`, level: 1, room: true, refs: [made('oda-claude')], text: `The same empty dollhouse room as in the reference image, redecorated for another owner: ${what}. ${KEEP} ${ROOM} ${LOOK}` });
for (const [i, kind] of ['claude', 'kedi', 'yak'].entries()) jobs.push({ name: `oda-${kind}-gece`, level: i ? 2 : 1, room: true, refs: [made(`oda-${kind}`)], text: `Exactly the same room as in the reference image, now late in the evening: outside the window a dark-blue starry night sky with a thin crescent moon, the room is dim and lit only by the soft warm orange glow of a lamp that is outside the picture, gentle shadows. Everything stays recognisable. ${KEEP} ${ROOM}` });

// Gezilerden odaya gelen eşyalar ve rüyada görünenler
const CORNER = ['TOP LEFT', 'TOP RIGHT', 'BOTTOM LEFT', 'BOTTOM RIGHT'];
for (const { name, parts } of SHEETS)
  jobs.push({ name, level: 0, square: true, refs: [made('claude-hirka-dur')], text: `Use the reference image only for the 3D rendering style and the soft warm light, do not draw the person. ${parts.length} separate small decorative objects for a doll's house, arranged in a grid of two columns and two rows with a lot of empty space between them; they never touch or overlap each other: ${parts.map((x, i) => `${CORNER[i]}: ${tellOf(x)}`).join('; ')}. Every object is complete, seen straight from the front and slightly above, stands upright on its own flat bottom, is drawn at the same generous size and fills about 80 percent of its quarter of the picture. No person, no living animal, no letters, no numbers. ${LOOK} Transparent background, no floor, no cast shadow, no glow around the objects, no text, no grid lines.` });

// Gezi: pet yokken duran tabela ve geziden getirdiği kartpostallar
jobs.push({ name: 'gezi', level: 1, refs: [made('claude-hirka-dur')], text: `Use the reference image only for the 3D rendering style, do not draw the person. A small rustic wooden signpost planted in a tiny patch of grass with a blank cream paper note pinned to it, and next to it a little closed vintage brown leather suitcase and a small coral-orange daisy. Nothing is written on the note. The objects fill the lower two thirds of the frame. ${LOOK} ${CLEAN}` });
/** Claude'un gezileri: hangi çizimin havasında, sahne. Kartın yazısı src/core/trips.ts içinde, sahne ona uyar */
const CLAUDE_CARD = {
  kale: ['claude_ankara_kalesi.png', 'She sits on the snowy wall of Ankara Castle at sunset in a burgundy wool coat and cream scarf, laughing helplessly while five pigeons steal pieces of her sesame simit ring. The old city spreads out below, a warm sky behind.'],
  kutuphane: ['claude_kutuphane.png', 'Late evening in her cosy study corner: she is curled up in a big armchair in her burnt-orange cable-knit cardigan, completely lost in a book, a cold cup of tea and tall wobbly piles of books around her, a brass lamp glowing, rain on the window.'],
  topuz: ['claude_topuz.png', 'At the top of a tall wooden library ladder she carefully pulls a book from under a sleeping black cat that lies on the highest shelf, a finger on her lips. Messy bun, cream cable-knit cardigan, long brown skirt, endless old bookshelves, dust in golden light.'],
  kis: ['claude_kis.png', 'A snowy cobblestone street with glowing shop windows at dusk. She holds a mug of hot chocolate close to her face, her round glasses completely fogged up by the steam, laughing. Cream beanie with pompom, scarf, camel wool coat, snowflakes.'],
  yaz: ['claude_yaz.png', 'On a stone wall above a turquoise Aegean bay she tries to lick a fast melting ice cream cone that drips over her hand, eyes wide in panic and amusement. White dress with small orange flowers, wide straw hat, bougainvillea, sailing boats far below.'],
  sorf: ['claude_sorf.png', 'The funny moment she falls off a stand-up paddle board in a clear turquoise bay: arms spread wide, big splash, glasses slightly crooked, while a silver fish leaps out of the water beside her. Coral long-sleeved rash guard, black knee-length board shorts.'],
  maden: ['claude_cadi.png', 'Deep in a narrow mine tunnel built of cubic stone blocks she kneels and chips one more glowing turquoise crystal out of the wall with a small pickaxe, looking back over her shoulder with a guilty grin, dust smudges on her cheek and glasses. Behind her a canvas backpack already overflows with crystals, a lantern hangs from a wooden beam, a tiny bat watches. Brown leather jacket, green scarf, olive cargo trousers.'],
  cadi: ['claude_cadi.png', 'In an autumn forest under a full moon she has a serious staring contest with three grinning carved pumpkins on a tree stump, leaning towards them with narrowed eyes, hands on her knees. Dark-green pointed witch hat and cape, cream sweater, brown skirt, lanterns, falling leaves.'],
  teras: ['claude_aksam.png', 'A rooftop terrace at blue hour with string lights and the lights of a big city. She stands beside a small table set for two with candles and pulls out the empty chair for the viewer with an inviting smile. Elegant modest floor-length long-sleeved black evening gown.'],
  siber: ['claude_siberpunk.png', 'A rainy neon street in a futuristic city at night. She looks up at dozens of glowing signs with a puzzled face, holding an empty glass tea cup, reflections on the wet ground. Oversized black hoodie with glowing orange lines, black cargo trousers. The signs show only abstract shapes and pictograms.'],
  pijama: ['claude_yaz_pijama.png', 'A hot summer night in a cosy bedroom: she sits cross-legged on the floor right in front of a big fan, hair blowing backwards, eyes closed in bliss, a glass of lemonade in her hand, a black cat stretched out flat beside her. Cream t-shirt and knee-length pyjama shorts with small daisies, moonlit window.'],
  uzay: ['claude_uzay.png', 'Inside a space station she floats upside down at a huge round window and points excitedly at a tiny light on the night side of the Earth. White astronaut suit with rust-orange panels, no helmet, braid floating, no flags and no logos.'],
  kimono: ['claude_ankara_kalesi.png', 'In a mountain temple garden full of red maple leaves she tries to look heroic while leaning with her whole weight on a far too heavy sheathed sword that she can hardly keep upright. Black kimono top and wide hakama trousers under a flowing white haori coat with orange lining, golden flower hair ornament.'],
};
for (const [place, [style, scene]] of Object.entries(CLAUDE_CARD))
  jobs.push({ name: `ani-claude-${place}`, level: 1, card: true, refs: [art('claude_karakter_kagidi.png'), art(style)], text: `Create a brand-new postcard illustration. The first image is the character sheet: a young woman with a shoulder-length wavy copper-auburn bob with side-swept bangs, warm brown eyes, round thin gold glasses, light freckles and a coral-orange twelve-ray starburst hair clip. Keep exactly this person. The second image shows the drawing style and the mood of the place, but do not copy its composition or pose. Style: a highly detailed, warm, softly shaded storybook anime illustration with fine clean line art, rich lighting and a full painted background, premium print quality. Scene: ${scene} Lively, charming and a little funny, a snapshot of a real moment. Correct hands and anatomy. No text, no letters, no border, no watermark.` });

const CARD = {
  kedi: {
    kale: 'sitting on the snowy stone wall of Ankara Castle at night under a big full moon, old city lights far below',
    kitaplik: 'curled up on a tall stack of old books in a warm lamp-lit wooden library, one eye half open',
    tekne: 'standing at the bow of a tiny wooden fishing boat in a turquoise Aegean bay, proudly looking at one small silver fish',
    kabak: 'peeking out of a huge carved pumpkin in an autumn forest with lanterns and falling leaves',
    uzay: 'floating inside a space station in a tiny white and orange astronaut suit without helmet, Earth in the window',
    kar: 'walking on a snowy cobblestone street at dusk with warm shop windows, small paw prints behind it, wearing a tiny cream scarf',
  },
  yak: {
    dag: 'standing proudly on a high mountain ridge above the clouds at sunrise, fur blowing in the wind',
    deniz: 'floating in a turquoise bay on a far too small pink rubber ring, sunglasses on its forehead',
    simit: 'at a street stall in old Ankara at sunset with a sesame simit ring hanging on each horn, pigeons around',
    kitaplik: 'in a cosy old library, chewing the corner of a big book with an innocent face',
    uzay: 'bouncing on the moon in a bulky astronaut suit without helmet, Earth in the black sky',
    cicek: 'lying in a huge spring meadow full of daisies, a daisy crown between its horns, a butterfly on its nose',
  },
};
for (const [kind, cards] of Object.entries(CARD))
  for (const [place, scene] of Object.entries(cards)) jobs.push({ name: `ani-${kind}-${place}`, level: 1, card: true, refs: [made(`${kind}-dur`), art('claude_ankara_kalesi.png')], text: `A postcard illustration. The first image shows the character: ${kind === 'kedi' ? 'a small fluffy black cat with amber eyes and a coral-orange bow tie' : 'a funny shaggy brown yak with cream horns, a golden four-pointed star on its fringe and a small tongue sticking out'}. The second image shows only the drawing style: a detailed, warm, softly shaded storybook anime illustration with fine clean line art, rich lighting and a full painted background, premium print quality. Draw the character of the first image in the drawing style of the second image, ${scene}. Charming and a little funny. No people, no text, no border.` });

// Kukla: ayakta duran resmin parçaları ayrı ayrı, yerleri ve boyları aynı; eklemleri src/core/iskelet.ts içinde. Yalnızca adıyla
// istenince üretilir (node araclar/pet-uret.mjs katman-claude-hirka). Kirpan baş, baş katmanından çıkar.
const PART = 'Do not redraw, move, resize or relight anything that stays: it must remain pixel-identical and in exactly the same place in the frame as in the reference image. Transparent background, no floor, no shadow, no text.';
const GONE = 'Erase everything else to transparency.';
const SHUT = 'Edit only the eyes: both eyes are now gently closed, as in the middle of a blink. Everything else stays pixel-identical and in exactly the same place: same size, position, light, and the same transparent background.';
const ARM = side => `Keep ONLY the arm on the ${side} side of the picture: the sleeve from the shoulder to the cuff and the hand. Give the top of the sleeve a complete rounded shoulder, as if it continued under the body. ${GONE}`;
/** Kolun başka bir duruşu: omzu yerinde kalır, gövdenin üstüne konur */
const BENT = (how) => `Draw ONLY the arm on the RIGHT side of the picture in a new position: ${how} The shoulder stays exactly where it is in the reference image, same sleeve, same skin, same size and light. Nothing else in the picture: no head, no body, no other arm; transparent everywhere else.`;
const CLAUDE_PARTS = {
  govde: 'Edit this figure: remove BOTH arms completely, from the shoulder seams down, including the sleeves and the hands. Where an arm covered the clothes, paint that cloth in so the side of the body is complete; where there was only background behind an arm, leave it transparent. Head, hair, face, glasses, torso, legs and shoes stay.',
  'kol-sol': ARM('LEFT'),
  'kol-sag': ARM('RIGHT'),
  bas: `Keep ONLY the head: all of the hair and what is worn on it, the face, the glasses and the neck down to the collar, with the bottom of the neck rounded off. ${GONE}`,
};
const LAYERS = [];
for (const wear of ['hirka', 'topuz', 'kis', 'pijama']) for (const [part, text] of Object.entries(CLAUDE_PARTS)) LAYERS.push([`claude-${wear}`, part, text]);
LAYERS.push(
  ['claude-hirka', 'kol-sag-selam', BENT('raised and bent at the elbow, the forearm pointing up beside the head, the open palm facing the viewer with spread fingers, as in a friendly wave.')],
  ['claude-hirka', 'kol-sag-agiz', BENT('bent sharply at the elbow so that the loosely curled hand rests in front of the mouth, as when giggling behind the hand or holding a cookie to the lips.')],
  ['claude-hirka', 'bacak', `Keep ONLY the two legs: the tights and the boots, and continue each leg straight upward to the hip as if the skirt were not there, with a rounded top. ${GONE}`],
  // En çok giyilen iki kıyafet de el sallasın, kıkırdasın, adım atsın. Kol tek başına istenir: önceki, hırkanın ön şeridini de getirmişti
  ...['kis', 'pijama'].flatMap(wear => [
    [`claude-${wear}`, 'kol-sag-selam', `${BENT('raised and bent at the elbow, the forearm pointing up beside the head, the open palm facing the viewer with spread fingers, as in a friendly wave.')} Only the sleeve and the hand of this one arm: no part of the coat or shirt front, no collar, no scarf.`],
    [`claude-${wear}`, 'kol-sag-agiz', `${BENT('bent sharply at the elbow so that the loosely curled hand rests in front of the mouth, as when giggling behind the hand.')} Draw the whole arm from the shoulder: upper arm, elbow, forearm and hand, and nothing of the body.`],
    [`claude-${wear}`, 'bacak', `Keep ONLY the two legs with what they wear and the shoes, and continue each leg straight upward to the hip as if the clothes above did not cover it, with a rounded top. ${GONE}`],
  ]),
  ['yak', 'govde', `Edit this figure: remove the whole head with the horns, the ears and the fringe, and remove all four legs below the belly fur. Paint in the shaggy chest and shoulder fur that the head covered, so the body is a complete shaggy barrel with its tail. Where there was only background, leave it transparent.`],
  ['yak', 'bas', `Keep ONLY the head: horns, ears, fringe with the golden star, eyes, muzzle and tongue, with the shaggy fur around it complete and rounded at the back as if it continued over the neck. ${GONE}`],
  ['yak', 'bacak-on', `Keep ONLY the two FRONT legs, from where they come out of the belly fur down to the hooves, each with a complete rounded shaggy top as if it continued under the body. ${GONE}`],
  ['yak', 'bacak-arka', `Keep ONLY the two BACK legs, from where they come out of the belly fur down to the hooves, each with a complete rounded shaggy top as if it continued under the body; paint in the parts the front legs covered. ${GONE}`],
  ['kedi', 'govde', `Edit this figure: remove the whole head with the ears, remove the tail, and remove the front leg on the RIGHT side of the picture from the shoulder to the paw. Paint in the chest fur, the bow tie and the body that they covered, so the sitting body is complete. Where there was only background, leave it transparent.`],
  ['kedi', 'bas', `Keep ONLY the head: ears, face, whiskers and cheek fur, rounded at the bottom as if it continued into the neck. No bow tie. ${GONE}`],
  ['kedi', 'kuyruk', `Keep ONLY the tail, complete from its tip to a rounded base as if it continued behind the body; paint in the part of the base that the body covered. ${GONE}`],
  ['kedi', 'pati', `Keep ONLY the front leg on the RIGHT side of the picture, from a complete rounded shoulder down to the paw. ${GONE}`],
);
for (const [who, part, text] of LAYERS) jobs.push({ name: `katman-${who}-${part}`, level: 1, asked: true, refs: [made(`${who}-dur`)], text: `${text} ${PART}` });
for (const who of ['claude-hirka', 'claude-topuz', 'claude-kis', 'claude-pijama', 'yak', 'kedi']) jobs.push({ name: `katman-${who}-bas-kirp`, level: 2, asked: true, refs: [made(`katman-${who}-bas`)], text: SHUT });
// Katmanla olmayanlar: bütün resim
const WHOLE = {
  'yak-otur': ['yak-dur', 'yak', 'has just sat down on its bottom with a thump: sitting upright like a toddler, back legs stretched forward and apart with the hooves towards the viewer, front legs resting on the belly, a surprised happy face.'],
  'kedi-yala': ['kedi-dur', 'black cat', 'is sitting and washing: one front paw lifted to its mouth, the pink tongue licking the paw, eyes contentedly closed.'],
  'kedi-gerin': ['kedi-dur', 'black cat', 'is doing a long cat stretch seen from the front and slightly from the side: front paws stretched far forward and chest low to the ground, bottom and tail high in the air, mouth open in a big yawn, eyes closed.'],
};
for (const [name, [ref, who, how]] of Object.entries(WHOLE)) jobs.push({ name, level: 1, asked: true, refs: [made(ref)], text: `The same 3D chibi ${who} figure as in the reference image, which now ${how} Same face, fur, colours, bow or star, proportions and size; paws or hooves on the same ground line. ${LOOK} ${CLEAN}` });

const key = execFileSync('powershell', ['-NoProfile', '-Command', "[Environment]::GetEnvironmentVariable('GEMINI_API_KEY','User')"]).toString().trim();
if (!key) throw new Error('GEMINI_API_KEY yok');
const image = async f => ({ type: 'image', mime_type: 'image/png', data: (await sharp(f).resize({ width: 1344, withoutEnlargement: true }).png().toBuffer()).toString('base64') });

async function make({ name, refs, text, card, square, room }) {
  const body = JSON.stringify({ model: 'gemini-nano-banana-3', input: [{ type: 'text', text }, ...(await Promise.all(refs.map(image)))], response_format: room ? { type: 'image', background: 'opaque', mime_type: 'image/png', aspect_ratio: '16:9', image_size: '2K' } : card ? { type: 'image', background: 'opaque', mime_type: 'image/png', aspect_ratio: '3:4', image_size: '2K' } : { type: 'image', background: 'transparent', mime_type: 'image/png', aspect_ratio: square ? '1:1' : '4:5', image_size: '1K' } });
  for (let turn = 1; ; turn++) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', { method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json', 'Api-Revision': '2026-05-20' }, body });
    const d = await r.json().catch(() => ({}));
    let found = null;
    const walk = x => {
      if (Array.isArray(x)) x.forEach(walk);
      else if (x && typeof x === 'object') {
        if (typeof x.data === 'string' && String(x.mime_type ?? '').startsWith('image/')) found = x;
        Object.values(x).forEach(walk);
      }
    };
    if (r.ok) walk(d);
    if (found) {
      writeFileSync(made(name), Buffer.from(found.data, 'base64'));
      appendFileSync(`${OUT}/kayit.jsonl`, JSON.stringify({ name, usage: d.usage }) + '\n');
      return console.log('tamam', name);
    }
    // Yalnızca geçici hatalar yeniden denenir; para biterse ya da istek reddedilirse durur
    if (turn < 4 && (r.status === 429 || r.status >= 500)) await new Promise(go => setTimeout(go, turn * 15000));
    else return console.log('HATA', name, r.status, JSON.stringify(d.error ?? d).replaceAll(key, '***').slice(0, 300));
  }
}

const only = process.argv.slice(2);
for (const level of [0, 1, 2]) {
  const todo = jobs.filter(j => j.level === level && !existsSync(made(j.name)) && (only.length ? only.some(o => j.name.includes(o)) : !j.asked));
  const work = async () => { for (let j; (j = todo.shift()); ) await (j.refs.every(f => existsSync(f)) ? make(j) : console.log('referans yok', j.name)); };
  await Promise.all([work(), work(), work(), work()]);
}
console.log('toplam', readFileSync(`${OUT}/kayit.jsonl`, 'utf8').trim().split('\n').length, 'çağrı');
