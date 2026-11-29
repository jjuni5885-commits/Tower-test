// 제미나이 원본(assets/raw) → 게임용(public/art) + manifest.json
// 배경 bg_<맵>.png: 1600폭 JPG로 줄여 저장
// 스프라이트 spr_<이름>.png: 크로마키(#00FF00, 초록 그림은 #FF00FF) 제거, 번짐 억제, 여백 자르기, 피벗 계산
// 타이틀 title.png: 키아트(글자 없음)
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const RAW = path.join(ROOT, 'assets/raw');
const OUT = path.join(ROOT, 'public/art');
fs.mkdirSync(OUT, { recursive: true });

const manifest = { bg: {}, title: undefined, sprites: {} };

// 크로마키 배경을 테두리에서부터 번져 나가며 지운다(안쪽의 비슷한 색은 남김)
function keyOut(data, w, h, isKey) {
  const bg = new Uint8Array(w * h), q = [];
  const push = (x, y) => { const i = y * w + x; if (bg[i]) return; const o = i * 4; if (!isKey(data[o], data[o + 1], data[o + 2])) return; bg[i] = 1; q.push(i); };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (q.length) { const i = q.pop(), x = i % w, y = (i / w) | 0; if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1); }
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    if (bg[i]) { data[o + 3] = 0; continue; }
    // 가장자리 번짐 억제(자홍 또는 초록 성분 줄이기)
    const r = data[o], g = data[o + 1], b = data[o + 2];
    if (isKey === magentaKey && r > g + 40 && b > g + 40 && Math.abs(r - b) < 60) { data[o] = Math.min(r, g + 40); data[o + 2] = Math.min(b, g + 40); }
    if (isKey === greenKey && g > r + 40 && g > b + 40) data[o + 1] = Math.min(g, Math.max(r, b) + 30);
  }
}
const magentaKey = (r, g, b) => r > g + 60 && b > g + 60 && Math.abs(r - b) < 90;
const greenKey = (r, g, b) => g > r + 60 && g > b + 60;

// 큰 덩어리 하나만 남기고 떨어진 작은 잡티(가장 큰 덩어리의 3% 미만)를 지운다
function dropSpecks(data, w, h) {
  const lab = new Int32Array(w * h).fill(-1), sizes = [];
  for (let s = 0; s < w * h; s++) {
    if (lab[s] >= 0 || data[s * 4 + 3] === 0) continue;
    const id = sizes.length, q = [s]; lab[s] = id; let n = 0;
    while (q.length) {
      const i = q.pop(); n++; const x = i % w, y = (i / w) | 0;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && lab[j] < 0 && data[j * 4 + 3] > 0) { lab[j] = id; q.push(j); }
    }
    sizes.push(n);
  }
  const big = Math.max(0, ...sizes);
  for (let i = 0; i < w * h; i++) if (lab[i] >= 0 && sizes[lab[i]] < big * 0.03) data[i * 4 + 3] = 0;
}

// 잡티를 빼고 실제 그림이 있는 범위(열과 행에 불투명 점이 4개 이상)
function contentBox(data, w, h) {
  const col = new Int32Array(w), row = new Int32Array(h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 0) { col[x]++; row[y]++; }
  const first = (a) => a.findIndex((v) => v >= 4), last = (a) => a.length - 1 - [...a].reverse().findIndex((v) => v >= 4);
  return { x0: first(col), x1: last(col), y0: first(row), y1: last(row) };
}

// 탱크 시트: 4열 2줄, 제미나이는 왼쪽을 보게 그렸으므로 좌우를 뒤집어 오른쪽을 보게 한다
const SHEETS = {
  // 지형 질감 8칸(맵 순서). 칸 사이 검은 틈을 피해 안쪽만 쓴다
  sheet_tex: { cols: 4, rows: 2, key: 'none', inset: 0.07, names: ['sky', 'magma', 'glacier', 'neon', 'desert', 'jungle', 'orbit', 'citadel'], prefix: 'tex_' },
  sheet_bosses: { cols: 3, rows: 2, key: 'magenta', flip: true, noMark: true, names: ['crab', 'dragon', 'walrus', 'tower', 'beetle', 'fortress'], prefix: 'boss_' },
  sheet_tanks: { cols: 4, rows: 2, key: 'magenta', flip: true, names: ['vulcan', 'swarm', 'inferno', 'arc', 'drill', 'frost', 'bounce', 'shadow'], prefix: 'tank_' },
};

