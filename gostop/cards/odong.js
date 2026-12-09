// 11월 오동 피 3장(41, 42, 43) 그리기: node odong.js <출력 폴더>  (playwright 필요)
// 실제 화투처럼 꽃, 망울, 잎 모두 검은색. 43은 붉은 바닥의 쌍피
const { chromium } = require('playwright');
const K = '#0d0a0a', W = 'stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"';
function star(x, y, r, rot) { let d = ''; for (let i = 0; i < 10; i++) { const a = (i * 36 - 90) * Math.PI / 180, q = i % 2 ? r * 0.46 : r; d += (i ? 'L' : 'M') + (Math.cos(a) * q).toFixed(1) + ',' + (Math.sin(a) * q).toFixed(1); }
  return `<path d="${d}Z" transform="translate(${x},${y}) rotate(${rot})" fill="${K}" ${W}/>`; }
// 꽃대: 굽은 줄기 양쪽에 둥근 망울
function sprig(x0, y0, x1, y1, bend, n) { const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2; let s = `<path d="M${x0},${y0} Q${mx},${my} ${x1},${y1}" stroke="${K}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
  for (let i = 0; i < n; i++) { const t = 0.34 + 0.66 * i / (n - 1 || 1); const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1, y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1;
    const lastB = i === n - 1, side = lastB ? 0 : (i % 2 ? 1 : -1), bx = x + side * 19, by = y - (lastB ? 12 : 9);
    if (side) s += `<path d="M${x},${y + 4} Q${x + side * 8},${y + 2} ${bx},${by}" stroke="${K}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    s += `<ellipse cx="${bx}" cy="${by}" rx="8.4" ry="12" transform="rotate(${side * 28} ${bx} ${by})" fill="${K}"/>`; }
  return s; }
const LEAF = [
  'M24,262 C56,238 98,236 128,250 C150,222 196,214 234,236 C236,280 222,312 196,336 C180,350 168,362 160,380 C140,362 104,362 78,350 C46,334 26,300 24,262 Z',
  'M28,256 C66,230 104,232 129,250 C154,232 192,230 230,256 C234,304 208,346 174,374 C160,360 146,360 131,378 C116,360 102,360 88,374 C54,346 24,304 28,256 Z',
  'M234,262 C202,238 160,236 130,250 C108,222 62,214 24,236 C22,280 36,312 62,336 C78,350 90,362 98,380 C118,362 154,362 180,350 C212,334 232,300 234,262 Z'];
function card(k) {
  const up = k === 2 ? -26 : 0;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="258" height="420" viewBox="0 0 258 420"><rect width="258" height="420" rx="16" fill="#ef1d1d"/>
 <clipPath id="c"><rect x="16.5" y="18.5" width="225" height="383" rx="13"/></clipPath><rect x="16.5" y="18.5" width="225" height="383" rx="13" fill="#fff"/><g clip-path="url(#c)">`;
  if (k === 2) s += `<path d="M0,300 C50,318 90,322 129,312 C170,302 210,296 258,306 V430 H0Z" fill="#ef1d1d"/>`;
  s += `<g transform="translate(0,${up})">`;
  if (k === 0) s += sprig(96, 236, 78, 62, 26, 5) + sprig(176, 232, 204, 118, -14, 3) + sprig(52, 250, 40, 150, 10, 3);
  if (k === 1) s += sprig(138, 240, 128, 52, -8, 6) + sprig(64, 246, 44, 112, 14, 4) + sprig(200, 246, 214, 128, -10, 4);
  if (k === 2) s += sprig(160, 236, 178, 78, -24, 5) + sprig(82, 232, 54, 118, 14, 3) + sprig(206, 250, 218, 150, -10, 3);
  s += `<path d="${LEAF[k]}" fill="${K}" ${W}/>`;
  if (k === 0) s += star(74, 226, 34, -8) + star(140, 186, 38, 10);
  if (k === 1) s += star(82, 214, 36, -10) + star(158, 224, 38, 8);
  if (k === 2) s += star(184, 226, 34, 8) + star(118, 186, 38, -10);
  return s + `</g></g><rect x="16.5" y="18.5" width="225" height="383" rx="13" fill="none" stroke="${K}" stroke-width="3"/></svg>`; }
(async () => { const out = process.argv[2] || '.'; const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 258, height: 420 }, deviceScaleFactor: 2 });
  for (const [id, k] of [[41, 0], [42, 1], [43, 2]]) { await p.setContent(`<body style="margin:0;background:transparent">${card(k)}</body>`); await p.screenshot({ path: `${out}/n${id}.png`, omitBackground: true }); }
  await b.close(); })();
