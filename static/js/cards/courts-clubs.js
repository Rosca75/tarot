// Clubs, the people of the Paris gardens: gardener, merry-go-round rider, flower seller,
// market gardener.

import { INKS as K, SKIN, c, crown, diadem, e, face, fist, g, l, neck, p, sleeve } from './courts-kit.js';

/** A round flower with petals. */
const flower = (x, y, r, petal, heart = K.lamp, n = 6) =>
  g(`translate(${x} ${y})`, ...Array.from({ length: n }, (_, i) => e(0, -r * 0.62, r * 0.4, r * 0.52, petal).replace('translate(0 ', `rotate(${(360 / n) * i}) translate(0 `)), c(0, 0, r * 0.36, heart));
const leaf = (x, y, size, turn, ink = K.green, vein = K.pine) =>
  g(`translate(${x} ${y}) rotate(${turn}) scale(${size / 20})`, p('M0 0Q-9-9 0-22Q9-9 0 0Z', ink), p('M0 0Q9-9 0-22Z', vein));

// Valet: the gardener of the Luxembourg, straw hat and watering can.
function gardener() {
  const tone = SKIN.cocoa;
  const hedge = p('M0 112Q26 92 52 108V80Q66 58 80 72Q90 56 104 70Q118 52 134 68Q150 52 164 70Q180 56 200 74V206H0Z', '#8CC79C');
  const shirt = p('M54 214C52 166 72 142 98 134H144C170 142 190 166 188 214Z', K.paper) + p('M124 134H144C170 142 190 166 188 214H124Z', K.grey) + l('M64 170Q82 176 96 174M150 174Q168 174 182 166', K.lime, 3.6) + l('M60 184Q82 190 96 188M150 188Q168 188 186 180', K.lime, 3.6);
  const bib = p('M92 136L104 134L106 160H138L140 134L152 136L156 214H86Z', K.green) + p('M122 160H138L140 134L152 136L156 214H122Z', K.pine) + c(107, 164, 3.4, K.lamp) + c(137, 164, 3.4, K.gold) + l('M108 178H136V190', K.lime, 2);
  const kerchief = p('M103 133Q122 145 141 133L144 144Q122 156 100 144Z', K.red) + p('M122 139Q133 138 141 133L144 144Q134 150 122 150Z', K.brick);
  const hat = p('M62 62Q92 38 122 40Q154 38 184 60Q172 72 150 64Q122 54 96 66Q74 74 62 62Z', K.lamp) + p('M122 40Q154 38 184 60Q172 72 150 64Q136 58 122 58Z', K.gold)
    + p('M92 50C92 22 104 16 122 16C142 16 152 24 152 50Q122 38 92 50Z', K.lamp) + p('M124 16C142 16 152 24 152 50Q138 44 124 43Q134 30 124 16Z', K.gold) + p('M92 50Q122 38 152 50L152 40Q122 28 92 41Z', K.green) + p('M124 34.5Q138 35 152 40V50Q138 44 124 43Z', K.pine)
    + l('M102 24Q112 20 122 21M74 58Q90 50 104 48M140 48Q158 50 170 57', K.bronze, 1.5, 'opacity=".6"') + flower(98, 40, 11, K.paper, K.gold, 7);
  const can = l('M40 142Q44 119 58 119Q71 119 74 142', K.steel, 4.6) + p('M44 184L22 146L28.5 142L48 164Z', K.steel) + p('M16 151L33 141L30 135L12 146Z', K.zinc) + p('M38 142H76L79 200H35Z', K.steel) + p('M58 142H76L79 200H58Z', '#55697A') + e(57, 142, 19, 4.6, K.night) + l('M37.5 157H76.5M36.5 178H78', K.zinc, 2.4);
  const water = l('M17 157V164M24 154V160M17 171V176M25 167V174', K.enamel, 2.6);
  const arm = p('M96 136C86 140 78 134 66 120L58 128C68 146 80 156 98 158Z', K.paper) + p('M98 158C80 156 68 146 58 128L61 125C71 141 82 151 98 158Z', K.grey) + g('translate(63 123) rotate(47)', p('M-4-8.5H4V8.5H-4Z', K.lime));
  return p('M0 0H200V206H0Z', '#CBE8D2') + c(168, 34, 15, K.lamp) + hedge + shirt + can + water + arm + neck(122, 138, tone, 12) + kerchief + bib
    + g('translate(122 85)', face({ tone, eyes: 'open', mouth: 'grin', brow: [K.deep, 4, 1], jw: 16, ears: true })) + p('M95 66Q92 78 97 88L102 70ZM149 66Q152 78 147 88L142 70Z', K.deep) + hat + fist(56, 119, tone, 40, 1);
}

