// Spades, the people of the Paris night: lamplighter, mounted guard, opera singer, conductor.
// All coordinates are those of the card; only what lies above the central slope is seen.

import { INKS as K, SKIN, c, crown, e, face, fist, g, l, neck, o, p, sleeve } from './courts-kit.js';

// Valet: the lamplighter, pole on his shoulder, in front of the lamp he has just lit.
function lamplighter() {
  const tone = SKIN.rose;
  const glow = c(164, 62, 44, '#FFE39A') + c(164, 62, 30, '#FFF3CF');
  const lamp = g('translate(6 2)', p('M154 88H162V200H154Z', K.night) + p('M158 88H162V200H158Z', K.deep) + p('M146 88H170L166 95H150Z', K.night)
    + p('M142 44H174L168 88H148Z', K.lamp) + p('M158 44H174L168 88H158Z', K.gold) + p('M158 56Q166 68 158 78Q150 68 158 56Z', '#fff')
    + l('M142 44L148 88M174 44L168 88M158 44V52', K.night, 3) + p('M138 44Q158 36 178 44L170 32H146Z', K.night) + p('M150 32Q158 16 166 32Z', K.night) + c(158, 21, 3.4, K.night));
  const coat = p('M50 206C48 150 66 128 92 124H122C146 128 160 150 160 206Z', K.enamel) + p('M108 124H122C146 128 160 150 160 206H112Z', K.night)
    + l('M108 150V206', K.deep, 2) + c(101, 160, 3.2, K.lamp) + c(101, 176, 3.2, K.lamp);
  const scarf = p('M80 116Q106 132 134 114Q142 124 134 134Q106 148 82 134Q74 124 80 116Z', K.red) + p('M107 128Q124 126 134 114Q142 124 134 134Q122 140 107 141Z', K.brick)
    + p('M84 130L96 136L92 172L76 168Z', K.red) + l('M80 168L79 174M85 170L84 176M90 171L89 177', K.red, 2.4);
  const cap = p('M76 58C72 34 92 20 110 21C130 22 144 36 140 58Q108 48 76 58Z', K.night) + p('M112 21C131 23 144 36 140 58Q128 53 112 52Z', K.deep)
    + p('M72 60Q106 44 134 54Q110 54 88 68Q74 70 72 60Z', K.steel) + c(110, 22, 3.6, K.steel);
  const hair = p('M80 58Q76 76 82 86L88 70L92 56Z', K.rust) + p('M136 56Q142 72 136 88L130 72L126 54Z', K.rust);
  const pole = l('M37 136L24 212', K.bake, 6.5) + l('M36.5 136L23.5 212', K.crust, 2.6) + l('M36.5 140L38 132', K.steel, 8)
    + p('M38 134Q24 122 38 107Q52 122 38 134Z', K.red) + p('M38 134Q30 127 38 117Q46 127 38 134Z', K.lamp);
  return glow + lamp + pole + coat + neck(108, 126, tone) + scarf
    + g('translate(108 82) rotate(-3)', face({ tone, eyes: 'open', mouth: 'smile', brow: [K.rust, 3.6, 1], jw: 15 }), c(-17, 6, 1.1, tone.line), c(-13, 9, 1.1, tone.line), c(-20, 11, 1.1, tone.line))
    + hair + cap
    + p('M56 214C54 194 48 184 41 174L24 178C26 196 32 206 38 220Z', K.night) + fist(32, 166, tone, 6, 1.1);
}

