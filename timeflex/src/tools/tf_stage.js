// 타임플렉스 판 파일 만들기: node tools/tf_stage.js 1   → src/stages_t1.js (정의는 tools/tf_st1.js)
// 정의: 길 꼭짓점(paths), 뱃길(sea), 물 칸 사각형(water: [c0, r0, c1, r1]), 장애물 수(obs), 바위 수(rocks), 씨앗(seed)
// 격자는 길에서 자동으로 만든다: '=' 길, 'G' 성문, '~' 물, '#' 바위, a b c 장애물, d 보물, '.' 건설 칸
const fs = require('fs'), path = require('path');
const ch = +(process.argv[2] || 1);
let D;
if (fs.existsSync(path.join(__dirname, 'tf_st' + ch + '.js'))) D = require('./tf_st' + ch + '.js');
else { const ctx = require('./fdload.js')(null, 'tf_eras.js'); const R = JSON.parse(ctx.run('JSON.stringify(TF_ROSTER[' + ch + '])')); const INFO = JSON.parse(ctx.run('(function(){var o={};for(var k in ENEMIES){var E=ENEMIES[k];if(E.tf)o[k]={dom:E.dom||(E.fly?"a":"g"),lane:E.lane||0,name:E.name,desc:E.desc}}return JSON.stringify(o)})()')); D = require('./tf_chap.js')(ch, R, INFO); D.speakers = {}; }
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function cellsOf(w, cols, rows) {
  const out = [];
  for (let i = 0; i + 1 < w.length; i++) {
    let [c0, r0] = w[i], [c1, r1] = w[i + 1];
    const dc = Math.sign(c1 - c0), dr = Math.sign(r1 - r0); if (dc && dr) throw new Error('대각선 길 ' + JSON.stringify(w[i]) + ' ' + JSON.stringify(w[i + 1]));
    let c = c0, r = r0;
    for (;;) { if (c >= 0 && r >= 0 && c < cols && r < rows) out.push([c, r]); if (c === c1 && r === r1) break; c += dc; r += dr; }
  }
  return out;
}
// v2.0 지형(팀장 12/4 "맵도 색상이나 시대 말고는 거의 동일"): S.feat = ['lake'|'ponds'|'river'|'lava'|'pits'|'cliff'|'grove'|'mound', ...]
// 길에서 먼 빈 땅을 찾아 자동으로 놓음. 길 바로 옆 한 줄은 건설 칸으로 남김(강만 길을 가로지르고, 길 칸은 둑길로 남음)
function feat(g, S, R, cols, rows) {
  const isP = (c, r) => g[r][c] === '=' || g[r][c] === 'G';
  // 길에서의 거리(체스판 거리)
  const D = [];
  for (let r = 0; r < rows; r++) { D.push([]); for (let c = 0; c < cols; c++) { let m = 99; for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < cols; cc++) if (isP(cc, rr)) m = Math.min(m, Math.max(Math.abs(cc - c), Math.abs(rr - r))); D[r].push(m); } }
  const set = (c, r, ch) => { if (c >= 0 && r >= 0 && c < cols && r < rows && g[r][c] === '.') g[r][c] = ch; };
  // 가장 먼 빈 칸(이미 쓴 자리에서도 멀게)
  const used = [];
  function farCell(minD) {
    let best = null, bs = -1;
    for (let r = 1; r < rows - 1; r++) for (let c = 0; c < cols; c++) {
      if (g[r][c] !== '.' || D[r][c] < minD) continue;
      let s = D[r][c] * 3 + R() * 1.5; used.forEach(([uc, ur]) => { s += Math.min(6, Math.hypot(uc - c, ur - r)) * 1.2; });
      if (s > bs) { bs = s; best = [c, r]; }
    }
    if (best) used.push(best);
    return best;
  }
  // 구불구불한 덩어리: 가운데에서 퍼지며 길에서 minD 이상인 칸만
  function blob(ch, n, minD) {
    const st = farCell(minD); if (!st) return 0;
    const cells = [st], seen = new Set([st + '']); let k = 0;
    set(st[0], st[1], ch);
    while (cells.length < n && k++ < 400) {
      const [c, r] = cells[Math.floor(R() * cells.length)], d = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(R() * 4)], nc = c + d[0], nr = r + d[1];
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows || seen.has(nc + ',' + nr) || g[nr][nc] !== '.' || D[nr][nc] < minD) continue;
      seen.add(nc + ',' + nr); cells.push([nc, nr]); set(nc, nr, ch);
    }
    return cells.length;
  }
  S.feat.forEach(f => {
    if (f === 'lake') blob('~', 14 + Math.floor(R() * 6), 2);
    else if (f === 'ponds') { blob('~', 6 + Math.floor(R() * 3), 2); blob('~', 5 + Math.floor(R() * 3), 2); }
    else if (f === 'lava') blob('L', 10 + Math.floor(R() * 5), 2);
    else if (f === 'pits') { blob('L', 5, 2); blob('L', 4, 2); }
    else if (f === 'cliff') { blob('#', 7 + Math.floor(R() * 3), 2); blob('#', 6, 2); }
    else if (f === 'grove') { for (let i = 0; i < 2; i++) { const st = farCell(2); if (!st) break; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (R() < 0.75 && D[st[1] + dr] && D[st[1] + dr][st[0] + dc] >= 2) set(st[0] + dc, st[1] + dr, 'abc'[Math.floor(R() * 3)]); } }
    else if (f === 'mound') { // 2x2 큰 장애물 하나
      // 길에서 2칸 떨어진 자리부터, 없으면 1칸(길 바로 옆)까지. 성문 둘레는 피함
      const Q = [[0, 0], [1, 0], [0, 1], [1, 1]];
      outer: for (const md of [2, 1]) for (let t = 0; t < 80; t++) { const c = Math.floor(R() * (cols - 1)), r = 1 + Math.floor(R() * (rows - 3)); if (Q.every(([a, b]) => g[r + b][c + a] === '.' && D[r + b][c + a] >= md && Q.every(([a2, b2]) => true))) { Q.forEach(([a, b]) => { g[r + b][c + a] = 'C'; }); break outer; } }
    }
    else if (f === 'river') { // 판을 가로지르는 강. 길 칸은 둑길로 남음
      let r = 5 + Math.floor(R() * 7);
      for (let c = 0; c < cols; c++) {
        if (c > 0 && R() < 0.3) r += R() < 0.5 ? -1 : 1; r = Math.max(3, Math.min(rows - 4, r));
        [r, r + 1].forEach(rr => { if (g[rr][c] === '.' || 'abcd#'.indexOf(g[rr][c]) >= 0) g[rr][c] = '~'; });
      }
    }
  });
}
function build(S) {
  const cols = S.cols || 10, rows = S.rows || 17, R = rng(S.seed || 7), g = [];
  for (let r = 0; r < rows; r++) g.push(Array(cols).fill('.'));
  (S.water || []).forEach(([c0, r0, c1, r1]) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (r >= 0 && c >= 0 && r < rows && c < cols) g[r][c] = '~'; });
  (S.sea || []).forEach(w => cellsOf(w, cols, rows).forEach(([c, r]) => { g[r][c] = '~'; }));
  S.paths.forEach(w => cellsOf(w, cols, rows).forEach(([c, r]) => { if (g[r][c] === '~') throw new Error(S.id + ' 길이 물을 지남 ' + c + ',' + r); g[r][c] = '='; }));
  S.paths.forEach(w => { const e = w[w.length - 1]; g[e[1]][e[0]] = 'G'; });
  // v2.0 그려 둔 지형(S.ter: [글자, c0, r0, c1, r1]). 길과 성문 칸은 그대로(물 위 길은 둑길). 'W'는 물(뜨거운 테마는 용암), 'T'는 숲(장애물)
  (S.ter || []).forEach(([ch0, c0, r0, c1, r1]) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { if (r < 0 || c < 0 || r >= rows || c >= cols || g[r][c] === '=' || g[r][c] === 'G') continue; g[r][c] = ch0 === 'W' ? (S.hot ? 'L' : '~') : ch0 === 'T' ? (R() < 0.55 ? 'a' : R() < 0.6 ? 'b' : 'c') : ch0; } });
  if (S.feat) feat(g, S, R, cols, rows);
  const free = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (g[r][c] === '.') free.push([c, r]);
  function put(ch, n) { for (let i = 0; i < n && free.length; i++) { const j = Math.floor(R() * free.length), [c, r] = free.splice(j, 1)[0]; g[r][c] = ch; } }
  // 지형물(2x2 'C')이 차지한 네 칸만큼 흩어진 바위와 장애물을 줄여 건설 칸 수를 맞춤
  const nC = Math.floor(g.reduce((n, row) => n + row.filter(x => x === 'C').length, 0) / 4);
  put('#', Math.max(0, (S.rocks == null ? 4 : S.rocks) - nC));
  const ob = Math.max(0, (S.obs == null ? 8 : S.obs) - 3 * nC); for (let i = 0; i < ob; i++) put('abc'[Math.floor(R() * 3)], 1);
  put('d', S.chest == null ? 1 : S.chest);
  (S.fixed || []).forEach(([c, r, ch]) => { g[r][c] = ch; });
  return g.map(r => r.join(''));
}
const keys = ['id', 'ch', 'no', 'name', 'region', 'theme', 'cols', 'rows', 'grid', 'paths', 'fork', 'sea', 'air', 'waves', 'gold', 'hpMul', 'bud', 'late', 'pool', 'intro', 'boss', 'focus', 'focusK', 'rule', 'ruleName', 'ruleDesc', 'need', 'reward', 'desc', 'gateStage', 'tips'];
let out = '// ===== stages_t' + ch + '.js : 타임플렉스 ' + ch + '장 ' + D.chapter + ' (tools/tf_stage.js가 tools/tf_st' + ch + '.js에서 만듦, 직접 고치지 말 것) =====\n';
Object.keys(D.speakers || {}).forEach(k => { out += 'SPEAKERS.' + k + ' = ' + JSON.stringify(D.speakers[k]) + ';\n'; });
D.stages.forEach((S, i) => {
  S.ch = ch; S.no = i + 1; S.id = 'c' + ch + 's' + (S.no < 10 ? '0' : '') + S.no; S.cols = S.cols || 10; S.rows = S.rows || 17;
  S.grid = build(S);
  if (!S.rule) { S.rule = null; S.ruleName = ''; S.ruleDesc = ''; }
  const o = {}; keys.forEach(k => { if (S[k] !== undefined) o[k] = S[k]; });
  out += 'MAPS.push(' + JSON.stringify(o).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1: ') + ');\n';
  if (S.story) out += 'STORY.' + S.id + ' = ' + JSON.stringify(S.story) + ';\n';
});
if (D.ending) out += 'STORY.c' + ch + 'end = ' + JSON.stringify(D.ending) + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'src', 'stages_t' + ch + '.js'), out);
console.log('stages_t' + ch + '.js', D.stages.length + '판');
if (process.env.SHOWGRID) D.stages.forEach(S => { console.log(S.id, S.name); S.grid.forEach(r => console.log('  ' + r)); });
