// The near building on the left: dressed stone, a window with its balcony, and the bare
// stretch of wall where the enamel plaques hang.
import { rect, path, line, circle, times, layerSvg, masonry, frenchWindow, railing, flowers, poly } from './kit.js';

/** Wall layer: 640 × 1000 units. The right edge is the corner of the street. */
export function wallSvg(P) {
  const corner = 588;
  const quoin = times(13, (i) => {
    const w = i % 2 ? 58 : 84;
    const y = 306 + i * 48;
    return rect(corner - w, y, w, 45, P.stoneLight, 2) + rect(corner - w, y + 40, w, 5, P.stoneShade, 2);
  });
  const side = poly([[corner, 0], [640, 0], [640, 1000], [corner, 1000]], P.stoneShade) + rect(corner, 0, 7, 1000, P.stoneDeep, 0) +
    times(21, (i) => path(`M${corner} ${i * 48 + 18}L640 ${i * 46 + 34}V${i * 46 + 37}L${corner} ${i * 48 + 21}Z`, P.stoneDeep));
  const bay = (x, lit, seed) => rect(x - 22, 0, 184, 26, P.stoneLight) + path(`M${x - 14} 26H${x + 154}V260H${x - 14}Z`, P.stoneLight) +
    frenchWindow(x + 12, -10, 116, 262, P, { shutters: false, rail: false, lit, seed });
  const balcony = rect(-10, 252, 616, 22, P.stoneLight, 3) + rect(-10, 268, 616, 8, P.stoneShade) + times(4, (i) => path(`M${30 + i * 168} 276H${74 + i * 168}C${74 + i * 168} 300 ${62 + i * 168} 322 ${40 + i * 168} 326C${30 + i * 168} 326 ${26 + i * 168} 316 ${30 + i * 168} 308Z`, P.stoneLight) + path(`M${62 + i * 168} 276H${74 + i * 168}C${74 + i * 168} 300 ${62 + i * 168} 322 ${40 + i * 168} 326C${56 + i * 168} 314 ${62 + i * 168} 296 ${62 + i * 168} 276Z`, P.stoneShade)) +
    railing(-10, 150, 612, 102, P, 24) + rect(-10, 144, 616, 9, P.iron, 4) + rect(-10, 144, 616, 2.6, P.ironLight, 1);
  const box = (x, seed) => rect(x, 128, 150, 24, P.woodDark, 3) + rect(x, 128, 150, 5, P.wood, 2) + flowers(x + 2, 128, 146, P, seed, 1.7);
  const plinth = rect(0, 930, corner + 8, 70, P.stoneShade) + rect(0, 926, corner + 10, 11, P.stoneLight, 2) + rect(0, 937, corner + 6, 5, P.stoneDeep) + line('M150 944V1000M330 944V1000M500 944V1000', P.stoneDeep, 2.4);
  return layerSvg([0, 0, 640, 1000], rect(0, 0, 640, 1000, P.stone) + masonry(0, 330, corner, 600, P, { course: 48, block: 128 }) +
    rect(0, 0, corner, 262, P.stoneAlt) + side + quoin + bay(70, P.evening, 21) + bay(330, false, 45) +
    rect(0, 326, corner + 8, 12, P.stoneLight, 2) + rect(0, 338, corner + 6, 6, P.stoneDeep, 0) + balcony + box(64, 31) + box(328, 57) + plinth, 'mn-wall-svg')
    .replace('<svg ', '<svg preserveAspectRatio="xMaxYMax slice" ');
}

/** Halo of the street lamp, shown when the lamps are lit. */
export const glowSvg = () => layerSvg([0, 0, 200, 200],
  '<defs><radialGradient id="mn-glow"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".85"/><stop offset=".22" stop-color="#FFD36B" stop-opacity=".42"/><stop offset=".6" stop-color="#FFC53D" stop-opacity=".12"/><stop offset="1" stop-color="#FFC53D" stop-opacity="0"/></radialGradient></defs>' +
  circle(100, 100, 100, 'url(#mn-glow)'));
