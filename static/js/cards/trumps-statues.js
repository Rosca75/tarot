// trumps-statues.js — the three statue trumps: 6 (Liberty of Grenelle), 9 (gilded Pegasus)
// and 15 (a stone queen of the Luxembourg garden).
import {
  rect, path, line, circle, oval, group, times, seeded, sky, cloud, crease, pigeon, cat, pixel, eiffel,
} from './trumps-kit.js';

/* 6 — The Statue of Liberty of the Île aux Cygnes, her back to the Eiffel Tower. */
function liberty() {
  const [robe, light, dark, deep] = ['#58A38F', '#97D3BC', '#2F7A6D', '#1F5A55'];
  const crown = path([-84, -57, -29, 0, 29, 57, 84].map((d) => {
    const at = (r, e) => {
      const a = ((d + e - 90) * Math.PI) / 180;
      return `${(84 + r * Math.cos(a)).toFixed(1)} ${(61 + r * Math.sin(a)).toFixed(1)}`;
    };
    return `M${at(9, -11)}L${at(26, 0)}L${at(9, 11)}Z`;
  }).join(''), light) + path('M73 62C72 50 78 47 84 47S96 50 95 62L92.6 60C89 56.6 79 56.6 75.4 60Z', light) + path('M84 47C90 47 96 50 95 62L92.6 60C90.6 58 87.4 57 84 57Z', robe);
  const head = path('M74 58C71 66 72 76 76 81H92C96 76 97 66 94 58Z', deep) + path('M79 72H89V86H79Z', dark) +
    path('M76 60C76 54 92 54 92 60C92.6 69 90 77 84 77.6C78 77 75.4 69 76 60Z', robe) + path('M76 60C76 56 80 55.4 84 55.4V77.6C78 77 75.4 69 76 60Z', light) +
    line('M78.4 65H81.6M86.4 65H89.6', deep, 1.3) + path('M83.4 65L82.4 70.4H85Z', dark) + line('M82 73C83.4 73.8 84.8 73.8 86 73', deep, 1.1);
  const torch = path('M54.6 21C46.6 15 51.6 10 55.6 3C57 8 59.4 9 60.4 6.6C66 12 65 18 60 21Z', '#FFB42E') + path('M56 21C52 17 54.6 13 57 9C59.4 13 62 16 59.4 21Z', '#FFF0B8') +
    rect(47, 19.6, 20.6, 3.2, light, 1) + path('M49 22.8H65.6L61.4 31H53.4Z', dark) + path('M54.4 31H60.4L59.6 45H55.6Z', deep);
  // Raised right arm: bare forearm out of a wide sleeve that slides down to the shoulder.
  const arm = path('M53.6 42C52.6 38.6 61.6 37.6 62 41.4L68.6 68L60.4 72Z', robe) + path('M53.6 42C53 40 56 39 58 39L64.4 70L60.4 72Z', light) +
    path('M57.4 62L70 58.6C72.6 68 77 76 84 82L74 104C64 94 59 78 57.4 62Z', robe) + path('M57.4 62L62 60.8C63.6 73 68 84 77 94L74 104C64 94 59 78 57.4 62Z', light) + crease(67, 62, 78, 90, 1.4, -1.6, dark);
  const gown = path('M70 86C76 81 93 81 99 86C104 96 104 106 103 116C107 140 110 164 111 190H57C57 164 61 138 66 116C65 104 66 94 70 86Z', robe) +
    path('M70 86C72 84 75 83 78 82.6C73 100 75 112 70 130C65 150 65 172 66 190H57C57 164 61 138 66 116C65 104 66 94 70 86Z', light) +
    path('M99 86C104 96 104 106 103 116C107 140 110 164 111 190H101C101 164 100 140 97 120C99 108 99 96 95 84Z', dark) +
    crease(76, 128, 74, 190, 1.9, 1, dark) + crease(84, 138, 83, 190, 2.4, 1.6, dark) + crease(92, 140, 93, 190, 2.2, 1, deep) + crease(71, 150, 69, 190, 1.2, 0.4, robe) + crease(105, 134, 106.6, 190, 1.4, 1, deep);
  // The mantle, thrown from the left shoulder across the body and falling below the knee.
  const mantle = path('M88 82C95 81 101 84 103 92C107 112 107 134 99 152C90 146 70 134 63 128C64 121 66 116 69 112C78 106 86 94 88 82Z', dark) +
    path('M88 82C91 81.6 94 81.8 96 82.6C96 98 84 114 66 118C64.6 121 63.6 124 63 128C70 134 90 146 99 152C101 147.6 102.6 143 103.8 138C96 136 80 130 74 122C88 116 99 102 100 85.6C97 82.6 93 81.4 88 82Z', light) +
    crease(100, 92, 72, 122, 1.7, 4, robe) + crease(103, 104, 80, 125, 1.7, 3, robe) + crease(104.6, 118, 88, 131, 1.5, 2, robe);
  const tablet = path('M97 88C107 88 114 98 115 110L112 122L100 120C102 110 101 100 97 88Z', robe) + path('M107 91C112 96 114.6 103 115 110L112 122L107 121C109 110 109 100 107 91Z', dark) +
    group('translate(110 106) rotate(13)', rect(-9, -20, 19, 33, deep, 1.4), rect(-10.4, -20, 17.6, 32, light, 1.4), line('M-6-13H3M-6-7.6H3M-6-2.2H1', robe, 1.7)) +
    path('M100 116C105 114 113 116 116 120C116 124 112 126 108 125L99 123Z', robe) + line('M108.6 119.4L113.6 121.4', dark, 1);
  const plinth = rect(48, 189, 72, 5, '#FFF3DD') + rect(53, 194, 62, 27, '#EBD6B4') + rect(95, 194, 20, 27, '#C9AE8A') + rect(59, 199, 30, 16, '#C9AE8A') + rect(60.4, 200.4, 27.2, 13.2, '#F7E7CC') + rect(43, 219, 82, 6, '#FFF3DD') + rect(97, 219, 28, 6, '#DCC4A0');
  const block = (x, y, w, c, d) => rect(x, y, w, 212 - y, c) + rect(x + w * 0.68, y, w * 0.32, 212 - y, d) + line(times(Math.floor((206 - y) / 7), (i) => `M${x + 2.4} ${y + 6 + i * 7}H${x + w - 2.4}`), '#EAF4F8', 1.8);
  return sky(['#5AAEDF', '#7DC1E7', '#A3D5EC', '#CBE7EF', '#EFF2E6'], 0, 206) + cloud(132, 38, 1.05, '#F4F8FA') + cloud(24, 76, 0.75, '#F4F8FA') + cloud(146, 108, 0.6, '#E4F3F9') +
    eiffel(27, 208, 118, { iron: '#7FA6C4', shade: '#6C96B8', light: '#A9C7DB', stretch: 1.05 }) +
    block(124, 120, 17, '#A9C9DE', '#92B8D2') + block(144, 138, 20, '#BAD5E5', '#A0C3DA') +
    [[4, 206, 10], [18, 208, 9], [34, 208, 9], [48, 206, 11], [118, 206, 12], [134, 204, 12], [152, 205, 14]].map(([x, y, r], i) => circle(x, y, r, i % 2 ? '#4F9A66' : '#3E8559') + circle(x - r * 0.25, y - r * 0.3, r * 0.6, '#74B777')).join('') +
    rect(0, 209, 160, 27, '#3D8FB4') + rect(0, 209, 160, 3, '#2F7598') + plinth + path('M30 225H138L148 236H20Z', '#DCC19C') + path('M30 225H138L139.6 227H28.4Z', '#F2DCB9') +
    line('M2 217H16M26 220H36M136 218H148M2 227H18M150 227H158M4 233H12', '#8CCAE0', 1.8) + arm + torch + gown + mantle + tablet + head + crown + pigeon(134, 230, 0.72, { flip: true }) + pixel(35, 233, 0.66);
}