// Cavalier: a girl on the wooden horse of the Luxembourg merry-go-round.
function carouselRider() {
  const tone = SKIN.peach;
  const canopy = [0, 1, 2, 3, 4, 5, 6].map((i) => p(`M${50 + i * 22} 0H${72 + i * 22}V20Q${61 + i * 22} 34 ${50 + i * 22} 20Z`, i % 2 ? K.lamp : K.red)).join('') + [0, 1, 2, 3, 4, 5].map((i) => c(72 + i * 22, 22, 2.6, K.paper)).join('');
  const bulbs = [[66, 48], [182, 46], [186, 74], [64, 78], [178, 100]].map(([x, y]) => c(x, y, 5, '#FFE9A8') + c(x, y, 2.4, '#fff')).join('');
  const pole = p('M84 0H92V206H84Z', K.lamp) + p('M88.5 0H92V206H88.5Z', K.gold) + l(Array.from({ length: 14 }, (_, i) => `M85 ${i * 14 + 8}L91 ${i * 14 + 2}`).join(''), K.bronze, 2);
  const horse = p('M144 128Q168 116 184 128Q198 142 186 168Q184 150 172 146Q160 146 150 142Z', K.lamp) + p('M184 128Q198 142 186 168Q184 150 172 146Q178 136 184 128Z', K.gold)
    + p('M66 156L44 160L30 178L38 184L52 170L74 170ZM88 164L72 180L78 196L86 192L83 182L100 172ZM146 150L168 158L176 176L168 180L160 168L138 164Z', K.grey)
    + p('M50 108C40 106 32 114 28 124L15 142Q12 152 20 156Q28 158 36 150L50 146C52 160 60 172 78 173Q112 178 142 166C158 160 162 144 154 134C144 124 124 132 104 132C88 132 80 124 74 114C68 106 60 106 50 108Z', K.paper)
    + p('M50 146C52 160 60 172 78 173Q112 178 142 166C158 160 162 144 154 134Q152 156 120 158Q80 162 62 146Q58 138 58 130Q54 140 50 146Z', K.grey)
    + p('M46 109L46 97Q55 100 57 109Z', K.grey) + p('M52 106C62 102 74 108 80 120Q86 128 96 132Q84 138 74 132Q62 126 60 116Q56 110 52 106Z', K.lamp) + p('M66 112Q74 114 80 122Q86 128 96 132Q84 138 74 132Q70 122 66 112Z', K.gold)
    + e(38, 124, 3.1, 4, K.night, 20) + c(37, 122.6, 1.1, '#fff') + e(20, 147, 1.9, 2.8, K.night, 30) + l('M22 153Q28 152 32 148', K.night, 1.8) + c(35, 136, 4, K.pink)
    + l('M29 126Q38 134 40 148M42 112Q48 128 47 146', K.red, 3.2) + c(39.5, 146, 3, K.lamp)
    + p('M96 130Q118 136 140 128Q146 146 138 156Q118 162 100 158Q92 146 96 130Z', K.red) + p('M118 133Q130 132 140 128Q146 146 138 156Q128 160 118 160Z', K.brick) + l('M100 153Q118 157 137 151', K.lamp, 3) + flower(70, 152, 9, K.red, K.lamp, 5) + c(148, 146, 3.6, K.green);
  const leg = p('M104 128Q124 122 136 130Q130 146 116 146L112 160L102 158Q100 146 104 128Z', K.enamel) + p('M99 156L113 158L112 168H92Q92 162 99 160Z', K.red);
  const dress = p('M108 98Q124 90 140 98Q152 120 154 136Q128 146 98 134Q104 114 108 98Z', K.green) + p('M126 94Q134 95 140 98Q152 120 154 136Q142 141 128 140Q134 114 126 94Z', K.pine) + p('M108 100Q124 112 141 100L139 94H110Z', K.paper) + p('M125 106Q134 105 141 100L139 94H125Z', K.grey);
  const arm = p('M108 102Q120 104 114 114L96 116L88 112L88 105L100 106Z', K.green) + p('M114 114L96 116L88 112Q106 112 112 104Q118 106 114 114Z', K.pine);
  const tails = p('M92 70Q74 66 72 84Q74 98 64 100Q82 106 90 92Q94 82 96 78Z', K.rust) + p('M152 66Q172 58 178 74Q180 88 192 88Q178 100 164 90Q154 82 150 78Z', K.wood) + c(93, 73, 5, K.red) + c(152, 70, 5, K.brick);
  const hair = p('M92 72C86 40 102 26 122 26C144 26 160 42 152 72Q148 56 134 52Q118 60 100 54Q94 60 92 72Z', K.rust) + p('M124 26C144 26 160 42 152 72Q148 56 134 52Q138 40 124 26Z', K.wood) + p('M122 28Q110 14 104 22Q104 32 122 32Q138 34 142 24Q138 14 122 28Z', K.red) + p('M122 28Q138 14 142 24Q138 34 122 32Z', K.brick);
  return p('M0 0H200V206H0Z', '#CBE8D2') + c(120, 90, 84, '#B4DBBE') + bulbs + canopy + tails + horse + leg + dress + pole
    + g('translate(122 72) scale(.96)', face({ tone, eyes: 'open', mouth: 'grin', dx: -3, brow: [K.rust, 3, 1], w: 28, jw: 18, chin: 29, nose: 0.75, ears: false, gap: 12 })) + hair + arm + fist(88, 109, tone, 0, 0.85);
}

