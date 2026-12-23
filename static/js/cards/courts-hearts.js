// Hearts, the people who feed the city: cafe waiter, scooter courier, baker, chef.

import { INKS as K, SKIN, c, crown, diadem, e, face, fist, g, inside, l, neck, p, sleeve } from './courts-kit.js';

// Valet: the waiter, tray up, coffee still steaming.
function waiter() {
  const tone = SKIN.peach;
  const awning = [0, 1, 2, 3, 4, 5].map((i) => p(`M${56 + i * 24} 0H${80 + i * 24}V32Q${68 + i * 24} 46 ${56 + i * 24} 32Z`, i % 2 ? K.paper : K.red)).join('');
  const shirt = p('M62 212C58 164 74 140 100 134H146C172 140 188 164 184 212Z', K.paper) + p('M124 134H146C172 140 188 164 184 212H124Z', K.grey);
  const vest = p('M90 138L100 134L122 176L146 134L158 138C164 160 164 190 162 212H84C82 190 82 160 90 138Z', K.wine) + p('M122 176L146 134L158 138C164 160 164 190 162 212H122Z', '#4A0E15')
    + c(122, 182, 2.4, K.lamp) + l('M96 158L104 170', K.lamp, 2.2);
  const tie = p('M122 142L104 132V152ZM122 142L140 132V152Z', K.night) + c(122, 142, 4.4, K.deep);
  const hair = p('M96 74C90 44 104 34 128 34C150 34 158 50 152 76Q150 62 142 56Q118 60 106 50Q98 58 96 74Z', K.night) + p('M130 34C150 34 158 50 152 76Q150 62 142 56Q136 58 128 57Q136 46 130 34Z', K.deep) + l('M106 48Q112 40 124 40', K.enamel, 2.4);
  const moustache = p('M122 101Q112 94 104 101Q98 105 94 100Q91 95 95 92Q86 92 88 101Q92 111 106 108Q117 107 122 104Q127 107 138 108Q152 111 156 101Q158 92 149 92Q153 95 150 100Q146 105 140 101Q132 94 122 101Z', K.night);
  const cup = p('M24 126H52Q52 146 42 148H34Q24 146 24 126Z', K.paper) + p('M40 126H52Q52 146 42 148H40Z', K.grey) + l('M52 130Q61 130 58 137Q55 142 49 141', K.grey, 3.2) + e(38, 126, 14, 3.4, K.bake) + p('M20 149H56Q50 154 38 154Q26 154 20 149Z', K.paper)
    + l('M33 119Q28 114 33 109M43 119Q38 114 43 109', K.paper, 2.8);
  const tray = p('M12 154H72Q70 162 42 162Q14 162 12 154Z', K.steel) + p('M12 154H72L71 157H13Z', K.paper);
  const arm = sleeve(56, 176, 92, 206, 19, [K.paper, K.grey]) + g('translate(56 176) rotate(40)', p('M-1-11H7V11H-1Z', '#fff'), l('M7.5-10V10', K.zinc, 1.6), c(3, -4, 1.8, K.lamp));
  const palm = p('M22 162H56Q62 163 62 170Q62 182 52 182Q40 182 34 171Q24 170 22 162Z', tone.base) + p('M50 162H56Q62 163 62 170Q62 182 52 182Q46 182 42 179Q54 176 50 162Z', tone.dark) + l('M30 165.5Q36 167 42 165.5', tone.line, 1.2, 'opacity=".55"');
  return c(122, 84, 58, '#FCE1D6') + awning + shirt + neck(122, 136, tone) + vest + tie
    + g('translate(122 82)', face({ tone, eyes: 'side', mouth: 'none', brow: [K.night, 4, -0.5], jw: 14, chin: 34 })) + hair + moustache + palm + arm + tray + cup;
}

