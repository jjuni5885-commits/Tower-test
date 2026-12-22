// 해석기, 모양 만들기, 예시 도안 시험. 실행: node crochet/test/parser-test.js
const fs = require('fs'), vm = require('vm'), path = require('path');
for (const f of ['stitches.js', 'parser.js', 'model.js', 'layout.js', 'draw.js', 'sheet.js', 'grid.js', 'shapes.js', 'store.js']) {
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), { filename: f });
}
const DM = globalThis.DM;
let fail = 0;
function counts(text, type) { return DM.Model.build(text, type || 'round', {}).rounds.map(r => r.n).join(','); }
function eq(name, got, want) { if (got !== want) { fail++; console.log('FAIL', name, '\n   got ', got, '\n   want', want); } }
eq('ko full', counts('짧은뜨기 6\n짧은뜨기 2코 늘려뜨기 6\n(짧은뜨기, 짧은뜨기 2코 늘려뜨기)*6'), '6,12,18');
eq('ko short', counts('짧6\n늘6\n(짧1 늘1)*6\n(짧2, 늘1) 6번\n(짧3 늘1)×6'), '6,12,18,24,30');
eq('ko spaced', counts('짧은 뜨기 6\n늘려 뜨기 6\n(짧은 뜨기 1, 늘려뜨기 1) x 6'), '6,12,18');
eq('ko numerals', counts('짧은뜨기 여섯 코\n늘려뜨기 여섯 번\n(짧은뜨기 한 코, 늘려뜨기 한 번) 여섯 번 반복'), '6,12,18');
eq('en', counts('6 sc in mr\ninc x6\n(sc, inc) x6\n(2 sc, inc) x6\n*ignored'), '6,12,18,24');
eq('en long', counts('Rnd 1: 6 sc in magic ring (6)\nRnd 2: 2 sc in each st around (12)\nRnd 3: (sc in next st, 2 sc in next st) x 6 (18)\nRnd 4: sc in next 2 sts, inc, (sc 2, inc) x5'), '6,12,18,24');
eq('symbols', counts('x6\nv6\n(x, v)*6\n(x x v)*6'), '6,12,18,24');
eq('all', counts('짧은뜨기 6\n늘려뜨기 끝까지\n(짧은뜨기, 늘려뜨기) 끝까지\n짧은뜨기 끝까지'), '6,12,18,18');
eq('range', counts('짧은뜨기 6\n늘 6\n3~5단: 짧은뜨기 12\n(짧, 줄)*4'), '6,12,12,12,12,8');
eq('prefix', counts('1단: 짧은뜨기 6\n2단 늘려뜨기 6\nR3: (sc, inc) x6\n4. 짧은뜨기 18'), '6,12,18,18');
eq('dec', counts('짧은뜨기 12\n짧은뜨기 2코 모아뜨기 6\n3코 모아뜨기 2'), '12,6,2');
eq('inc3', counts('짧은뜨기 6\n짧은뜨기 3코 늘려뜨기 6\n3코 늘려뜨기 2, 짧은뜨기 16'), '6,18,22');
eq('dc', counts('한길긴뜨기 12\n한길긴뜨기 2코 늘려뜨기 12\n(한길 1, 한길 늘려뜨기)*12\ndc2tog x18'), '12,24,36,18');
eq('join', counts('짧은뜨기 6, 빼뜨기\n기둥코 1, 늘려뜨기 6, 빼뜨기'), '6,12');
eq('rows', counts('사슬 11\n짧은뜨기 10\n기둥코 1, 짧은뜨기 10\n기둥코 3, 한길긴뜨기 9', 'rows'), '10,10,10');
eq('rows auto chain', counts('짧은뜨기 10\n짧은뜨기 10', 'rows'), '10,10');
eq('oval', counts('사슬 6\n짧은뜨기 4, 짧은뜨기 3코 늘려뜨기, 짧은뜨기 3, 짧은뜨기 2코 늘려뜨기', 'oval'), '12');
eq('total ok', String(DM.Model.build('짧은뜨기 6 (6코)\n늘려뜨기 6 = 12\n(짧, 늘)*6 → 18코', 'round').problems), '0');
eq('total bad', String(DM.Model.build('짧은뜨기 6 (7코)', 'round').problems), '1');
eq('mismatch', String(DM.Model.build('짧은뜨기 6\n짧은뜨기 5', 'round').problems), '1');
eq('blo', DM.Stitch.key(DM.Parser.parseBody('짧은뜨기 이랑뜨기(뒤) 6'.replace(/이랑(뜨기)?\s*\(\s*뒤\s*\)/, '뒤이랑뜨기')).items[0].kind), 'sc.blo');
eq('blo2', DM.Stitch.key(DM.Parser.parse('BLO sc 6')[0].items[0].kind), 'sc.blo');
eq('fpdc', DM.Stitch.key(DM.Parser.parse('fpdc 4')[0].items[0].kind), 'dc.fp');
eq('color', JSON.stringify(DM.Model.build('색: 갈색\n짧은뜨기 6\n늘 6 @연노랑\n짧은뜨기 12', 'round').rounds.map(r => r.colorName)), '["갈색","연노랑","연노랑"]');
eq('note', counts('# 머리\n짧은뜨기 6\n\n// 메모\n늘려뜨기 6'), '6,12');
eq('written en', DM.Model.written(DM.Model.build('짧6\n늘6\n(짧1, 늘1)*6\n짧은뜨기 끝까지', 'round'), 'en').join(' | '), 'Rnd 1: in MR, sc 6 (6) | Rnd 2: inc 6 (12) | Rnd 3: (sc, inc) x6 (18) | Rnd 4: sc around (18)');
eq('written sh', DM.Model.written(DM.Model.build('짧은뜨기 6\n(짧은뜨기 2, 짧은뜨기 2코 늘려뜨기)*2', 'round'), 'sh').join(' | '), '1단: 매직링에 짧6 (6코) | 2단: (짧2, 늘1)×2 (8코)');
// 입력 중인 낱말은 오류가 아니다
eq('typing', String(DM.Model.build('짧은뜨기 6\n짧은뜨', 'round', { cursorLine: 1 }).rounds.length), '2');
eq('typing2', DM.Model.build('짧은뜨기 6\n(짧은뜨기, 늘ㄹ', 'round', { cursorLine: 1 }).info[1].status === 'err' ? 'err' : 'no err', 'no err');
eq('typing2 control', DM.Model.build('짧은뜨기 6\n(짧은뜨기, 늘ㄹ', 'round', {}).info[1].status, 'err');
eq('not typing', String(DM.Model.build('짧은뜨기 6\n뭐지 6', 'round', { cursorLine: 1 }).problems), '1');
console.log(fail ? fail + ' FAILED' : 'all passed');
if (fail) process.exitCode = 1;
// 추가 시험
(function () {
  let f2 = 0;
  function eq2(name, got, want) { if (got !== want) { f2++; console.log('FAIL', name, '\n   got ', got, '\n   want', want); } }
  eq2('repeat suffix', counts('짧은뜨기 6\n늘려뜨기 6\n짧은뜨기 12, 3단 반복\n(짧, 줄)*4'), '6,12,12,12,12,8');
  eq2('tch counts', counts('사슬 13\n짧은뜨기 12\n기둥코 3, 한길긴뜨기 11\n기둥코 3, 한길긴뜨기 끝까지\n기둥코 1, 짧은뜨기 끝까지', 'rows'), '12,12,12,12');
  for (const k of ['disc', 'ball', 'tube', 'cone', 'oval']) {
    for (const st of [false, true]) {
      const r = DM.Shapes.make(k, { start: 6, inc: 6, even: 5, chain: 8, stagger: st });
      eq2('shape ' + k + (st ? ' stagger' : ''), String(r.problems), '0');
    }
  }
  const b = DM.Shapes.make('ball', { start: 6, inc: 6, even: 5 });
  eq2('ball rounds', b.rounds + '/' + b.last, '16/6');
  DM.Shapes.EXAMPLES.forEach(function (ex) {
    if (ex.grid) return;
    eq2('example ' + ex.name, String(DM.Model.build(ex.text, ex.type, {}).problems), '0');
  });
  // 방안뜨기 → 글 도안 → 코수
  const g = DM.Grid.heart(true);
  const fm = DM.Model.build(DM.Grid.filetText(g), 'rows', {});
  eq2('filet', fm.problems + ':' + fm.rounds.length + ':' + fm.rounds[0].n, '0:12:40');
  eq2('grid written', DM.Grid.written(DM.Grid.heart(false), 'ko')[1], '2단 →: 아이보리 6, 빨강 1, 아이보리 6');
  console.log(f2 ? f2 + ' FAILED (추가)' : 'extra passed');
  if (f2) process.exitCode = 1;
})();