// Dame: the flower seller, crowned with her own flowers.
function florist() {
  const tone = SKIN.rose;
  const rays = Array.from({ length: 16 }, (_, i) => p('M-7-62L0-150L7-62Z', '#CBE8D2', `transform="translate(122 84) rotate(${i * 22.5})"`)).join('');
  const back = p('M122 34C90 32 78 58 80 90C82 122 66 136 60 158Q84 176 104 160H142Q166 176 186 156C178 136 162 122 164 90C166 58 154 34 122 34Z', K.deep) + p('M124 34C154 34 166 58 164 90C162 122 178 136 186 156Q166 176 142 160Z', '#080F1D');
  const dress = p('M60 214C62 176 80 158 100 148Q122 172 144 148C164 158 184 176 184 214Z', K.green) + p('M122 160Q134 158 144 148C164 158 184 176 184 214H122Z', K.pine) + p('M100 148Q106 130 122 130Q138 130 144 148Q134 166 122 166Q110 166 100 148Z', tone.base) + p('M122 130Q138 130 144 148Q134 166 122 166Z', tone.dark)
    + p('M84 160Q92 148 100 146Q112 170 122 170Q134 168 144 146Q152 150 160 160Q146 180 122 182Q98 180 84 160Z', K.paper) + p('M122 170Q134 168 144 146Q152 150 160 160Q146 180 122 182Z', K.grey);
  const pendant = l('M108 143Q122 160 136 143', K.lamp, 1.8) + c(122, 155, 4.4, K.red);
  const front = p('M122 38C100 36 90 54 90 78Q92 90 88 100Q100 88 100 72Q112 66 122 52Q132 66 144 72Q144 88 156 100Q152 90 154 78C154 54 144 38 122 38Z', K.deep);
  const wreath = leaf(94, 60, 17, -70) + leaf(150, 60, 17, 70) + leaf(106, 46, 16, -30) + leaf(140, 46, 16, 30) + flower(94, 58, 11, K.pink, K.lamp, 5) + flower(151, 58, 11, K.pink, K.lamp, 5) + flower(107, 47, 12, K.paper, K.gold, 7) + flower(138, 47, 12, K.paper, K.gold, 7);
  const bouquet = p('M20 164L72 160L58 214H40Z', K.paper) + p('M50 162L72 160L58 214H50Z', K.grey)
    + leaf(22, 150, 26, -50, K.leaf, K.green) + leaf(70, 148, 26, 48, K.leaf, K.green) + leaf(46, 132, 24, -4, K.leaf, K.green) + leaf(60, 134, 22, 30, K.leaf, K.green)
    + flower(30, 134, 15, K.red, K.lamp, 6) + flower(58, 134, 13, K.lamp, K.bronze, 7) + flower(24, 156, 12, K.paper, K.gold, 7) + flower(48, 152, 16, K.pink, K.red, 6) + flower(70, 154, 12, K.red, K.lamp, 5);
  const arm = sleeve(58, 180, 104, 206, 14, [tone.base, tone.dark]);
  return p('M0 0H200V206H0Z', '#B4DBBE') + rays + back + dress + neck(122, 139, tone, 10.5, 26, 8) + pendant
    + g('translate(122 84)', face({ tone, eyes: 'lash', mouth: 'lips', brow: [K.deep, 2.8, 0], jw: 13, chin: 32, ears: false })) + front + diadem(122, 50, 21, 24, 0, K.green) + wreath + bouquet + arm + fist(51, 176, tone, 26, 1.05);
}