// Cavalier: the courier, downhill on her red scooter, scarf in the wind, baguettes aboard.
function courier() {
  const tone = SKIN.honey;
  const wind = l('M176 84H196M182 98H200M64 26H88M62 40H76', K.paper, 3.4);
  const wheels = [[44, 170], [158, 151]].map(([x, y]) => c(x, y, 18.5, K.night) + c(x, y, 10, K.zinc) + c(x, y, 4, K.night)).join('');
  const box = g('rotate(-9 160 110)', p('M150 82L156 40L163 41L160 84ZM160 82L170 36L177 38L170 84Z', K.crust) + p('M159 41L163 41L160 84L156 84ZM173 37L177 38L170 84H166Z', K.bake) + l('M154 56L160 59M153 66L159 69M165 54L172 57M163 64L170 67', '#FBE0AE', 2.2),
    '<rect x="142" y="80" width="42" height="34" rx="4" fill="#FFC53D"/>', p('M164 80H180Q184 80 184 84V110Q184 114 180 114H164Z', K.gold), p('M163 106Q152 97 154 91Q158 86 163 92Q168 86 172 91Q174 97 163 106Z', K.red));
  const body = p('M108 126Q112 118 126 118H170Q186 122 186 146Q186 152 178 152H176Q172 130 156 131Q138 132 138 158L70 171Q62 172 60 162L56 128L68 124L76 154L104 149Z', K.red)
    + p('M186 146Q186 152 178 152H176Q172 130 156 131Q138 132 138 158L104 165L104 149Q124 146 126 132Q148 122 184 134Z', K.brick)
    + p('M46 124L60 120L78 158L62 163Q48 148 46 124Z', K.red) + p('M54 122L60 120L78 158L68 161Q58 144 54 122Z', K.brick) + p('M24 164Q24 146 42 146Q58 146 64 162Q46 152 24 164Z', K.red)
    + p('M104 119Q106 111 118 111H146Q152 112 150 119Z', K.night) + p('M36 122Q36 109 52 109L68 112Q70 122 64 128L46 131Q36 131 36 122Z', K.red) + p('M52 109L68 112Q70 122 64 128L54 130Q60 120 52 109Z', K.brick) + e(41, 121, 5.5, 8.5, K.lamp, 6) + e(39.5, 119, 2, 3.5, '#fff', 6) + l('M60 112L80 98', K.steel, 4.4) + l('M52 109L48 102', K.steel, 2.6);
  const legs = p('M112 112H142Q140 130 122 134L104 137L106 154L92 157L86 134Q86 126 96 123Z', K.enamel) + p('M142 112Q140 130 122 134L104 137L106 154L99 155.5L96 132Q124 126 126 112Z', K.night) + p('M84 154Q86 148 107 148V160L82 165Q80 160 84 154Z', K.paper) + l('M82 164L107 159', K.steel, 2.6);
  const jacket = p('M104 96Q124 88 138 98Q148 108 144 122Q126 130 108 122Q102 110 104 96Z', K.lamp) + p('M126 92Q134 94 138 98Q148 108 144 122Q134 127 124 126Q132 108 126 92Z', K.gold);
  const arm = p('M108 98Q118 98 118 108Q108 122 92 108L82 101L87 92L96 98Q102 101 108 98Z', K.lamp) + p('M118 108Q108 122 92 108L83 102Q104 114 113 106Q117 104 118 108Z', K.gold);
  const scarf = p('M126 92Q148 84 158 94Q170 102 182 92Q178 108 160 108Q146 106 126 104Z', K.paper) + p('M126 99Q148 94 160 102Q172 106 182 92Q178 108 160 108Q146 106 126 104Z', K.pink) + p('M96 90Q112 100 132 88L134 98Q114 108 98 100Z', K.paper) + p('M114 95Q126 94 132 88L134 98Q126 103 114 103Z', K.pink);
  const hair = p('M138 60Q158 74 148 100Q134 104 130 92Z', K.wine);
  const helmet = p('M82 58C78 28 94 14 114 14C136 14 150 30 146 62Q144 74 138 78Q134 62 128 54Q104 50 82 58Z', K.red) + p('M116 14C136 14 150 30 146 62Q144 74 138 78Q134 62 128 54Q124 53 118 52Q130 32 116 14Z', K.brick)
    + p('M96 18Q92 32 92 54L102 52Q102 30 108 14Q102 14 96 18Z', K.paper) + l('M82 47Q112 38 146 52', K.night, 4.5) + `<g transform="translate(103 43) rotate(-3)"><rect x="-22" y="-9" width="22" height="17" rx="7.5" fill="#C9E3F5"/><rect x="2" y="-9" width="22" height="17" rx="7.5" fill="#9CC4E4"/><rect x="-22" y="-9" width="22" height="17" rx="7.5" fill="none" stroke="#1B2A4A" stroke-width="3"/><rect x="2" y="-9" width="22" height="17" rx="7.5" fill="none" stroke="#1B2A4A" stroke-width="3"/><path d="M-17 1L-10-6M8 1L15-6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>`
    + l('M137 76Q134 94 114 97', K.wine, 3);
  return p('M0 0H200V206H0Z', '#F8BFAE') + c(170, 44, 30, '#FBD3C6') + c(188, 60, 30, '#FBD3C6') + wind + wheels + box + hair + legs + body + jacket + scarf
    + g('translate(111 67) scale(.93)', face({ tone, eyes: 'lash', mouth: 'grin', dx: -5, brow: [K.wine, 3.4, 1], jw: 15, chin: 31, ears: false, ink: K.night })) + helmet + arm + fist(82, 97, { base: K.paper, dark: K.zinc, line: K.steel }, 30, 0.85);
}

