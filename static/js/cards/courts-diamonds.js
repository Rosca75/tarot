// Diamonds, the people who make things: painter, racing cyclist, dressmaker, accordionist.

import { INKS as K, SKIN, c, crown, diadem, e, face, fist, g, inside, l, neck, o, p, sleeve } from './courts-kit.js';

// Valet: the painter of Montmartre, big beret, palette on his arm.
function painter() {
  const tone = SKIN.honey;
  const BERET = 'M86 62C64 60 62 40 80 28C104 12 152 14 170 36C180 52 164 62 152 62Q120 48 86 62Z';
  const scene = p('M0 0H200V206H0Z', '#FFD688') + c(121, 82, 62, '#FFE9BC') + p('M0 134Q30 106 66 116Q120 92 200 112V206H0Z', '#F6BE62');
  const smock = p('M50 214C48 168 68 142 98 134H144C174 142 192 166 192 214Z', K.enamel) + p('M121 134H144C174 142 192 166 192 214H121Z', K.night)
    + c(92, 166, 5, K.orange) + c(150, 156, 4, K.red) + c(158, 163, 2.4, K.lamp);
  const bow = p('M120 142Q100 124 92 136Q90 156 112 152L104 176L116 170L120 150L128 170L140 172L130 150Q152 154 150 134Q140 124 120 142Z', K.red) + p('M120 142Q140 124 150 134Q152 154 130 150L140 172L128 170L120 150Z', K.brick) + c(120, 145, 5.4, K.red);
  const curls = [[92, 66, 8], [88, 78, 8], [92, 90, 7], [150, 66, 8], [154, 78, 8], [150, 90, 7]].map(([x, y, r]) => c(x, y, r, x > 120 ? K.deep : K.night)).join('');
  const beret = l('M112 19Q112 12 118 10', K.rust, 4.5) + p(BERET, K.orange) + inside('beret', BERET, p('M132 10H190V70H122V54Q148 44 132 10Z', K.rust)) + l('M84 36Q92 27 104 24', '#F9A66B', 3.4) + p('M84 66Q120 46 155 66L154 58Q120 40 85 59Z', K.night);
  const goatee = p('M114 115Q121 118.5 128 115L121 129Z', K.night) + p('M121 101Q113 95 106 101Q102 104 98 102Q103 109 112 107Q118 106 121 104Q124 106 130 107Q139 109 144 102Q140 104 136 101Q129 95 121 101Z', K.night);
  const board = p('M14 142C14 118 40 110 60 118C80 124 84 146 72 160C64 170 52 158 46 166C40 178 14 170 14 142Z', K.crust) + p('M60 118C80 124 84 146 72 160C64 170 52 158 46 166Q70 146 60 118Z', K.bake)
    + c(25, 138, 6, K.red) + c(36, 124.5, 5.8, K.lamp) + c(52, 123.5, 5.6, K.paper) + c(26, 154, 5.8, K.enamel) + c(66, 134, 5.6, K.green) + e(46, 144, 7, 5, '#C98A3C', -20);
  const thumb = p('M40 145Q41 138 48 138Q55 139 54 146Q52 150 46 149.5Q41 149 40 145Z', tone.base) + p('M48 138Q55 139 54 146Q52 150 46 149.5Q51 145 48 138Z', tone.dark);
  const brush = g('translate(172 150) rotate(-9)', l('M0 10V-34', K.wood, 4.6) + l('M-.8 8V-34', K.crust, 1.6), p('M-4.6-33H4.6L3.8-46H-3.8Z', K.steel) + p('M0-33H4.6L3.8-46H0Z', '#55697A'), p('M-4.4-45H4.4Q6-56 0-66Q-6-56-4.4-45Z', K.red) + p('M0-45H4.4Q6-56 0-66Z', K.brick));
  return scene + smock + neck(121, 138, tone) + bow + curls + g('translate(121 84) rotate(3)', face({ tone, eyes: 'open', mouth: 'none', brow: [K.night, 4, -1], jw: 14, chin: 32, ears: false }), p('M-20 7Q-14 3-9 5Q-6 8-11 10Q-17 9-20 13Q-23 10-20 7Z', K.enamel), l('M-4 24.5Q0 27 4.5 24', tone.line, 2)) + goatee + beret
    + sleeve(63, 176, 100, 194, 16, [K.night, K.deep], [K.red, K.brick]) + fist(55, 171, tone, 14, 1.05) + board + thumb + brush + sleeve(177, 159, 188, 200, 17, [K.enamel, '#113272'], [K.red, K.brick], true) + fist(174, 150, tone, 6, 1.1);
}