// Cavalier: the Garde republicaine, plumed helmet and raised sabre.
function guard() {
  const tone = SKIN.peach;
  const coatInk = '#B4693A';
  const shade = '#874822';
  const coat = p('M96 206C94 156 104 128 124 122H150C176 128 192 150 194 206Z', K.enamel) + p('M138 122H150C176 128 192 150 194 206H140Z', '#113272')
    + p('M120 122H154L148 178H128Z', K.red) + p('M138 122H154L148 178H138Z', K.brick) + c(146, 139, 2.6, K.lamp)
    + p('M118 118Q137 130 156 118V128Q137 138 118 128Z', K.lamp) + p('M138 124Q149 123 156 118V128Q148 133 138 133Z', K.gold);
  const epaulet = (x, s) => g(`translate(${x} 134) scale(${s} 1)`, l('M-10 0V9M-5 2V12M0 3V13.5M5 4V15M10 5V15', K.gold, 3.4), e(0, 0, 14.5, 6, K.lamp, 14));
  const DOME = 'M109 66C107 36 122 28 138 28C154 28 169 36 167 66Q138 54 109 66Z';
  const plume = p('M112 50Q98 40 101 24Q103 12 112 14Q122 18 121 34Q121 44 118 50Z', K.red) + p('M112 14Q122 18 121 34Q121 44 118 50L114 50Q118 30 112 14Z', K.brick);
  const helmet = p('M146 20Q178 22 186 56Q190 82 180 108Q174 100 172 88Q168 94 165 84Q166 50 146 34Z', K.night) + p('M168 30Q182 40 186 56Q190 82 180 108Q176 76 182 62Q178 42 168 30Z', K.deep) + l('M160 34Q174 52 171 80', '#3A4F7C', 2.2)
    + p(DOME, '#B9C6CE') + p('M138 28C154 28 169 36 167 66Q154 59 138 59Z', K.steel) + l('M119 50Q121 39 130 35', K.paper, 3.4)
    + p('M122 38Q126 15 148 15Q160 17 162 30Q150 24 140 29Q132 32 130 40Z', K.lamp) + p('M148 15Q160 17 162 30Q150 24 140 29Q147 22 148 15Z', K.gold)
    + p('M104 69Q136 51 172 69L170 60Q138 44 106 60Z', K.lamp) + p('M138 51Q156 51 170 60L172 69Q156 60 138 60Z', K.gold)
    + plume + c(117, 51, 4, K.gold) + p('M138 41L141 48L148 49L143 54L144 60L138 57L132 60L133 54L128 49L135 48Z', K.paper);
  const strap = l('M111 66Q112 104 132 114M165 66Q164 104 144 114', K.lamp, 3);
  const moustache = p('M138 98Q130 92 122 98Q118 100 115 97Q118 107 128 105Q135 104 138 101Q141 104 148 105Q158 107 161 97Q158 100 154 98Q146 92 138 98Z', K.wood);
  const horse = p('M92 84C76 88 68 100 60 112C52 124 40 134 26 142C15 149 12 158 16 166C20 175 32 178 44 174C56 170 68 168 78 158C84 176 78 194 70 212H140C144 176 138 132 118 104C110 92 102 84 92 84Z', coatInk)
    + p('M118 104C108 92 98 96 100 112C104 134 102 156 96 176C93 190 91 200 91 212H140C144 176 138 132 118 104Z', shade)
    + p('M78 158Q90 144 86 126Q98 146 86 172Q84 164 78 158Z', shade) + p('M44 174Q30 164 14 159Q13 163 16 166C20 175 32 178 44 174Z', shade)
    + p('M84 92Q78 74 90 62Q100 74 98 92Z', coatInk) + p('M90 62Q100 74 98 92L91 92Q94 76 90 62Z', shade)
    + p('M98 80C114 84 128 100 136 122C146 122 142 134 140 138C150 144 146 154 143 156C152 164 150 176 146 178C152 190 150 200 146 212H128C134 190 134 160 122 134C116 116 108 102 96 94Z', K.night)
    + p('M96 80Q78 84 66 104Q70 108 76 105Q74 112 80 110Q92 104 100 90Z', K.night)
    + e(66, 122, 4, 5, K.night, 28) + c(64.6, 120.2, 1.4, '#fff') + l('M59 116Q66 112 72 117', shade, 2.4)
    + e(23, 153, 2.6, 4, K.night, 40) + l('M21 168Q31 170 40 164', K.night, 2)
    + l('M43 131Q54 146 52 171M80 112Q82 140 78 158M56 146L79 142', K.red, 3.8) + c(51, 160, 4, K.lamp) + c(80, 142, 3.8, K.lamp) + l('M52 162Q96 186 138 156', K.red, 3);
  return p('M56 0H200V60Q120 20 56 70Z', '#C3D4E2') + coat + g('translate(166 131) scale(-1 1) translate(-168 -134)', epaulet(168, 1)) + neck(138, 124, tone, 12)
    + g('translate(138 82)', face({ tone, mouth: 'calm', brow: [K.wood, 4, -1], jw: 19, cheeks: true })) + moustache + helmet + strap + horse
    + sleeve(152, 153, 200, 166, 17, [K.enamel, '#113272'], [K.red, K.brick]) + fist(143, 151, { base: K.paper, dark: K.zinc, line: K.steel }, 14, 1.1);
}

