// 만들어 준 글 도안을 다시 붙여 넣어도 같은 코수로 읽히는지 (한글, 줄임말, 영문)
// 실행: node crochet/test/roundtrip-test.js
const fs = require('fs'), vm = require('vm'), path = require('path');
for (const f of ['stitches.js', 'parser.js', 'model.js', 'layout.js', 'draw.js', 'sheet.js', 'grid.js', 'shapes.js', 'store.js']) {
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), { filename: f });
}
const DM = globalThis.DM;
let bad = 0, n = 0;
function check(name, type, text) {
  const m = DM.Model.build(text, type, {}), want = m.rounds.map(r => r.n).join(',');
  for (const lang of ['ko', 'sh', 'en']) {
    const back = DM.Model.written(m, lang).join('\n'), m2 = DM.Model.build(back, type, {}), got = m2.rounds.map(r => r.n).join(',');
    n++;
    if (got !== want || m2.problems) { bad++; console.log('FAIL', name, lang, '\n  want', want, '\n  got ', got, 'problems', m2.problems, '\n  text:\n   ' + back.split('\n').join('\n   ')); }
  }
}
DM.Shapes.EXAMPLES.forEach(ex => { if (!ex.grid) check(ex.name, ex.type, ex.text); });
for (const k of ['disc', 'ball', 'tube', 'cone', 'oval']) for (const st of [false, true]) { const r = DM.Shapes.make(k, { start: 6, inc: 5, even: 4, chain: 9, stagger: st }); check('shape ' + k, r.type, r.text); }
check('colors', 'round', '색: 갈색\n짧은뜨기 6\n늘려뜨기 6\n색: 연노랑\n(짧은뜨기, 늘려뜨기)*6');
check('mixed', 'round', '짧은뜨기 8\n(한길긴뜨기 2코 늘려뜨기)*8\n(한길긴뜨기 2코 모아뜨기, 사슬 2)*8\n짧은뜨기 이랑뜨기(뒤) 끝까지\n(짧은뜨기 2, 3코 늘려뜨기, 3코 모아뜨기, 건너뛰기, 사슬 1)*3, 짧은뜨기 끝까지');
check('post', 'rows', '사슬 12\n한길긴뜨기 12\n기둥코 3, (한길긴뜨기 앞걸어뜨기, 한길긴뜨기 뒤걸어뜨기)*5, 한길긴뜨기\n기둥코 1, 짧은뜨기 끝까지');
check('filet', 'rows', DM.Grid.filetText(DM.Grid.heart(true)));
check('leading ch', 'rows', '사슬 11\n짧은뜨기 10\n사슬 1, 짧은뜨기 10\n사슬 3, 한길긴뜨기 9');
console.log('round trips', n, 'bad', bad);
if (bad) process.exitCode = 1;