// Cavalier: the racing cyclist, down the hill in a harlequin jersey.
function cyclist() {
  const tone = SKIN.rose;
  const crowd = l('M56 100L92 82L122 100L150 80L200 104', '#F9C76B', 3) + [[72, 92], [104, 90], [138, 90], [166, 88], [186, 97]].map(([x, y], i) => p(`M${x - 6} ${y}L${x + 6} ${y}L${x} ${y + 14}Z`, i % 2 ? K.enamel : K.red)).join('');
  const wheel = (x, y) => o(x, y, 25, K.night, 5) + o(x, y, 21, K.paper, 2) + g(`translate(${x} ${y})`, l('M-20 0H20M0-20V20M-14-14L14 14M14-14L-14 14', K.zinc, 1.4)) + c(x, y, 4, K.night);
  const frame = l('M46 162L62 116', K.red, 5.5) + l('M64 122L104 154L128 114L66 126M104 154L154 144L128 114', K.red, 5.5) + l('M104 154L128 114M104 154L154 144', K.brick, 5.5) + l('M130 116L126 108', K.steel, 4.5) + p('M112 104Q126 100 142 104Q142 111 130 111Z', K.night)
    + l('M61 118L56 110Q46 108 42 116Q42 124 50 124', K.night, 4.5) + c(104, 154, 8.5, K.lamp) + c(104, 154, 3.4, K.night);
  const farLeg = p('M124 102Q128 126 112 138L104 160L96 157L102 132Q108 122 106 108Z', K.deep);
  const leg = p('M132 100Q136 116 118 124L96 128Q84 124 90 114L110 100Z', K.night) + p('M100 116Q88 112 84 122L88 140L97 139L98 128Q104 126 100 116Z', tone.base) + p('M100 116Q104 126 98 128L97 139L92.5 139.5Q92 124 100 116Z', tone.dark) + p('M87 138L98 137L99 146H88Z', K.paper) + p('M80 146Q86 142 100 145V152H80Z', K.deep) + l('M82 154H102', K.steel, 3);
  const JERSEY = 'M92 86Q112 78 132 84Q148 94 140 110Q126 118 108 110Q94 104 92 86Z';
  const jersey = p(JERSEY, K.enamel) + inside('jersey', JERSEY, p('M124 70H160V130H116Q134 100 124 70Z', K.night), l('M112 78Q124 98 118 122', K.paper, 11), l('M116 78Q128 98 122 122', K.grey, 3), l('M114 78Q126 98 120 122', K.orange, 4));
  const arm = p('M96 86Q110 86 108 98Q100 108 84 112L62 118L58 111L80 101Q90 96 96 86Z', tone.base) + p('M108 98Q100 108 84 112L62 118L60 114Q90 108 100 96Z', tone.dark) + p('M94 85Q112 84 109 98Q104 106 95 108L85 99Q92 95 94 85Z', K.enamel);
  const hair = p('M134 56Q146 62 142 82L130 78Z', K.bake);
  const cap = p('M84 52C82 26 98 16 114 17C136 18 146 34 142 58Q116 40 84 52Z', K.paper) + p('M118 17C136 19 146 34 142 58Q130 49 118 46Q128 32 118 17Z', K.grey) + p('M102 19Q96 32 98 47L107 45.5Q106 30 110 17Z', K.orange)
    + p('M84 53Q70 58 63 52Q61 45 70 42Q92 34 113 45Q97 46 84 53Z', K.orange) + p('M84 53Q70 58 63 52Q62 49 63.5 46.5Q74 50 90 46Q102 42 113 45Q97 46 84 53Z', K.rust);
  return p('M12 104H200V206H0Z', '#FFCB6E') + p('M12 150Q60 112 110 138Q160 104 200 128V206H0Z', '#F9BC55') + crowd + l('M160 30H188M170 44H198M168 60H184', K.paper, 3.4)
    + wheel(48, 163) + wheel(154, 144) + farLeg + frame + leg + jersey + neck(114, 90, tone, 9, 20) + hair + arm
    + g('translate(110 66) scale(.9)', face({ tone, eyes: 'open', mouth: 'grin', dx: -5, nose: 1.3, brow: [K.bake, 3.8, 1], jw: 15, chin: 31, ears: false }), e(24, 2, 5, 7.5, tone.dark)) + cap + fist(58, 114, { base: K.paper, dark: K.zinc, line: K.steel }, 60, 0.85);
}