// Dame: the opera singer as Queen of the Night, moon and stars in her hair.
function singer() {
  const tone = SKIN.clay;
  const stars = [[74, 34], [176, 40], [66, 72], [182, 92], [160, 22]].map(([x, y]) => p(`M${x}-0`.replace('-0', ` ${y - 6}`) + `Q${x} ${y} ${x + 6} ${y}Q${x} ${y} ${x} ${y + 6}Q${x} ${y} ${x - 6} ${y}Q${x} ${y} ${x} ${y - 6}Z`, K.paper)).join('');
  const hair = p('M122 26C88 22 74 54 80 84C82 100 76 112 84 122H160C168 112 162 100 164 84C170 54 156 28 122 26Z', K.deep);
  const collar = p('M122 142C100 142 76 128 62 100C52 120 58 150 78 168L122 176L166 168C186 150 192 120 182 100C168 128 144 142 122 142Z', K.night)
    + p('M122 142C144 142 168 128 182 100C192 120 186 150 166 168L122 176Z', K.deep)
    + l('M62 104Q76 138 106 150M182 104Q168 138 138 150', K.lamp, 2.6) + l('M59 122Q72 150 98 160M185 122Q172 150 146 160', K.sky, 1.8);
  const bust = p('M66 210C66 176 84 160 104 146Q122 160 140 146C160 160 178 176 178 210Z', K.sky) + p('M122 156Q132 154 140 146C160 160 178 176 178 210H122Z', '#4A7DBD') + p('M98 150Q108 128 122 128Q136 128 146 150Q134 166 122 166Q110 166 98 150Z', tone.base) + p('M122 128Q136 128 146 150Q134 166 122 166Z', tone.dark)
    + [[88, 174], [106, 172], [122, 178], [140, 171], [156, 167]].map(([x, y]) => c(x, y, 2.2, K.paper)).join('');
  const beads = l('M103 142Q122 160 141 142', K.lamp, 4, 'stroke-dasharray=".1 6.5"');
  const moon = g('translate(122 45)', p('M0 7Q-24 1-40 13Q-30-3-16-4L0-10L16-4Q30-3 40 13Q24 1 0 7Z', K.lamp), p('M0 7Q24 1 40 13Q30-3 16-4L0-10Z', K.gold),
    p('M-13-31A19 19 0 1 0 13-31A16 16 0 1 1-13-31Z', K.lamp), p('M0-27L2.4-21 8.5-20.5 4-16.5 5.4-10.5 0-14-5.4-10.5-4-16.5-8.5-20.5-2.4-21Z', K.paper));
  const mic = l('M37 206L41 150', K.steel, 6) + l('M36 206L40 150', K.paper, 2) + g('translate(43 134) rotate(10)', '<rect x="-14" y="-21" width="28" height="42" rx="13" fill="#D9E3E9"/>', p('M0-21A14 14 0 0 1 14-8V8A14 14 0 0 1 0 21Z', K.zinc), l('M-13-9H13M-14-1H14M-13 7H13', K.night, 2.2), l('M0-20V20', K.night, 2.2));
  const arm = p('M78 206C70 190 60 176 50 168L36 180C48 196 58 206 66 218Z', tone.base) + p('M72 212C62 196 54 184 44 174L36 180C48 196 58 206 66 218Z', tone.dark);
  return p('M0 0H200V206H0Z', K.enamel) + c(150, 62, 60, '#22509F') + stars + collar + hair + bust + neck(122, 138, tone, 11, 26, 9) + beads
    + g('translate(122 84) rotate(4)', face({ tone, eyes: 'shut', mouth: 'sing', brow: [K.deep, 3, -1], jw: 13, chin: 33, lipLine: K.wine, ears: false }), p('M-27 6C-30-18-18-30 2-32C-8-22-18-16-20-4Z', K.deep), p('M27 6C30-18 18-30 0-32C10-22 18-14 21-2Z', K.deep), c(17, 14, 1.4, tone.line))
    + l('M94 98V108M150 100V110', K.lamp, 3) + c(94, 111, 4.5, K.lamp) + c(149, 113, 4.5, K.gold) + moon + mic + arm + fist(42, 170, tone, -28, 1);
}

