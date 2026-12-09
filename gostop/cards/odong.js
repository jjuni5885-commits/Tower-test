// 11월 오동 피 3장(41, 42, 43) 그리기: node odong.js <출력 폴더>  (playwright 필요)
// 전통 화투 구성대로: 매끄러운 검은 잎, 통통한 검은 별꽃, 가는 줄기 끝의 둥근 망울. 43은 붉은 바닥의 쌍피
// 좌표는 본 삼은 패의 안쪽 칸(가로 415, 세로 667) 기준이고 T()로 우리 패 안쪽 칸에 맞춘다
const { chromium } = require('playwright');
const K = '#0d0a0a';
const star = (x, y, r, rot) => { let d = ''; for (let i = 0; i < 10; i++) { const a = (i * 36 - 90) * Math.PI / 180, q = i % 2 ? r * 0.52 : r; d += (i ? 'L' : 'M') + (Math.cos(a) * q).toFixed(1) + ',' + (Math.sin(a) * q).toFixed(1); }
  return `<path d="${d}Z" transform="translate(${x},${y}) rotate(${rot})" fill="${K}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/>`; };
const ln = (...p) => `<path d="M${p[0]},${p[1]} ${p.slice(2).map((v, i) => (i % 2 ? '' : 'L') + v + (i % 2 ? ' ' : ',')).join('')}" stroke="${K}" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const bud = (x, y, rot) => `<ellipse cx="${x}" cy="${y}" rx="18" ry="25" transform="rotate(${rot || 0} ${x} ${y})" fill="${K}"/>`;
const tulip = (x, y, rot) => `<path d="M0,26 C-24,22 -26,-4 -20,-30 L-8,-12 L0,-34 L8,-12 L20,-30 C26,-4 24,22 0,26Z" transform="translate(${x},${y}) rotate(${rot})" fill="${K}"/>`;
// 가지: 줄기 [x0,y0,x1,y1] 위 t 지점에서 망울 [bx,by]로
const sprig = (s, buds) => ln(...s) + buds.map(([t, bx, by]) => { const x = s[0] + (s[2] - s[0]) * t, y = s[1] + (s[3] - s[1]) * t; return (t < 1 ? ln(x, y, bx, by) : '') + bud(bx, by, Math.atan2(bx - x, y - by) * 90 / Math.PI * (t < 1 ? 1 : 0)); }).join('');
const CARDS = [
  { ox: 80, oy: 110, leaf: 'M60,492 C120,458 190,428 250,448 C292,440 312,388 380,382 C432,384 456,446 499,492 C462,492 438,508 436,540 C442,610 414,650 402,712 C384,680 330,676 288,664 C226,650 192,606 132,588 C108,582 88,586 60,596 Z',
    art: () => sprig([292, 300, 238, 185], [[1, 192, 155], [0.75, 272, 163], [0.6, 196, 220], [0.4, 312, 208], [0.2, 222, 265], [0.05, 344, 250]]) + sprig([176, 360, 150, 318], [[1, 106, 300], [0.5, 182, 290], [0.1, 98, 362]]) +
      ln(368, 372, 408, 318) + ln(378, 370, 436, 356) + tulip(416, 296, 28) + tulip(446, 350, 72) + star(190, 398, 62, -6) + star(290, 332, 68, 8) },
  { ox: 690, oy: 105, leaf: 'M696,500 C704,455 790,442 850,458 C870,463 884,469 890,474 C920,454 990,450 1040,470 C1078,492 1082,540 1076,590 C1075,630 1084,658 1092,682 C1050,650 950,636 890,668 C850,640 790,662 748,708 C738,660 690,600 696,500 Z',
    art: () => sprig([752, 322, 724, 256], [[1, 716, 226], [0.5, 786, 276], [0.15, 706, 300]]) + sprig([895, 405, 892, 215], [[1, 892, 182], [0.85, 940, 228], [0.68, 850, 262], [0.55, 952, 280], [0.35, 845, 320], [0.25, 945, 330]]) +
      sprig([1005, 458, 1020, 360], [[1, 1021, 330], [0.75, 1062, 366], [0.5, 962, 388], [0.3, 1060, 420]]) + star(756, 378, 65, -4) + star(866, 412, 65, 6) },
  { ox: 690, oy: 105, red: 'M680,540 C800,560 1000,560 1115,520 V800 H680Z',
    leaf: 'M680,545 C700,500 730,452 790,442 C850,436 900,446 940,420 C950,380 990,355 1030,362 C1082,372 1096,430 1101,520 L1115,524 L1115,562 C1060,540 1010,570 962,590 C952,610 942,624 935,634 C915,602 860,600 820,580 C800,560 770,541 740,541 C720,546 700,552 680,558 Z',
    art: () => sprig([772, 335, 786, 262], [[1, 786, 232], [0.6, 736, 282], [0.45, 822, 290], [0.1, 712, 322]]) + sprig([916, 285, 938, 172], [[1, 938, 142], [0.75, 878, 196], [0.7, 976, 198], [0.3, 868, 246], [0.25, 982, 248]]) +
      sprig([900, 440, 890, 420], [[0, 842, 426], [1, 876, 398]]) + star(770, 382, 68, -6) + star(910, 328, 66, 10) }];
function card(k) {
  const c = CARDS[k], sx = 225 / 415, sy = 383 / 667;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="258" height="420" viewBox="0 0 258 420"><rect width="258" height="420" rx="16" fill="#ef1d1d"/>
 <clipPath id="c"><rect x="16.5" y="18.5" width="225" height="383" rx="13"/></clipPath><rect x="16.5" y="18.5" width="225" height="383" rx="13" fill="#fff"/><g clip-path="url(#c)">
 <g transform="translate(${16.5 - c.ox * sx},${18.5 - c.oy * sy}) scale(${sx},${sy})">${c.red ? `<path d="${c.red}" fill="#ef1d1d"/>` : ''}${c.art()}<path d="${c.leaf}" fill="${K}"/></g>
 </g><rect x="16.5" y="18.5" width="225" height="383" rx="13" fill="none" stroke="${K}" stroke-width="3"/></svg>`; }
(async () => { const out = process.argv[2] || '.'; const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 258, height: 420 }, deviceScaleFactor: 2 });
  for (const [id, k] of [[41, 0], [42, 1], [43, 2]]) { await p.setContent(`<body style="margin:0;background:transparent">${card(k)}</body>`); await p.screenshot({ path: `${out}/n${id}.png`, omitBackground: true }); }
  await b.close(); })();