// Dame: the dressmaker, tape round her neck and shears like a sceptre.
function dressmaker() {
  const tone = SKIN.peach;
  const GOWN = 'M50 214C50 172 70 150 97 141Q101 162 122 162Q143 162 147 141C174 150 192 172 192 214Z';
  const harlequin = [];
  for (let row = 0; row < 5; row++) for (let col = 0; col < 9; col++) {
    const x = 46 + col * 20 + (row % 2 ? 10 : 0);
    const y = 144 + row * 14;
    harlequin.push(p(`M${x} ${y - 14}L${x + 10} ${y}L${x} ${y + 14}L${x - 10} ${y}Z`, (row + col) % 2 ? (x > 122 ? K.night : K.enamel) : x > 122 ? K.rust : K.orange));
  }
  const gown = p(GOWN, K.orange) + p('M122 162Q143 162 147 141C174 150 192 172 192 214H122Z', K.rust) + inside('gown', GOWN, ...harlequin);
  const chest = p('M96 142Q106 131 122 131Q138 131 148 142Q144 163 122 163Q100 163 96 142Z', tone.base) + p('M122 131Q138 131 148 142Q144 163 122 163Z', tone.dark) + l('M97 142Q101 162.5 122 162.5Q143 162.5 147 142', K.paper, 3);
  const tape = l('M100 137Q92 166 104 212', K.lamp, 9.5) + l('M144 137Q152 166 142 212', K.gold, 9.5) + l('M96.5 150H101M95.5 158H100M96 166H101M97 174H102M98.5 182H104M100 190H105M145 150H149.5M146 158H151M145.5 166H150.5M144.5 174H149.5M143.5 182H148.5', K.night, 1.7);
  const bun = c(122, 26, 17, K.brick) + p('M122 9A17 17 0 0 1 122 43Q134 26 122 9Z', K.wine) + l('M98 14L148 34', K.steel, 3) + c(98, 14, 4, K.lamp) + l('M112 20Q122 14 132 20M110 28Q122 22 134 29', K.wine, 1.8);
  const hair = p('M122 34C92 34 82 58 86 84Q88 100 96 104L100 74Q108 66 122 58Q136 66 144 74L148 104Q156 100 158 84C162 58 152 34 122 34Z', K.brick) + p('M124 34C152 34 162 58 158 84Q156 100 148 104L144 74Q136 66 122 58Q132 46 124 34Z', K.wine);
  const glasses = l('M94 70L92 80Q96 92 106 91Q117 90 118 79Q110 71 94 70ZM150 70L152 80Q148 92 138 91Q127 90 126 79Q134 71 150 70ZM118 79Q122 76 126 79', K.night, 2.8);
  const shears = g('translate(37 150) rotate(-8)', p('M-3 6L-15-40Q-2-30 5 2Z', K.zinc) + p('M3 6L15-40Q2-30-5 2Z', K.paper) + l('M15-40Q2-30-5 2', K.steel, 1.2) + c(0, 0, 3, K.night), o(-9, 18, 9, K.red, 5.5) + o(10, 18, 9, K.brick, 5.5));
  const arm = sleeve(54, 181, 90, 206, 16, [K.enamel, K.night], [K.paper, K.grey]);
  return c(122, 80, 62, '#FFE9BC') + [[175, 32, 10, K.orange, K.rust], [178, 60, 7, K.enamel, K.night], [70, 86, 6.5, K.red, K.brick]].map(([x, y, r, ink, hole]) => c(x, y, r, ink) + o(x, y, r * 0.72, hole, 1.4) + [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => c(x + i * r * 0.24, y + j * r * 0.24, r * 0.13, hole)).join('')).join('') + gown + bun + chest + neck(122, 138, tone, 10.5, 26, 9) + tape
    + g('translate(122 82)', face({ tone, eyes: 'open', mouth: 'lips', brow: [K.wine, 2.8, 0], jw: 13, chin: 33, ears: false })) + hair + glasses + diadem(122, 52, 29, 21, 0, K.enamel)
    + c(94, 111, 3.8, K.enamel) + c(150, 111, 3.8, K.night) + shears + arm + fist(45, 178, tone, 24, 1.1);
}