// Roi: the conductor, white mane under his crown, baton in the air.
function conductor() {
  const tone = SKIN.rose;
  const staff = l('M60 70Q120 34 196 62M58 82Q120 46 196 74M58 94Q120 58 196 86', '#8FACC3', 1.6);
  const notes = [[172, 40], [184, 104]].map(([x, y]) => e(x - 7, y + 8, 5, 3.8, K.enamel, -20) + e(x + 7, y + 5, 5, 3.8, K.enamel, -20) + l(`M${x - 2.5} ${y + 6}V${y - 11}L${x + 11.5} ${y - 14}V${y + 3}`, K.enamel, 2.6)).join('');
  const coat = p('M48 210C46 162 66 138 94 132H142C166 138 180 162 180 210Z', K.night) + p('M120 132H142C166 138 180 162 180 210H120Z', K.deep)
    + p('M98 130H140L128 206H112Z', K.paper) + p('M120 130H140L128 206H120Z', K.grey) + p('M98 128L84 146L108 206L112 200L100 150Z', K.steel) + p('M140 128L154 146L130 206L128 200L138 150Z', K.night)
    + c(119, 164, 2.4, K.night) + c(119, 180, 2.4, K.night);
  const tie = p('M119 145L101 136Q98 146 101 156L119 148Z', K.red) + p('M119 145L137 136Q140 146 137 156L119 148Z', K.brick) + '<rect x="114.5" y="140.5" width="9" height="11" rx="3" fill="#A82419"/>';
  const mane = p('M118 34C98 30 84 42 84 56C70 58 66 74 74 84C62 92 66 110 80 112C84 122 96 122 100 116L136 116C142 124 154 120 158 112C172 110 174 92 164 84C172 72 166 58 154 56C152 40 138 30 118 34Z', K.paper)
    + p('M136 38C146 42 153 48 154 56C166 58 172 72 164 84C174 92 172 110 158 112C154 120 142 124 136 116L140 80Z', K.grey)
    + l('M80 68Q86 72 90 68M76 96Q84 98 88 92M160 70Q152 74 148 68M162 98Q154 98 150 92', K.zinc, 2.2);
  const beard = p('M96 98C96 122 106 134 119 136C132 134 142 122 142 98Q136 104 130 100Q119 92 108 100Q102 104 96 98Z', K.paper) + p('M121 95Q126 96 130 100Q136 104 142 98C142 122 132 134 119 136Q126 118 121 95Z', K.grey) + p('M109 107Q119 113 129 106Q126 113 119 113Q112 113 109 107Z', K.wine)
    + p('M119 98Q108 92 98 102Q96 104 92 103Q98 112 109 107Q116 105 119 101Q122 105 129 107Q140 112 146 103Q142 104 140 102Q130 92 119 98Z', '#fff');
  const glasses = o(107, 81, 8.5, K.night, 2.2) + o(132, 81, 8.5, K.night, 2.2) + l('M115.5 80Q119 77 123.5 80M98.5 80L93 78M140.5 80L146 78', K.night, 2.2);
  const arm = p('M66 214C64 194 62 184 60 174L38 176C36 190 40 206 46 220Z', K.deep) + p('M37 165H60V178H37Z', K.paper) + p('M50 165H60V178H50Z', K.grey);
  const baton = l('M49 146L19 112', K.night, 5.4) + l('M49 146L19 112', '#fff', 2.8) + e(50, 148, 4.6, 7.5, K.wood, -42);
  return c(119, 78, 66, '#C3D6E4') + staff + notes + coat + tie + mane
    + g('translate(119 82)', face({ tone, eyes: 'glad', mouth: 'calm', brow: ['#fff', 5, 2], jw: 17, nose: 1.15, ears: false })) + beard + glasses
    + p('M92 62Q100 46 119 48Q138 46 146 62Q132 54 119 55Q106 54 92 62Z', K.paper)
    + crown(119, 51, 28, 25, 0, K.enamel) + arm + baton + fist(49, 157, tone, -8, 1.15);
}

export const spades = [lamplighter, guard, singer, conductor];