// Dame: the baker, diadem on her white scarf, an armful of baguettes.
function baker() {
  const tone = SKIN.cocoa;
  const dots = [];
  for (let y = 128; y < 210; y += 12) for (let x = 44; x < 196; x += 12) dots.push(c(x + ((y / 12) % 2 ? 6 : 0), y, 2.3, K.paper));
  const DRESS = 'M52 214C50 168 66 144 96 136H148C176 144 190 168 190 214Z';
  const dress = p(DRESS, K.red) + p('M122 136H148C176 144 190 168 190 214H122Z', K.brick) + inside('dress', DRESS, ...dots) + p('M102 146H122V170H102Z', K.red) + p('M122 146H142V170H122Z', K.brick);
  const apron = p('M92 137L101 135Q104 164 122 165Q140 164 143 135L152 137L160 214H82Z', K.paper) + p('M122 165Q140 164 143 135L152 137L160 214H122Z', K.grey);
  const collar = p('M96 137Q122 128 148 137Q142 158 122 158Q102 158 96 137Z', tone.base) + p('M122 132Q138 132 148 137Q142 158 122 158Z', tone.dark);
  const scarf = p('M122 24C92 24 82 46 86 74Q94 58 122 56Q150 58 158 74C162 46 152 24 122 24Z', K.paper) + p('M124 24C152 24 162 46 158 74Q150 58 122 56Q136 40 124 24Z', K.grey)
    + p('M150 34Q160 12 176 20Q184 34 160 44Q182 44 180 60Q168 68 152 50Z', K.paper) + p('M152 42Q166 30 178 26Q180 36 160 44Q182 44 180 60Q168 60 152 50Z', K.grey);
  const curls = [[88, 74, 7], [85, 86, 7], [90, 97, 6], [157, 74, 7], [160, 86, 7], [155, 97, 6]].map(([x, y, r]) => c(x, y, r, K.deep)).join('');
  const loaf = (x, y, turn) => g(`translate(${x} ${y}) rotate(${turn})`, '<rect x="-9" y="-56" width="18" height="112" rx="9" fill="#E0A04E"/>', p('M1-56Q9-55 9-47V47Q9 56 1 56Q5 0 1-56Z', K.bake), l('M-5-38L4-31M-5-20L4-13M-5-2L4 5M-5 16L4 23', '#FBE0AE', 3.4));
  const bread = loaf(24, 176, -14) + loaf(42, 172, -2) + loaf(60, 178, 10);
  const wrap = p('M20 166L74 164L84 214H22Z', K.paper) + p('M54 165L74 164L84 214H60Z', K.grey) + l('M23 184L77 181', K.red, 4.5);
  const arm = sleeve(72, 176, 124, 192, 15, [tone.base, tone.dark]);
  return c(122, 80, 64, '#FCE1D6') + g('translate(122 80)', ...[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => p('M-5-68L0-84L5-68Z', '#FCE1D6', `transform="rotate(${a})"`)))
    + dress + collar + apron + curls + neck(122, 136, tone, 13, 26, 9) + g('translate(122 82)', face({ tone, w: 28, jw: 19, eyes: 'lash', mouth: 'grin', brow: [K.deep, 3.4, -0.5], ears: false, chin: 31 })) + scarf
    + diadem(122, 58, 31, 23) + c(92, 104, 4, K.lamp) + c(153, 104, 4, K.gold) + bread + wrap + arm + fist(64, 173, tone, 12, 1.15);
}

