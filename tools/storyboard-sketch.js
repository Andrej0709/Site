// Draws the storyboard sketches for the process page: rough pencil frames, one per scene.
// Writes one HTML file per frame into <out>; tools/storyboard-sketch.sh screenshots them with headless Chrome.
//   node tools/storyboard-sketch.js <out-dir>
import fs from 'node:fs';
import path from 'node:path';

const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });

const W = 1600, H = 900;
const INK = '#2a2a2a', RED = '#d2462f', BLUE = '#2f6fd6';

// ---------- primitives (pencil strokes go through a wobble filter, drawn twice for a sketchy edge)
const g = (body) => `<g filter="url(#w1)">${body}</g><g filter="url(#w2)" opacity=".45">${body}</g>`;
const st = (c = INK, w = 4) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const rect = (x, y, w, h, r = 0, c, sw) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${st(c, sw)}/>`;
const ell = (cx, cy, rx, ry, c, sw) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${st(c, sw)}/>`;
const circ = (cx, cy, r, c, sw, dash) => `<circle cx="${cx}" cy="${cy}" r="${r}" ${st(c, sw)}${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const pth = (d, c, sw, extra = '') => `<path d="${d}" ${st(c, sw)} ${extra}/>`;
// diagonal shading, clipped to the box
const hatch = (x, y, w, h, gap = 16, c = INK) => { let s = ''; for (let i = -h; i < w; i += gap) s += `M${i} ${h}L${i + h} 0`; return `<svg x="${x}" y="${y}" width="${w}" height="${h}" overflow="hidden"><path d="${s}" ${st(c, 1.6)} opacity=".5"/></svg>`; };
const txt = (x, y, s, size = 40, c = INK, anchor = 'middle', weight = 400) => `<text x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="${anchor}" font-weight="${weight}">${s}</text>`;
const note = (x, y, s, anchor = 'start', c = RED) => txt(x, y, s, 30, c, anchor);
// arrow along a path ending at (ex, ey) pointing in direction ang (degrees)
const head = (ex, ey, ang, c = RED) => { const a = ang * Math.PI / 180, l = 22; const p = (d) => `${ex - l * Math.cos(a + d)} ${ey - l * Math.sin(a + d)}`; return pth(`M${p(0.45)}L${ex} ${ey}L${p(-0.45)}`, c, 4); };
const arrow = (d, ex, ey, ang, c = RED) => pth(d, c, 4) + head(ex, ey, ang, c);
const lines = (x, y, w, n, gap = 26, c = INK) => { let s = ''; for (let i = 0; i < n; i++) { const ww = w * (i === n - 1 ? 0.6 : 1); s += `M${x} ${y + i * gap}q${ww * 0.25} -6 ${ww * 0.5} 0t${ww * 0.5} 0`; } return pth(s, c, 3); };

// ---------- products
// AirPods case, front view. open = lid tilted back with the two buds inside
const caseF = (cx, cy, s = 1, open = false) => {
  const w = 300 * s, h = 210 * s, x = cx - w / 2, y = cy - h / 2;
  let o = rect(x, y, w, h, 70 * s) + pth(`M${x + 10 * s} ${y + 62 * s}H${x + w - 10 * s}`, INK, 3) + circ(cx, y + 120 * s, 5 * s, INK, 3);
  if (open) o += pth(`M${x + 14 * s} ${y + 4 * s}C${x + 20 * s} ${y - 120 * s} ${x + w - 20 * s} ${y - 120 * s} ${x + w - 14 * s} ${y + 4 * s}`) + pth(`M${cx - 40 * s} ${y + 2 * s}h80`, INK, 6);
  return o;
};
// one earbud: head + stem. flip mirrors it, k scales
const bud = (cx, cy, k = 1, flip = false) => {
  const f = flip ? -1 : 1;
  return `<g transform="translate(${cx} ${cy}) scale(${f * k} ${k})">` + ell(0, 0, 58, 50) + ell(-38, 8, 30, 26) + circ(10, -18, 9, INK, 6) + rect(10, 30, 34, 150, 17) + `</g>`;
};
// laptop, front view, screen and base
const lapF = (cx, cy, w, screen = '') => {
  const h = w * 0.62, x = cx - w / 2, y = cy - h;
  return rect(x, y, w, h, 14) + rect(x + 16, y + 16, w - 32, h - 28, 6, INK, 2.5) + pth(`M${cx - 34} ${y + 16}v12h68v-12`, INK, 2.5)
    + pth(`M${x - 40} ${cy + 4}H${x + w + 40}L${x + w + 10} ${cy + 26}H${x - 10}Z`) + screen;
};
// laptop seen from the side, lid open at angle a (degrees from the base)
const lapSide = (x, y, len, a, dir = 1, down = false) => {
  const r = a * Math.PI / 180, v = down ? 1 : -1;
  return pth(`M${x} ${y}h${dir * len}`, INK, 7) + pth(`M${x} ${y + 4 * v}l${dir * len * Math.cos(r)} ${v * len * Math.sin(r)}`, INK, 6);
};

// ---------- frame
const frame = (body, label) => `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#f4f1ea}svg{display:block;font-family:'Segoe Print','Comic Sans MS',cursive}</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
<filter id="w1"><feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>
<filter id="w2"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter>
<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .06 0"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="#f7f5ef"/><rect width="${W}" height="${H}" filter="url(#paper)"/>
${g(rect(28, 28, W - 56, H - 56, 6, INK, 5))}
${body}
${label ? `<text x="60" y="88" font-size="30" fill="#8a8578">${label}</text>` : ''}
</svg></body></html>`;

// ---------- AirPods (one take, glass rings)
const AIR = [
  () => g(txt(800, 480, 'AirPods Pro 3', 96, INK, 'middle', 700) + pth('M380 300C520 420 520 560 380 640', BLUE, 4) + pth('M1220 300C1080 420 1080 560 1220 640', BLUE, 4))
    + g(arrow('M470 700C620 760 820 760 960 720', 960, 720, -14) + note(800, 800, 'two glass waves sweep through the letters', 'middle')),
  () => g(caseF(800, 560, 1.1, true) + bud(640, 300, 0.75) + bud(980, 300, 0.75, true))
    + g(arrow('M180 760C330 720 480 650 580 600', 580, 600, -30) + arrow('M240 140C380 180 500 220 580 270', 580, 270, 24) + arrow('M1380 140C1240 180 1110 230 1050 270', 1050, 270, 150)
      + note(1540, 790, 'case, L and R arrive one by one', 'end') + note(1540, 830, 'lid opens as it lands', 'end')),
  () => g(`<g transform="translate(860 420) scale(3.4) rotate(-14)">${ell(0, 0, 58, 50)}${ell(-38, 8, 30, 26)}${circ(10, -18, 9, INK, 4)}${rect(10, 30, 34, 150, 17)}</g>`)
    + g(arrow('M220 230C400 160 560 160 700 220', 700, 220, 22) + note(120, 140, 'CAM: slow glide over the tip + mesh', 'start') + note(120, 820, 'macro, shallow focus', 'start')),
  () => g(pth(Array.from({ length: 48 }, (_, i) => { const a = i / 48 * Math.PI * 2, r = i % 2 ? 255 : 300; return `${i ? 'L' : 'M'}${800 + r * Math.cos(a)} ${450 + r * Math.sin(a)}`; }).join('') + 'Z', BLUE, 3) + circ(800, 450, 220, INK, 4)
      + txt(800, 420, 'The world’s best', 40) + txt(800, 470, 'in-ear Active Noise', 40) + txt(800, 520, 'Cancellation', 40))
    + g(note(1150, 170, 'spikes on every beat…', 'start') + note(1150, 210, '…then calm', 'start') + arrow('M1140 230C1100 260 1080 280 1060 300', 1060, 300, 130)),
  () => g(circ(800, 430, 140, BLUE, 3, '14 12') + circ(800, 430, 230, BLUE, 3, '14 12') + circ(800, 430, 330, BLUE, 3, '14 12') + bud(700, 360, 0.85) + bud(900, 360, 0.85, true) + txt(800, 800, 'Personalized Spatial Audio', 44))
    + g(note(1210, 160, 'rings grow out', 'start') + note(1210, 200, 'on the beat', 'start')),
  () => g(txt(800, 130, 'Live Translation', 40) + bud(820, 330, 1.7) + txt(380, 420, 'Bonjour', 72) + txt(1230, 420, 'Hello', 72, BLUE))
    + g(arrow('M470 460C560 500 620 500 680 470', 680, 470, -30) + arrow('M950 470C1000 500 1060 500 1120 460', 1120, 460, -30) + note(800, 820, 'goes in behind the bud, comes out translated', 'middle')),
  () => g(`<g transform="translate(1080 420) scale(2.6) rotate(18)">${ell(0, 0, 58, 50)}${ell(-38, 8, 30, 26)}${rect(10, 30, 34, 150, 17)}</g>` + txt(380, 430, 'Heart rate sensing', 44) + txt(380, 485, 'during workouts', 44)
      + pth('M930 360c-40 30 -40 90 0 120', BLUE, 3) + pth('M890 330c-60 45 -60 135 0 180', BLUE, 3) + pth('M850 300c-80 60 -80 180 0 240', BLUE, 3))
    + g(note(250, 800, 'sensor ripples in rhythm', 'start')),
  () => g(caseF(800, 580, 1.1, true) + bud(720, 250, 0.7) + bud(880, 250, 0.7, true))
    + g(arrow('M720 380V450', 720, 450, 90) + arrow('M880 380V450', 880, 450, 90) + arrow('M1060 420C1100 470 1100 520 1070 560', 1070, 560, 120) + note(1130, 450, 'lid closes', 'start') + note(250, 820, 'buds glide back into the case', 'start')),
  () => g(pth('M880 120L600 520H780L690 800L1020 360H830L930 120Z', '#3a9a6a', 4) + caseF(800, 500, 1) + txt(800, 830, 'Up to 8 hours listening time with ANC', 40))
    + g(note(1180, 200, 'green glass bolt', 'start') + note(1180, 240, 'behind the case', 'start')),
  () => g(circ(800, 430, 46, INK, 4) + txt(800, 545, 'logo', 34, '#8a8578') + caseF(1300, 760, 0.55))
    + g(arrow('M1300 650C1360 560 1420 500 1500 470', 1500, 470, -30) + note(800, 800, 'case leaves, logo fades in on white', 'middle'))
];

// ---------- MacBook (cut to the music)
const screenShapes = (cx, cy) => circ(cx - 90, cy, 34, INK, 3) + rect(cx - 20, cy - 50, 50, 80, 10, INK, 3) + circ(cx + 90, cy + 10, 26, INK, 3) + ell(cx + 10, cy + 60, 40, 14, INK, 3);
const MAC = [
  () => g(txt(800, 480, 'MacBook Pro', 110, INK, 'middle', 700)) + g(arrow('M500 600L420 660', 420, 660, 140) + arrow('M1100 600L1180 660', 1180, 660, 40) + note(800, 780, 'slow grow from frame 1, hard cut', 'middle')),
  () => g(hatch(30, 30, 500, 300, 22, BLUE) + txt(800, 480, 'Power unfolds', 96, INK, 'middle', 700)) + g(note(560, 200, '← blue gradient rises', 'start') + note(800, 620, 'word by word', 'middle')),
  () => g(lapSide(1040, 440, 480, 32, -1) + lapSide(1040, 470, 480, 32, -1, true))
    + g(arrow('M520 380C505 330 515 290 555 250', 555, 250, -45) + arrow('M520 530C505 580 515 620 555 660', 555, 660, 45) + note(800, 780, 'two MacBooks open in opposite directions', 'middle')),
  () => g(txt(420, 240, 'Supercharged by', 52) + rect(640, 300, 320, 320, 26) + txt(800, 490, 'M5', 96, INK, 'middle', 700) + pth('M640 300L740 380M960 300L860 380M640 620L740 540M960 620L860 540', INK, 2))
    + g(note(1040, 420, 'chip flies back', 'start') + note(1040, 460, 'into the distance', 'start') + arrow('M1030 480C1000 500 980 500 960 490', 960, 490, 170)),
  () => g(lapF(800, 640, 640, screenShapes(800, 450))) + g(pth('M280 520C280 220 1320 220 1320 520', RED, 4, 'stroke-dasharray="16 14"') + head(1320, 520, 90) + note(800, 820, 'CAM orbits, 3D scene renders on screen', 'middle')),
  () => g(txt(800, 140, 'Optimized for AI', 52) + lapF(800, 700, 640, rect(620, 380, 360, 220, 12, INK, 3) + lines(650, 430, 300, 5, 32))) + g(note(1170, 450, 'text writes', 'start') + note(1170, 490, 'itself', 'start')),
  () => g(lapF(520, 640, 520) + hatch(270, 318, 500, 322, 14) + lapF(1080, 640, 520) + txt(520, 790, 'Space Black', 36) + txt(1080, 790, 'Silver', 36)) + g(note(800, 150, 'two pro finishes, side by side', 'middle')),
  () => g(txt(800, 160, 'Up to 1600 nits', 56, INK, 'middle', 700) + lapF(800, 760, 760, pth('M480 600L640 440L760 540L880 400L1120 600', INK, 3) + circ(1000, 380, 40, INK, 3))) + g(note(1220, 260, 'wide on the display', 'start')),
  () => g(txt(700, 330, 'Up to 24 hours battery life', 62, INK, 'middle', 700) + lapF(1260, 820, 420)) + g(arrow('M1560 640C1500 620 1470 620 1440 630', 1440, 630, 170) + note(300, 820, 'laptop slides in', 'start')),
  () => g(txt(800, 200, '12MP Center Stage camera', 58, INK, 'middle', 700) + rect(300, 420, 1000, 380, 16) + pth('M730 420v34h140v-34', INK, 4) + circ(800, 437, 7)) + g(rect(680, 380, 240, 120, 6, RED, 3) + note(950, 360, 'push in on the notch', 'start')),
  () => g(pth('M180 520H1420L1400 580H200Z') + rect(420, 535, 70, 20, 8) + rect(540, 535, 70, 20, 8) + rect(700, 535, 110, 22, 6) + rect(860, 535, 90, 18, 4) + txt(800, 300, 'Thunderbolt 4 · HDMI · SDXC', 52, INK, 'middle', 700)
      + pth('M1380 620L1210 560', INK, 8) + rect(1150, 538, 60, 30, 8))
    + g(arrow('M1320 660C1270 650 1240 630 1220 600', 1220, 600, -120) + note(1050, 760, 'MagSafe snaps in on the beat', 'middle')),
  () => g(`<rect x="34" y="34" width="${W - 68}" height="${H - 68}" fill="#2a2a2a" opacity=".12"/>` + rect(560, 260, 480, 400, 40) + circ(800, 460, 110, '#3a9a6a', 6) + rect(160, 260, 330, 400, 40) + txt(325, 480, 'F12', 50))
    + g(note(1100, 300, 'dark close-up', 'start') + note(1100, 340, 'ring lights up', 'start')),
  () => g(rect(140, 300, 360, 220, 8) + txt(320, 425, 'MacBook Pro', 40) + rect(620, 300, 360, 220, 8) + lapSide(880, 400, 180, 32, -1) + lapSide(880, 414, 180, 32, -1, true) + rect(1100, 300, 360, 220, 8) + circ(1280, 410, 30))
    + g(arrow('M510 410H600', 600, 410, 0) + arrow('M990 410H1080', 1080, 410, 0) + note(800, 680, 'title, the opening move, then logo', 'middle'))
];

const write = (set, id) => set.forEach((fn, i) => fs.writeFileSync(path.join(out, `${id}-${String(i + 1).padStart(2, '0')}.html`), frame(fn(), String(i + 1))));
write(AIR, 'airpods');
write(MAC, 'macbook');
console.log(`wrote ${AIR.length + MAC.length} frames to ${out}`);
