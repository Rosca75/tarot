// Light of the street corner at the four moments of the day.
// Every colour of the scene is written once per phase: [dawn, day, dusk, night].

export const PHASES = ['dawn', 'day', 'dusk', 'night'];

// Sunrise and sunset in Paris for each month, in decimal hours of the local clock.
const SUN = [[8.6, 17.3], [8, 18.1], [7.1, 18.9], [7.3, 20.6], [6.3, 21.4], [5.8, 21.9],
  [6, 21.8], [6.7, 21.1], [7.4, 20.1], [8.1, 19], [7.9, 17.2], [8.6, 16.9]];

/** Moment of the day for a Date: 'dawn', 'day', 'dusk' or 'night'. */
export function phaseAt(date = new Date()) {
  const [rise, set] = SUN[date.getMonth()];
  const now = date.getHours() + date.getMinutes() / 60;
  if (now >= rise - 0.8 && now < rise + 0.9) return 'dawn';
  if (now >= rise + 0.9 && now < set - 1) return 'day';
  if (now >= set - 1 && now < set + 0.8) return 'dusk';
  return 'night';
}

const SKY = {
  dawn: ['#6F86C4', '#8F9BCF', '#B9A6CD', '#E6B0BB', '#FFBC9F', '#FFD198', '#FFE6B5'],
  day: ['#2F86CF', '#4595D7', '#5FA7DF', '#80BCE6', '#A5D1EB', '#CAE3EE', '#E8F0EA'],
  dusk: ['#37397F', '#584694', '#85539E', '#B8619A', '#E87688', '#FF9674', '#FFC07D'],
  night: ['#0A1033', '#0F1840', '#16224F', '#1E2D61', '#293C75', '#374C87', '#4A5E95'],
};

const COLOURS = {
  // the near building, where the plaques hang
  stone: ['#EBCBBA', '#F1E0C2', '#DB9C8E', '#3F4B79'],
  stoneAlt: ['#E5C1B2', '#ECD8B6', '#D39186', '#3A4572'],
  stoneLight: ['#F8E0CF', '#FCF2DE', '#F2B9A0', '#56649A'],
  stoneShade: ['#CFA7A6', '#DAC49F', '#B57483', '#2E3863'],
  stoneDeep: ['#A98393', '#B89C78', '#85527A', '#212950'],
  joint: ['#D2ADA5', '#DAC49F', '#BC7B82', '#303A67'],
  // the café and its neighbours
  house: ['#F5D0B6', '#FCE5C4', '#EBA48A', '#4B5387'],
  houseShade: ['#DBAB9F', '#E8C79C', '#C47985', '#373F70'],
  houseTrim: ['#FDECDA', '#FFF7E8', '#FCCAA5', '#6C76AB'],
  far1: ['#D0ABC0', '#B4CBDB', '#AE6891', '#25325F'],
  far2: ['#AD92B6', '#8FAFC9', '#7F4E87', '#1B264F'],
  farGlass: ['#8E7AA6', '#7596B5', '#5F3B75', '#141C40'],
  roof: ['#7C85AB', '#6F87A8', '#5C5690', '#28315F'],
  roofLight: ['#A2A8C6', '#97ADC5', '#8475AE', '#3F4B7E'],
  roofDark: ['#5E668F', '#526B8C', '#433F78', '#1B234A'],
  brick: ['#C98B7F', '#CF7E5E', '#A85468', '#40365F'],
  brickDark: ['#A86C69', '#AD6044', '#83405E', '#2F284D'],
  pot: ['#B5675E', '#C4623C', '#8A4560', '#392F58'],
  glass: ['#8B96BE', '#7F9DBB', '#6E4F8E', '#1E2750'],
  glassLight: ['#AEB3D0', '#A8C2D6', '#9A6CA0', '#2B3668'],
  lit: ['#FFE3A0', '#BFD5E2', '#FFD98A', '#FFCF6B'],
  litDeep: ['#F3B56B', '#A8C2D6', '#F3A14E', '#E8932F'],
  curtain: ['#FBE9E4', '#F4F8FA', '#F7C4AE', '#C98A4A'],
  iron: ['#2B3558', '#26304A', '#2A2248', '#0C1230'],
  ironLight: ['#4B5680', '#47536F', '#4A3C6E', '#27315C'],
  shutter: ['#83A5B8', '#7FAABF', '#6F6FA2', '#34467D'],
  shutterDark: ['#6487A0', '#5F8BA2', '#555588', '#26356A'],
  wood: ['#1D5B47', '#1F6B4A', '#234F50', '#133C3F'],
  woodLight: ['#33806A', '#2E8A62', '#3D706B', '#1F5759'],
  woodDark: ['#123F34', '#134730', '#17343C', '#0A2229'],
  inside: ['#54363B', '#2E3A3C', '#77391F', '#8A4517'],
  insideGlow: ['#744C48', '#3D4C4D', '#A3562A', '#B5651E'],
  insideDark: ['#3C2630', '#202A2F', '#4E2322', '#592A18'],
  awning: ['#DD5341', '#D93A2B', '#C73B44', '#93294A'],
  awningDark: ['#B23D39', '#A82A1E', '#922940', '#651E3E'],
  cloth: ['#FCEADF', '#FFF8EC', '#FCD3B9', '#A9B0D8'],
  clothDark: ['#DDBFBB', '#E2D3BE', '#D59C9A', '#747CAE'],
  // the ground
  pave: ['#D2B5B0', '#DACBB2', '#BF818A', '#3B4473'],
  paveLight: ['#E8CFC4', '#EDE2CD', '#DE9F94', '#4E598E'],
  paveDark: ['#AF949C', '#B9A991', '#8B5C7D', '#29315B'],
  road: ['#8C7F98', '#9A97A0', '#6A4C7C', '#1D2448'],
  cobble: ['#9E90A6', '#ACA9AF', '#7D5C8B', '#28305A'],
  // plants, glow, clouds, table
  leaf: ['#4F8A66', '#3F8A4C', '#466756', '#1C4645'],
  leafLight: ['#86B67C', '#86BC58', '#84865C', '#2F6659'],
  bloom: ['#E0604F', '#E2483A', '#D9525A', '#A93A5A'],
  lampGlass: ['#FFF1CF', '#E3EEF1', '#FFE59A', '#FFEDB4'],
  cloud: ['#FFE9DA', '#FFFFFF', '#F59C9A', '#33447C'],
  cloudShade: ['#F2C9C6', '#DCECF4', '#C9718F', '#26356A'],
  marble: ['#F8F1EF', '#F4F8FA', '#FBE3D6', '#C3CDEB'],
  marbleShade: ['#D9C9CD', '#CBD7DF', '#D8A8A4', '#8C99C6'],
  brass: ['#C89458', '#C08A3E', '#B4703E', '#8A6A4C'],
  towerIron: ['#B5868F', '#A87D5C', '#8B4460', '#F2A02E'],
  towerShade: ['#93707F', '#8A6248', '#6A3357', '#C9741F'],
  towerLight: ['#E3BBAF', '#D3AE84', '#D9776E', '#FFE79A'],
};

/** All the colours of one phase, plus `sky` (list, top to bottom), `phase` and `lamps`. */
export function paletteOf(phase) {
  const at = Math.max(0, PHASES.indexOf(phase));
  const colours = Object.fromEntries(Object.entries(COLOURS).map(([k, v]) => [k, v[at]]));
  return { ...colours, sky: SKY[PHASES[at]], phase: PHASES[at], lamps: at >= 2, evening: at >= 2 };
}