// Roi: the chef, crown around his toque and the finest moustache of the Halles.
function chef() {
  const tone = SKIN.rose;
  const tiles = l('M56 40H200M56 72H200M56 104H200M12 136H200M76 0V40M116 0V40M156 0V40M96 40V72M176 40V72M76 72V104M156 72V104M176 104V136', '#FBD6CA', 2);
  const jacket = p('M46 214C44 166 64 142 94 136H146C176 142 194 166 194 214Z', K.paper) + p('M126 136H146C176 142 194 166 194 214H122Z', K.grey) + l('M126 150Q110 170 108 212', K.zinc, 2)
    + [160, 176, 192].map((y) => c(98, y, 3, K.red) + c(138, y - 2, 3, K.brick)).join('');
  const kerchief = p('M92 132Q120 148 148 132L152 142Q136 156 126 152L132 172L118 164L108 174L112 152Q98 152 88 142Z', K.red) + p('M122 144Q136 140 148 132L152 142Q136 156 126 152L132 172L118 164Z', K.brick);
  const toque = p('M92 50C76 46 78 24 96 24C100 8 118 8 122 14C130 6 148 10 150 24C168 24 168 46 152 50L150 62H94Z', K.paper) + p('M130 10C142 9 149 16 150 24C168 24 168 46 152 50L150 62H122Q138 40 130 10Z', K.grey) + l('M106 32L108 46M122 28V44M138 32L136 46', K.zinc, 2.2);
  const hair = p('M92 62Q88 78 94 93L99 84V64Z', K.orange) + p('M152 62Q156 78 150 93L145 84V64Z', K.rust);
  const tache = p('M122 101Q108 90 96 100Q88 108 78 100Q72 92 80 86Q66 84 66 98Q70 116 92 114Q112 114 122 106Q132 114 152 114Q174 116 178 98Q178 84 164 86Q172 92 166 100Q156 108 148 100Q136 90 122 101Z', K.orange)
    + p('M122 101Q136 90 148 100Q156 108 166 100Q172 92 164 86Q178 84 178 98Q174 116 152 114Q132 114 122 106Z', K.rust);
  const goatee = p('M112 117Q122 121 132 117Q130 132 122 134Q114 132 112 117Z', K.orange) + p('M122 119.5L132 117Q130 132 122 134Z', K.rust);
  const ladle = l('M36 206L32 146', K.steel, 5.5) + l('M34.5 206L30.5 146', K.paper, 1.8) + p('M14 124H56Q56 148 35 148Q14 148 14 124Z', K.steel) + p('M14 124H34Q32 140 35 148Q14 148 14 124Z', K.zinc) + e(35, 124, 21, 5, K.red) + e(31, 123, 9, 2, K.pink)
    + l('M28 114Q23 110 28 106M42 115Q37 111 42 107', K.paper, 2.6);
  const arm = p('M72 214C66 198 60 190 50 180L26 186C30 202 40 214 46 226Z', K.paper) + p('M26 180L50 175L54 186L28 192Z', K.red);
  return tiles + jacket + neck(122, 138, tone, 14) + kerchief
    + g('translate(122 84)', face({ tone, w: 30, jw: 24, chin: 34, eyes: 'open', mouth: 'none', nose: 1.45, brow: [K.rust, 5, -1], gap: 12.5 })) + goatee + hair + toque + crown(122, 64, 31, 21) + tache + ladle + arm + fist(36, 172, tone, -4, 1.15);
}

export const hearts = [waiter, courier, baker, chef];