/* 9 — The gilded winged horse of the Pont Alexandre III, before the Grand Palais. */
function pegasus() {
  const [gold, light, dark, deep] = ['#F3B02A', '#FFDF80', '#CB8A1C', '#8F5A16'];
  // A wing opens from the shoulder (0, 0): three rows of feathers fanned along the arm bone.
  const wing = (far) => {
    const row = (n, len, w, tones) => times(n, (i) => {
      const t = i / (n - 1);
      const l = len * (0.86 + 0.34 * Math.sin((t * 0.86 + 0.12) * Math.PI) - 0.3 * t);
      return group(`translate(${(-17 + 13 * t).toFixed(1)} ${(-37 + 35 * t).toFixed(1)}) rotate(${(-24 - 78 * t).toFixed(1)})`,
        path(`M${-w * 0.6} 4C${-w} ${-l * 0.5} ${-w} ${-l * 0.86} 0 ${-l}C${w} ${-l * 0.86} ${w} ${-l * 0.5} ${w * 0.6} 4Z`, tones[i % 2]));
    });
    return far ? row(9, 45, 4.6, [deep, '#A66C18'])
      : row(9, 45, 4.8, [dark, '#DD9C22']) + row(7, 30, 4.8, [gold, '#F9C24C']) + row(6, 17, 4.6, [light, '#FFD15E']) +
        path('M-20-42C-14-44-9-38-6-28C-3-18 2-8 6 0C8 8 2 13-4 11C-9 8-8 0-10-8C-13-20-17-28-20-42Z', gold) + path('M-20-42C-15-43-11-37-8.6-28C-6-18-2-8 1-1C-5-7-9-15-12-24C-14-31-17-36-20-42Z', light);
  };
  const hoof = (d) => path(d, deep);
  const horse =
    // far wing, tail and far legs
    group('translate(92 68) rotate(9) scale(.86)', wing(true)) +
    path('M53 91C41 86 31 96 33 110C35 123 30 133 19 138C34 143 47 133 46 118C45 109 48 103 55 101Z', dark) + path('M51 91C43 90 36 98 38 110C40 121 37 130 30 136C39 133 44 126 43 117C42 107 45 99 53 97Z', light) +
    path('M72 100C86 103 95 111 92 120C88 126 83 128 79 130.4C79.6 135 81 138 83 141L76 143C74 138 70 134 68.6 129C68 124 71 121 73 118Z', deep) + hoof('M75.6 141.6L83 140L87 147H75Z') +
    path('M99 74C107 65 119 60 130 60C136 60.4 137 66 133.6 68.6C124 70 115 76 109 85Z', dark) + path('M129.4 63L136.6 65C137 72 135 78 134 83L129 82C130 76 130 70 129.4 63Z', dark) + hoof('M128.4 81.4L134.4 82.6L137.4 90L126.4 88.6Z') +
    // one flowing outline: head, neck, chest, belly, thigh, hock, croup, back
    path('M104 11L108.4 20C115 23 122 31 129 38.6C132.6 43 131.6 48.6 127 50C122.6 51 118.6 49 115.6 46.4C112 45.6 109 46.6 106 48.6C104 56 106 62 109.6 68C113 76 111 85 104.6 90C97 96 90 102 85 109C88 115 86 121 81.6 124.6C76.6 128 71 129 67 131C67 135 68.6 138.4 70.6 141.4L63 143C61 138 57.6 134 55 129C53.4 125.4 55 122.6 57 120.6C60.4 116 59 112 55.6 108.6C50 103 48.6 96 51.4 90C56 80 66 74 73 68C78 63 79.6 56 82 48C85 36 92 24 101 19Z', gold) +
    path('M73 68C66 74 56 80 51.4 90C48.6 96 50 103 55.6 108.6C57 110 58 111.6 58.4 113.4C56 104 58 95 64 88C70 81 80 78 84 70Z', light) +
    path('M109.6 68C113 76 111 85 104.6 90C97 96 90 102 85 109C88 115 86 121 81.6 124.6C79 126.4 76 127.6 73.4 128.6C78 122 79 114 76 108C84 98 98 92 103 82C105.6 76 107 70 107.6 64Z', dark) +
    path('M108.4 20C115 23 122 31 129 38.6C130.6 40.6 131.2 42.8 131 44.8C124 38 114 31 105 28.6Z', light) + path('M106 48.6C104 47 102 43 102.6 39C104.6 43.6 109 45.6 113 45.6C110 46 108 47.2 106 48.6Z', dark) +
    circle(112.4, 29.4, 1.5, deep) + circle(127.6, 43.6, 1, deep) + line('M119 45.4C120.6 47.4 123 48 125.4 47.4', deep, 1.1) + path('M104 11L108.4 20L103.4 21.6Z', dark) +
    hoof('M62.4 141.6L70 140L74 147H61Z') +
    // mane in blown-back locks
    path('M105 18C96 12 86 17 85 24C78 23 73 30 75 36C68 37 65 45 69 50C64 53 63 60 67 66C74 66 80 60 82.6 50C86 38 94 27 105 22Z', dark) + path('M104 18.6C97 15 90 18 89 24.6C83 25 79 31 80.6 36.6C75 38.6 72.4 45 75 50C71 53 69.6 58 70.6 62C76 60 79 55 80.6 49C84 37 92 26 104 21Z', light) +
    // near foreleg, folded
    path('M95 91C98 79 110 74 123 74C129 74.4 130 80.6 126.6 83.4C118 84 109 88 103 96Z', gold) + path('M97 84C102 77 112 74 123 74C126 74.2 127.8 75.8 128.2 77.8C116 77 106 80 97 84Z', light) + path('M122 78L129.4 79C129.4 86 127 92 125.6 97L120.4 96C121.6 90 122.4 84 122 78Z', gold) + hoof('M119.8 95.4L126 96.6L128.6 104L117.4 102.6Z') +
    group('translate(87 74) scale(.93)', wing(false));
  const s = ['#F2E3CB', '#D9C2A0', '#FFF7E8', '#B2977A'];
  const rock = path('M38 148C40 140 50 141 58 143C66 139 80 140 90 143C100 140 106 143 108 148Z', dark) + path('M42 148C46 143.6 54 144.6 60 146C68 142 80 143 88 148Z', gold);
  const pillar = path('M30 236L36 178H124L130 236Z', s[0]) + path('M100 178H124L130 236H104Z', s[1]) + rect(24, 147, 112, 7, s[2]) + path('M28 154H132L126 162H34Z', s[1]) + rect(33, 162, 94, 12, s[0]) + rect(100, 162, 27, 12, s[1]) + rect(29, 173, 102, 6, s[2]) +
    times(13, (i) => rect(36 + i * 7, 155, 3.4, 5, s[2])) + path('M50 236L53 190H98L100 236Z', s[3]) + path('M53 236L56 193H95L97 236Z', '#E6D2B2') +
    times(16, (i) => group(`translate(75 214) rotate(${i * 22.5}) translate(0 -14)`, oval(0, 0, 6, 2.7, i % 2 ? gold : dark))) + circle(75, 214, 7.4, gold) + circle(75, 214, 5, light);
  // The glass vaults of the Grand Palais on both sides of the pillar.
  const glass = ['#A9DADB', '#D3EEEC', '#5E9FA6'];
  const palais = path('M-20 200C-18 164 32 164 38 200Z', glass[0]) + path('M-20 200C-18 164 8 166 8 172C-4 176-10 188-10 200Z', glass[1]) + line('M9 173V200M-4 176V200M22 178V200M-14 186H34', glass[2], 1.2) + rect(8, 158, 2, 15, glass[2]) +
    rect(10, 159, 4.4, 8, '#17408B') + rect(14.4, 159, 4.4, 8, '#F4F8FA') + rect(18.8, 159, 4.4, 8, '#D93A2B') +
    path('M118 200C120 176 160 172 174 186V200Z', glass[0]) + line('M132 184V200M146 180V200M158 180V200M122 191H166', glass[2], 1.2) +
    rect(-2, 199, 164, 18, '#EBDCC4') + rect(-2, 198, 164, 2.6, s[2]) + times(24, (i) => rect(1 + i * 7, 203, 2.8, 14, '#C4AE92')) + rect(-2, 216, 164, 24, '#4C8A60') + times(9, (i) => circle(i * 21, 218, 10, i % 2 ? '#3E7F57' : '#5DA06B'));
  return sky(['#1E78C8', '#2F8BD6', '#4BA0E0', '#74B8EA', '#A9D5F1'], 0, 214) + cloud(20, 126, 0.8, '#F4F8FA') + cloud(142, 24, 0.9, '#F4F8FA') + cloud(146, 128, 0.8, '#DDEFF8') +
    palais + horse + rock + pillar + pigeon(127, 147, 0.62, { flip: true });
}