// Roi: the market gardener, a leek for a sceptre.
function marketGardener() {
  const tone = SKIN.honey;
  const shelf = p('M150 92H200V98H150Z', K.wood) + c(166, 80, 12, K.orange) + c(186, 80, 12, K.rust) + c(176, 62, 12, K.orange) + leaf(166, 70, 9, 20) + leaf(177, 52, 9, 20) + p('M56 92H92V98H56Z', K.wood) + c(66, 81, 11, K.red) + leaf(67, 72, 9, -20) + p('M0 98H200V206H0Z', '#8CC79C');
  const coat = p('M46 214C46 166 64 142 92 134H150C178 142 196 166 196 214Z', K.green) + p('M124 134H150C178 142 196 166 196 214H122Z', K.pine) + p('M96 132L122 178L148 132Z', K.paper) + p('M122 178L148 132H122Z', K.grey) + p('M90 134L98 130L122 178L112 190Z', K.leaf) + p('M154 134L146 130L122 178L132 190Z', K.green);
  const beard = p('M90 76C84 112 92 148 122 166C152 148 160 112 154 76Q150 98 138 99Q122 92 106 99Q94 98 90 76Z', '#8B9AA5') + p('M130 96Q134 98 138 99Q150 98 154 76C160 112 152 148 122 166Q136 130 130 96Z', K.steel) + l('M106 118Q108 136 118 148M122 120V152M138 118Q136 136 128 146', K.zinc, 2.2)
    + p('M112 108Q122 112 132 107Q129 116 122 116Q115 116 112 108Z', K.wine) + p('M122 99Q108 90 98 103Q94 108 90 106Q96 116 110 110Q119 108 122 103Q125 108 134 110Q148 116 154 106Q150 108 146 103Q136 90 122 99Z', K.zinc) + p('M122 99Q136 90 146 103Q150 108 154 106Q148 116 134 110Q125 108 122 103Z', '#8B9AA5');
  const hair = p('M92 48Q84 72 90 90L97 80V52Z', '#8B9AA5') + p('M152 48Q160 72 154 90L147 80V52Z', K.steel);
  const leek = g('translate(38 164) rotate(-7)', p('M-5-10Q-22-30-22-54Q-12-44-6-28Q-10-48-2-62Q6-46 4-28Q10-46 22-52Q22-30 7-10Z', K.green), p('M1-10Q4-34-2-62Q6-46 4-28Q10-46 22-52Q22-30 7-10Z', K.pine), p('M-6-14H7L8 40Q8 46 1 46Q-6 46-6 40Z', K.paper), p('M1-14H7L8 40Q8 46 1 46Z', '#CFE3B4'), p('M-6-14H7L7.5 4Q0 10-6 4Z', K.lime));
  const arm = p('M74 214C70 200 64 192 54 184L30 192C34 204 42 214 48 226Z', K.green) + p('M52 180L58 186L36 198L30 190Z', K.leaf);
  return p('M0 0H200V206H0Z', '#CBE8D2') + shelf + coat + neck(122, 138, tone, 14)
    + g('translate(122 80)', face({ tone, w: 29, jw: 22, eyes: 'open', mouth: 'none', nose: 1.55, brow: ['#8B9AA5', 6, -1.5], chin: 33, gap: 12.5 })) + hair + beard + p('M92 61Q122 46 152 61L150 50H94Z', '#8B9AA5')
    + crown(122, 53, 30, 25, 0, K.green) + leaf(96, 53, 15, -62, K.leaf, K.green) + leaf(108, 56, 14, -50, K.leaf, K.green) + leaf(148, 53, 15, 62, K.leaf, K.green) + leaf(136, 56, 14, 50, K.leaf, K.green)
    + leek + arm + fist(40, 178, tone, -4, 1.15);
}

export const clubs = [gardener, carouselRider, florist, marketGardener];