// Roi: the accordionist of the bal musette.
function accordionist() {
  const tone = SKIN.clay;
  const lamps = l('M54 30Q90 54 126 26Q162 54 204 22', K.enamel, 2) + [[72, 41, K.red], [92, 44, K.lamp], [111, 37, K.enamel], [144, 39, K.lamp], [164, 44, K.red], [184, 36, K.enamel]].map(([x, y, ink]) => c(x, y + 5, 6, ink) + c(x - 2, y + 3, 1.7, '#fff')).join('');
  const SHIRT = 'M54 214C52 164 74 140 100 134H144C170 140 192 164 190 214Z';
  const stripes = [142, 154, 166, 178, 190, 202].map((y) => l(`M40 ${y}Q122 ${y + 14} 200 ${y}`, K.enamel, 5)).join('');
  const shirt = p(SHIRT, K.paper) + inside('shirt', SHIRT, stripes, p('M124 120H200V214H124Z', K.night, 'fill-opacity=".22"'));
  const straps = p('M84 142L96 136L104 190H88Z', K.rust) + p('M160 142L148 136L140 190H156Z', K.wood);
  const kerchief = p('M96 132Q122 150 148 132L150 142Q138 152 126 152L122 164L116 152Q104 150 94 142Z', K.red) + p('M122 146Q136 142 148 132L150 142Q138 152 126 152L122 164Z', K.brick);
  const beard = p('M92 82C90 108 98 126 122 128C146 126 154 108 152 82Q148 98 138 98Q122 92 106 98Q96 98 92 82Z', K.deep) + p('M112 107Q122 111 132 106Q130 116 122 116Q114 116 112 107Z', '#7A1A24') + p('M113 107Q122 110.5 131 106.5L129.5 110Q122 112 114.5 110Z', '#fff')
    + p('M122 98Q110 92 102 103Q112 109 122 104Q132 109 142 103Q134 92 122 98Z', K.night);
  const hair = p('M94 48Q88 74 92 92L99 82L102 50ZM150 48Q156 74 152 92L145 82L142 50Z', K.deep);
  const folds = [0, 1, 2, 3, 4, 5, 6].map((i) => p(`M${66 + i * 11.5} ${152 - i * 2}L${77.5 + i * 11.5} ${146 - i * 2}V214H${66 + i * 11.5}Z`, i % 2 ? K.brick : K.red) + l(`M${77.5 + i * 11.5} ${146 - i * 2}V214`, K.lamp, 1.8)).join('');
  const left = p('M22 150Q22 143 30 142L62 137Q70 136 70 144V214H22Z', K.enamel) + p('M50 139L62 137Q70 136 70 144V214H50Z', K.night) + [[31, 153], [31, 164], [31, 175], [31, 186], [42, 151], [42, 162], [42, 173], [42, 184]].map(([x, y]) => c(x, y, 3, K.paper)).join('') + l('M55 148V204', K.lamp, 2);
  const right = p('M146 132Q146 124 154 123L180 119Q190 118 190 127V214H146Z', K.enamel) + p('M176 119.5L180 119Q190 118 190 127V214H176Z', K.night) + p('M156 131L186 126V180L156 186Z', K.paper) + l('M156 140L186 135M156 149L186 144M156 158L186 153M156 167L186 162M156 176L186 171', K.zinc, 1.6) + l('M158 139.7L171 137.5M158 148.7L171 146.5M158 166.7L171 164.5M158 175.7L171 173.5', K.night, 4.4);
  return p('M0 0H200V206H0Z', '#FFD688') + c(122, 86, 60, '#FFE9BC') + lamps + shirt + neck(122, 136, tone, 14) + kerchief + straps
    + g('translate(122 78)', face({ tone, w: 28, jw: 21, eyes: 'glad', mouth: 'calm', nose: 1.3, brow: [K.deep, 5, 1], chin: 33 })) + hair + beard + p('M94 60Q122 46 150 60L148 48H96Z', K.deep) + crown(122, 51, 29, 24, 0, K.enamel)
    + folds + left + right + fist(26, 168, tone, 80, 1.1) + fist(188, 150, tone, 76, 1.1);
}

export const diamonds = [painter, cyclist, dressmaker, accordionist];