/* 15 — A queen of France in the Luxembourg garden, a pigeon on her crown; the Panthéon beyond. */
function luxembourgQueen() {
  const [stone, light, shade, deep] = ['#F0DDBB', '#FFF6E3', '#CFB18A', '#A08063'];
  const greens = ['#1C4F43', '#2B6B4B', '#4F8E4A', '#8FB44E'];
  const pantheon = group('translate(35 168) scale(1.22)',
    rect(-24, -30, 48, 30, '#E3AE76') + path('M-19-30L0-40L19-30Z', '#F6CE92') + rect(-20, -30.6, 40, 2.2, '#FFE8BF') + rect(-17, -28, 34, 28, '#C98F63') + times(6, (i) => rect(-16.6 + i * 6, -28, 3.2, 28, '#FFE8BF')),
    rect(-13, -46, 26, 7, '#E3AE76') + rect(-11, -58, 22, 12, '#C98F63') + times(7, (i) => rect(-11 + i * 3.4, -58, 1.8, 12, '#FFE8BF')) + rect(-12.6, -60.4, 25.2, 2.8, '#FFE8BF') +
    path('M-10.6-60.4C-10.6-73-5-78 0-78S10.6-73 10.6-60.4Z', '#A98587') + path('M-10.6-60.4C-10.6-73-5-78 0-78C-4-74-5.4-67-5.4-60.4Z', '#D9AE93') + rect(-2.4, -84, 4.8, 7, '#FFE8BF') + path('M-3-84L0-88L3-84Z', '#A98587') + line('M0-88V-93', '#A98587', 1.2));
  const statue =
    // mantle hanging behind
    path('M84 80C76 100 70 130 66 162H136C132 130 126 100 118 80Z', deep) + path('M84 80C76 100 70 130 66 162H80C82 130 86 104 92 84Z', shade) +
    // bell skirt, its folds and the open overskirt
    path('M90 104C86 124 78 144 74 162H128C124 144 116 124 112 104Z', stone) + path('M90 104C86 124 78 144 74 162H88C90 142 94 122 97 106Z', light) + path('M112 104C116 124 124 144 128 162H113C112 142 108 122 105 106Z', shade) +
    path('M101 107C97 124 94 144 92 162H110C108 144 105 124 101 107Z', light) + path('M101 107C103 124 105 144 105 162H110C108 144 105 124 101 107Z', stone) + times(4, (i) => circle(101, 120 + i * 10, 1.7 + i * 0.2, shade)) +
    crease(92, 112, 83, 162, 1.3, 0, shade) + crease(110, 112, 118, 162, 1.5, 0, deep) + crease(107, 118, 111.6, 162, 1, 0, deep) + rect(72, 159, 58, 3.4, stone) +
    // right hand resting on the sceptre
    line('M75 78L80 160', shade, 2.4) + path('M75 79C70 77 69 72 72 70C72.6 72 73.6 73 74 73C73 69 74 66 75 64C76 66 77 69 76 73C76.6 73 77.6 72 78 70C81 72 80 77 75 79Z', light) +
    path('M86 82C78 86 74 95 73 104L80 108C82 100 86 95 92 92Z', stone) + path('M86 82C78 86 74 95 73 104L76.4 106C77.6 96 82 88 89 85Z', light) + path('M72 102L81.6 106L80 111L71 107Z', light) + circle(77, 110, 3.4, stone) +
    // left hand on her hip
    path('M114 82C122 84 129 92 130 101C125 107 118 110 112 110L111 104C116 103 119 101 120.6 99C118 94 114 92 110 91Z', shade) + path('M114 82C122 84 129 92 130 101C128 103.4 125.6 105.4 123 107C126 98 120 90 111 87Z', deep) + circle(112, 106.6, 3, stone) +
    // bodice and puffed sleeves
    path('M88 80C94 77 108 77 114 80C115 90 113 98 111 104L101 111L91 104C89 98 87 90 88 80Z', stone) + path('M88 80C91 78.6 95 78 99 77.8C96 90 96 100 98 109L91 104C89 98 87 90 88 80Z', light) + path('M114 80C115 90 113 98 111 104L104 109C108 100 110 90 109 78.6Z', shade) + line('M101 84V104M97.6 88H104.4M97.8 93H104.2M98.4 98H103.6', deep, 1.1) +
    oval(86, 85, 7.4, 8.4, stone) + oval(84.4, 83.6, 5, 6.4, light) + oval(116, 85, 7.4, 8.4, shade) + crease(86, 78, 87, 92, 1, 1, shade) + crease(116, 78, 115, 92, 1, -1, deep) +
    // ruff, head, hair and crown
    rect(96.6, 64, 8.8, 12, shade) + oval(101, 75.4, 15.6, 5.8, shade) + times(11, (i) => circle(87 + i * 2.8, 74.8 + 3 * Math.sin((i / 10) * Math.PI), 2.7, i > 6 ? stone : light)) +
    path('M90 58C88 48 94 43 101 43S114 48 112 58C113 64 110 68 107 69H95C92 68 89 64 90 58Z', shade) + path('M90 58C88 48 94 43 101 43C96 46 94 52 95 60C95 64 95 67 95 69C92 68 89 64 90 58Z', stone) +
    path('M94 56C94 50 108 50 108 56C108.4 64 106 70.6 101 71.4C96 70.6 93.6 64 94 56Z', stone) + path('M94 56C94 52 97.6 51.4 101 51.4V71.4C96 70.6 93.6 64 94 56Z', light) + line('M96.4 60H99.2M102.8 60H105.6', deep, 1.1) + path('M100.6 60L99.8 64.4H102Z', shade) + line('M99.2 67.2H102.8', deep, 1) +
    path('M92 46L90 35L95.6 40L101 33L106.4 40L112 35L110 46Q101 43 92 46Z', stone) + path('M92 46L90 35L95.6 40L101 33V44.4Q96 44.6 92 46Z', light) + line('M92.4 46.4Q101 43.4 109.6 46.4', shade, 1.8) + circle(101, 33, 1.8, light) + circle(90, 35, 1.5, light) + circle(112, 35, 1.5, stone);
  const pedestal = rect(66, 162, 70, 6, light) + rect(112, 162, 24, 6, shade) + path('M71 168H131L128 173H74Z', shade) + rect(74, 173, 54, 48, stone) + rect(110, 173, 18, 48, shade) + rect(80, 180, 25, 34, shade) + rect(81.6, 181.6, 21.8, 30.8, light) + path('M92.5 188C95 190 95 194 92.5 197C90 194 90 190 92.5 188ZM92.5 197C96 193 100 195 98 200C96 203 93.4 202 92.5 199C91.6 202 89 203 87 200C85 195 89 193 92.5 197Z', shade) + rect(88, 200.6, 9, 1.8, shade) +
    rect(68, 219, 66, 7, light) + rect(112, 219, 22, 7, shade);
  // The green armchair every Parisian fights for, already taken.
  const paint = ['#3C7D5B', '#2A5D47', '#63A57C'];
  const chair = group('translate(31 233)',
    line('M-15-20L-19 0M15-20L19 0M-10-22L-12-3M10-22L12-3', paint[1], 2.6) + path('M-16-58Q0-66 16-58L15-22H-15Z', 'none') + line('M-15-22L-17-54Q-17-60-10-61Q0-63 10-61Q17-60 17-54L15-22', paint[0], 2.8) +
    times(6, (i) => path(`M${-13 + i * 4.6} -59.6H${-10.2 + i * 4.6}V-24H${-13 + i * 4.6}Z`, i < 3 ? paint[2] : paint[0])) + path('M-17-26H17L20-18H-20Z', paint[2]) + path('M-20-18H20V-15H-20Z', paint[1]) + line('M-17-40C-22-41-24-38-24-34L-20-19M17-40C22-41 24-38 24-34L20-19', paint[0], 2.8)) +
    cat(31, 212, 1.05, '#2B2F4C', { eyes: '#FFC53D' });
  const grove = (list) => list.map(([x, y, r, c]) => circle(x, y, r, greens[c])).join('');
  const random = seeded(5);
  return sky(['#7FBAD3', '#A9CDCB', '#DBDAB4', '#FBDB93', '#FFC978'], 0, 170) + cloud(52, 26, 0.8, '#FBF1D6') + pantheon +
    grove([[-12, 118, 17, 0], [-8, 142, 17, 0], [-10, 160, 15, 0], [-12, 116, 11, 1], [-9, 142, 10, 1]]) +
    rect(84, 96, 76, 78, greens[0]) + rect(66, 150, 30, 20, greens[0]) + grove([[162, 14, 32, 0], [140, 40, 30, 0], [122, 62, 28, 0], [98, 84, 24, 0], [82, 108, 19, 0], [76, 134, 16, 0], [74, 156, 14, 0],
      [160, 20, 24, 1], [142, 48, 23, 1], [120, 72, 20, 1], [96, 94, 15, 1], [84, 120, 12, 1], [146, 88, 22, 1], [150, 130, 22, 1], [80, 146, 10, 1], [148, 14, 10, 2], [134, 36, 11, 2], [152, 60, 10, 2], [146, 98, 9, 2], [138, 124, 8, 2], [154, 136, 7, 2], [78, 106, 6, 2], [128, 30, 5, 3], [147, 7, 4, 3]]) +
    rect(0, 168, 160, 68, '#6FA04C') + rect(0, 166, 160, 5, greens[0]) + path('M20 171H50L78 236H-10Z', '#F0CF96') + path('M30 171H40L52 236H16Z', '#FBE3B4') + oval(108, 226, 52, 6, '#4F7F40') + pedestal + statue +
    path('M66 236Q80 222 160 222V236Z', greens[1]) + times(34, (i) => circle(74 + (i % 17) * 5.2 + random() * 3, 226 + Math.floor(i / 17) * 6 + random() * 4, 2.2 + random(), ['#F0577A', '#D93A2B', '#FFC53D', '#FFF3D8', '#B65CB0'][Math.floor(random() * 5)])) +
    chair + pigeon(99, 32.4, 0.72);
}

export const STATUES = { 6: liberty, 9: pegasus, 15: luxembourgQueen };
