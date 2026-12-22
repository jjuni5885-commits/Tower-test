// 아무 글이나 넣어도 멈추지 않는지, 좌표에 NaN이 없는지
// 실행: node crochet/test/fuzz-test.js
const fs = require('fs'), vm = require('vm'), path = require('path');
for (const f of ['stitches.js', 'parser.js', 'model.js', 'layout.js', 'draw.js', 'sheet.js', 'grid.js', 'shapes.js', 'store.js']) {
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), { filename: f });
}
const DM = globalThis.DM;
const words = ['짧은뜨기', '늘려뜨기', '모아뜨기', '사슬', '빼뜨기', '기둥코', '한길긴뜨기', '긴뜨기', '두길긴뜨기', '건너뛰기', '끝까지', '구슬뜨기', '팝콘뜨기', '퍼프', '피코',
  '이랑뜨기(뒤)', '앞걸어뜨기', '매직링', '(', ')', ',', '*', 'x', '6', '2', '3코', '1', '12', '0', '번', '반복', '색:', '@빨강', 'sc', 'inc', 'dec', 'dc', 'ch', 'in next st',
  '~', '단:', '#', '뭐지', 'abc', '99999', '(18코)', '=', '→', '2코 늘려뜨기', '3코 모아뜨기', 'sc2tog', 'BLO', '\n', '\n', '\n', ' ',
  '같은 코에', '한 코에', '모든 코에', '증감 없이', 'in same st', 'rep from *', 'repeat', 'around', 'across', '6번 반복', 'times', 'more', '(counts as dc)',
  'Rnds 2-4:', '1R:', 'FV', 'in each st', 'as', 'to', 'first', 'x6', '5단', '(12 sc)', 'in next ch-2 sp', '6x', '\n'];
let seed = 12345;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
function gen() { let s = '', n = 3 + Math.floor(rnd() * 60); for (let i = 0; i < n; i++) s += words[Math.floor(rnd() * words.length)] + (rnd() < 0.7 ? ' ' : ''); return s; }
function finite(items) {
  for (const it of items) {
    if (it.t === 'p') { for (const v of it.d) if (typeof v === 'number' && !Number.isFinite(v)) return false; }
    else if (!Number.isFinite(it.x) || !Number.isFinite(it.y)) return false;
  }
  return true;
}
const fixed = ['', '\n\n', '# 메모만', '색: 빨강', '사슬 5', '사슬 5\n', '짧은뜨기 99999', '((((짧은뜨기', '짧은뜨기 6))))', '(짧은뜨기 2, (늘려뜨기, (모아뜨기)*2)*2)*3',
  '짧은뜨기 0', '끝까지', '(끝까지)*3', '건너뛰기 끝까지', '기둥코 3', '빼뜨기', '짧은뜨기 6\n건너뛰기 6\n짧은뜨기 3', '짧은뜨기 6\n모아뜨기 3\n모아뜨기 2\n모아뜨기 1\n모아뜨기',
  '1~200단: 짧은뜨기 6', '짧은뜨기 1\n늘려뜨기\n3코 늘려뜨기 2', '사슬 1\n짧은뜨기 1', '피코 5, 피코', '(사슬 3)*50'];
let n = 0, bad = 0;
const opts = [{}, { flat: 'off' }, { flat: 0 }, { flat: 2, label: 'box', sym: 60 }, { label: 'none', sym: 170, stroke: 220, plus: true, guides: false, collapse: false, written: true, lang: 'en' }];
for (let i = 0; i < 1500 + fixed.length; i++) {
  const text = i < fixed.length ? fixed[i] : gen();
  for (const type of ['round', 'oval', 'rows']) {
    const opt = Object.assign({ legend: true }, opts[i % opts.length]);
    try {
      const m = DM.Model.build(text, type, { cursorLine: i % 3 });
      const sh = DM.Sheet.build({ name: '시험', notes: '메모', opt }, m);
      DM.Model.written(m, 'ko'); DM.Model.written(m, 'en'); DM.Model.written(m, 'sh');
      if (!finite(sh.items) || !Number.isFinite(sh.w) || !Number.isFinite(sh.h)) { bad++; if (bad < 6) console.log('NaN', type, JSON.stringify(text.slice(0, 120))); }
      n++;
    } catch (e) { bad++; if (bad < 6) console.log('THROW', type, JSON.stringify(text.slice(0, 160)), '\n  ', e.stack.split('\n').slice(0, 3).join('\n   ')); }
  }
}
console.log('cases', n, 'bad', bad);
if (bad) process.exitCode = 1;