async function chroma(file, key) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const [kr, kg, kb] = key;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const d = Math.hypot(r - kr, g - kg, b - kb);
    if (d < 90) data[i + 3] = 0;
    else if (d < 160) {
      data[i + 3] = Math.round(255 * (d - 90) / 70);
      // 번짐 억제: 키 색 성분을 다른 두 채널 평균으로 눌러 준다
      if (kg === 255) data[i + 1] = Math.min(g, (r + b) / 2 + 20);
      else { data[i] = Math.min(r, g + 20); data[i + 2] = Math.min(b, g + 20); }
    }
  }
  return sharp(data, { raw: info }).trim({ threshold: 1 });
}

for (const f of fs.readdirSync(RAW).sort()) {
  const src = path.join(RAW, f);
  const name = f.replace(/\.(png|jpg|jpeg|webp)$/i, '');
  if (name.startsWith('bg_')) {
    const out = name + '.jpg';
    await sharp(src).resize({ width: 1600, withoutEnlargement: true }).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(OUT, out));
    manifest.bg[name.slice(3)] = out;
  } else if (name === 'title') {
    await sharp(src).resize({ width: 1600, withoutEnlargement: true }).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(OUT, 'title.jpg'));
    manifest.title = 'title.jpg';
  } else if (SHEETS[name]) {
    const sh = SHEETS[name];
    const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    // 제미나이 반짝이 표식(오른쪽 아래 회색 별) 지우기(그림 위에 겹친 시트는 원본에서 미리 덮음)
    if (!sh.noMark) for (let y = 600; y < 700; y++) for (let x = info.width - 160; x < info.width - 80; x++) {
      const o = (y * info.width + x) * 4, mx = Math.max(data[o], data[o + 1], data[o + 2]), mn = Math.min(data[o], data[o + 1], data[o + 2]);
      if (mx - mn < 40 && mx > 90) { data[o] = 255; data[o + 1] = 0; data[o + 2] = 255; }
    }
    const cw = Math.floor(info.width / sh.cols), ch = Math.floor(info.height / sh.rows);
    for (let i = 0; i < sh.names.length; i++) {
      const cx = (i % sh.cols) * cw, cy = Math.floor(i / sh.cols) * ch;
      if (sh.key === 'none') {
        const ix = Math.round(cw * sh.inset), iy = Math.round(ch * sh.inset);
        const out = sh.prefix + sh.names[i] + '.jpg';
        await sharp(src).extract({ left: cx + ix, top: cy + iy, width: cw - ix * 2, height: ch - iy * 2 }).jpeg({ quality: 88 }).toFile(path.join(OUT, out));
        manifest.sprites[sh.prefix + sh.names[i]] = { file: out, w: cw - ix * 2, h: ch - iy * 2 };
        continue;
      }
      const cell = Buffer.alloc(cw * ch * 4);
      for (let y = 0; y < ch; y++) data.copy(cell, y * cw * 4, ((cy + y) * info.width + cx) * 4, ((cy + y) * info.width + cx + cw) * 4);
      keyOut(cell, cw, ch, sh.key === 'magenta' ? magentaKey : greenKey);
      dropSpecks(cell, cw, ch);
      const b = contentBox(cell, cw, ch);
      let img = sharp(cell, { raw: { width: cw, height: ch, channels: 4 } }).extract({ left: b.x0, top: b.y0, width: b.x1 - b.x0 + 1, height: b.y1 - b.y0 + 1 });
      if (sh.flip) img = sharp(await img.png().toBuffer()).flop();
      const out = sh.prefix + sh.names[i] + '.png';
      const buf = await img.png({ compressionLevel: 9 }).toBuffer();
      fs.writeFileSync(path.join(OUT, out), buf);
      const meta = await sharp(buf).metadata();
      manifest.sprites[sh.prefix + sh.names[i]] = { file: out, w: meta.width, h: meta.height, pivot: [0.5, 1] };
    }
  } else if (name.startsWith('spr_')) {
    const magenta = name.endsWith('_m');
    const img = await chroma(src, magenta ? [255, 0, 255] : [0, 255, 0]);
    const out = name.replace(/_m$/, '') + '.png';
    const buf = await img.png({ compressionLevel: 9 }).toBuffer();
    fs.writeFileSync(path.join(OUT, out), buf);
    const meta = await sharp(buf).metadata();
    manifest.sprites[name.slice(4).replace(/_m$/, '')] = { file: out, w: meta.width, h: meta.height, pivot: [0.5, 0.9] };
  }
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
let total = 0; for (const f of fs.readdirSync(OUT)) total += fs.statSync(path.join(OUT, f)).size;
console.log('art', Object.keys(manifest.bg).length, 'bgs', (total / 1024).toFixed(0) + 'KB', manifest);
