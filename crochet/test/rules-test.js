// 읽기 규칙 시험: 반복 표현, 모든 코에, 증감 없이, 같은 코에, 영문 별표 반복, 단 번호 꼴, 모르는 말 처리, 통째로 붙여 넣은 글
// 실행: node crochet/test/rules-test.js
const fs = require('fs'), vm = require('vm'), path = require('path');
for (const f of ['stitches.js', 'parser.js', 'model.js', 'layout.js', 'draw.js', 'sheet.js', 'grid.js', 'shapes.js', 'store.js']) {
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), { filename: f });
}
const DM = globalThis.DM;
let fail = 0;
function build(text, type) { return DM.Model.build(text, type || 'round', {}); }
function counts(text, type) { return build(text, type).rounds.map(r => r.n).join(','); }
function probs(text, type) { return String(build(text, type).problems); }
function eq(name, got, want) { if (got !== want) { fail++; console.log('FAIL', name, '\n   got ', got, '\n   want', want); } }

eq('every st', counts('짧은뜨기 6\n모든 코에 늘려뜨기\n코마다 짧은뜨기\n모든 코에 짧은뜨기 2'), '6,12,12,24');
eq('every st 2', counts('짧은뜨기 6\n모든 코에 짧은뜨기 2코 늘려뜨기 (12)\n매 코마다 짧은뜨기 1코'), '6,12,12');
eq('repeat word', counts('짧6\n늘6\n짧1 늘1 반복\n짧2, 늘1 반복 (24)\n(짧3, 늘1) 반복'), '6,12,18,24,30');
eq('repeat line', counts('짧은뜨기 12\n짧은뜨기 2코, 모아뜨기 1번을 3번 반복'), '12,9');
eq('repeat line 2', counts('짧은뜨기 6\n늘려뜨기 6\n짧은뜨기 1, 늘려뜨기 1, 6번 반복\n짧은뜨기 2코, 늘려뜨기 1코를 6회 반복\n늘려뜨기 6 반복, 짧은뜨기 18'), '6,12,18,24,30');
eq('two readings', counts('짧6\n늘6\n짧1 늘1 x6\n짧은뜨기 2, 늘려뜨기 6번\n짧은뜨기 3, 늘려뜨기 ×6 (30)'), '6,12,18,24,30');
eq('two readings problems', probs('짧6\n늘6\n짧1 늘1 x6\n짧은뜨기 2, 늘려뜨기 6번\n짧은뜨기 3, 늘려뜨기 ×6 (30)'), '0');
eq('as written when it fits', counts('짧은뜨기 12\n짧은뜨기 6, 늘려뜨기 6번'), '12,18');
eq('repeat word prefers line', counts('짧은뜨기 12\n짧은뜨기 2, 모아뜨기 3번 반복'), '12,9');
eq('even', counts('짧은뜨기 6\n늘려뜨기 6\n증감 없이 3단\n증감없이 짧은뜨기 12'), '6,12,12,12,12,12');
eq('even dc', (function () { var m = build('한길긴뜨기 12\n증감 없이'); return m.rounds[1].n + ' ' + m.rounds[1].ops[0].kind.b; })(), '12 dc');
eq('even total', probs('짧은뜨기 6\n늘려뜨기 6\n3~5단: 증감 없이 12코'), '0');
eq('n rounds', counts('짧은뜨기 6\n늘려뜨기 6\n짧은뜨기 12, 3단 반복'), '6,12,12,12,12');
eq('tail same as round number is a label', counts('짧은뜨기 6\n늘려뜨기 6\n짧은뜨기 12, 3단'), '6,12,12');
eq('same st', counts('사슬 3, 한길긴뜨기 11, 빼뜨기\n사슬 3, 같은 코에 한길긴뜨기 1, 한길긴뜨기 2코 늘려뜨기 11, 빼뜨기 (24)'), '12,24');
eq('same st problems', probs('사슬 3, 한길긴뜨기 11, 빼뜨기\n사슬 3, 같은 코에 한길긴뜨기 1, 한길긴뜨기 2코 늘려뜨기 11, 빼뜨기 (24)'), '0');
eq('same st ref', counts('한길긴뜨기 12\n기둥코 3, 기둥코와 같은 코에 한길긴뜨기 1, 한길긴뜨기 2코 늘려뜨기 끝까지, 빼뜨기'), '12,24');
eq('same after ch1', counts('짧은뜨기 12\n기둥코 1, 같은 코에 짧은뜨기 1, 짧은뜨기 끝까지, 빼뜨기'), '12,12');
eq('same hdc ch2', counts('긴뜨기 12\n사슬 2, 같은 코에 긴뜨기 1, 긴뜨기 11, 빼뜨기'), '12,12');
eq('v stitch rows', (function () { var m = build('사슬 16\n한길긴뜨기 13\n기둥코 3, (건너뛰기 1, 한길긴뜨기 1, 사슬 1, 같은 코에 한길긴뜨기 1) 끝까지', 'rows'); return m.rounds.map(r => r.n).join(',') + ' p' + m.problems; })(), '13,19 p0');
eq('one st', counts('짧은뜨기 6\n한 코에 짧은뜨기 3, 짧은뜨기 5'), '6,8');
eq('one st shell', (function () { var m = build('짧은뜨기 12\n(건너뛰기 2, 한 코에 (한길긴뜨기 2, 사슬 2, 한길긴뜨기 2))*4'); return m.rounds[1].n + ' c' + m.rounds[1].consumed + ' p' + m.problems; })(), '24 c12 p0');
eq('en shell', (function () { var m = build('sc 12\n(sk 2, (2 dc, ch 2, 2 dc) in next st) x4'); return m.rounds[1].n + ' c' + m.rounds[1].consumed + ' p' + m.problems; })(), '24 c12 p0');
eq('en v stitch rows', counts('ch 16\ndc 13\nch 3, (sk 1, (dc, ch 1, dc) in next st) across', 'rows'), '13,19');
eq('share ids', (function () { var r = build('sc 12\n(sk 2, (2 dc, ch 2, 2 dc) in next st) x4').rounds[1]; return r.ops.slice(0, 7).map(o => o.share == null ? '-' : o.share).join(''); })(), '--2--22');
eq('en star', counts('6 sc in MR\n*inc; rep from * around\n*sc, inc; repeat from * 5 more times\n*sc 2, inc* 6 times\nsc in first st, *inc, sc 3; rep from * to end, sc in last 3 sts'), '6,12,18,24,29');
eq('en star problems', probs('6 sc in MR\n*inc; rep from * around\n*sc, inc; repeat from * 5 more times\n*sc 2, inc* 6 times\nsc in first st, *inc, sc 3; rep from * to end, sc in last 3 sts'), '0');
eq('en repeat', counts('6 sc in MR\ninc, repeat 6 times\nsc, inc, repeat 6 times\n(sc 2, inc) repeat around'), '6,12,18,24');
eq('en prefixes', counts('6 sc in MR\nRnds 2-4: sc around\nRound 5 to 6: inc around\n7R: 24X\nR8-R9: 24X\nRnd 10 (12): dec around'), '6,6,6,6,12,24,24,24,24,12');
eq('ko prefixes', counts('1단: 짧은뜨기 6\n2단~3단: 짧은뜨기 6\n4R 6V\n5-6단 짧은뜨기 12'), '6,6,6,12,12,12');
eq('named totals', counts('6 sc in MR (6 sc)\ninc x6 (12 sc)\n(sc, inc) x6 = 18 sc\n(sc 2, inc) x6 (24 sts)\nsc around (24 sts total)'), '6,12,18,24,24');
eq('named totals problems', probs('6 sc in MR (6 sc)\ninc x6 (12 sc)\n(sc, inc) x6 = 18 sc\n(sc 2, inc) x6 (24 sts)\nsc around (24 sts total)'), '0');
eq('named total caught', probs('6 sc in MR (6 sc)\ninc x6 (13 sc)'), '1');
eq('counts as', (function () { var m = build('ch 3 (counts as dc), 11 dc in ring, sl st to first dc\nch 3 (counts as first dc), dc in same st, 2 dc in each st around, join with sl st (24 dc)'); return m.rounds.map(r => r.n).join(',') + ' p' + m.problems; })(), '12,24 p0');
eq('tch note', counts('사슬 21\n짧은뜨기 20\n사슬 3 (기둥코), 한길긴뜨기 19', 'rows'), '20,20');
eq('note paren', counts('6 sc in MR (first round)\ninc x6'), '6,12');
eq('prose paren ignored', (function () { var m = build('6 sc in MR (see note 3)\ninc x6'); return m.rounds.map(r => r.n).join(',') + ' ' + m.info[0].status; })(), '6,12 ok');
eq('paren with typo flagged', (function () { var m = build('짧은뜨기 6\n늘려뜨기 6 (짧은뜨기 2, 늘려뜩기)'); return m.rounds.map(r => r.n).join(',') + ' ' + m.info[1].status; })(), '6,12 err');
eq('x notation', counts('12F\n12FV\n(F, FV)*12'), '12,24,36');
eq('times x', counts('6 sc in MR\n(inc) 6x\n(sc, inc) 6x\n(2x 1v)*6'), '6,12,18,24');
eq('x stays sc', counts('x6\nv6\n(x, v)*6\n(x x v)*6\n(2x 2v)*6'), '6,12,18,24,36');
eq('skip next', (function () { var m = build('ch 13\nsc 12\nch 1, sc in first st, (ch 1, skip next st, sc in next st) across, sc in last st', 'rows'); return m.rounds[1].n + ' c' + m.rounds[1].consumed; })(), '12 c12');
eq('dec over', counts('sc 12\n(sc 2, dec over next 2 sts) x3'), '12,9');
eq('n times before', counts('짧은뜨기 6\n6번 늘려뜨기\n(짧은뜨기 1, 늘려뜨기 1) 6번'), '6,12,18');
eq('tch counted with join', (function () { var r = build('한길긴뜨기 12\n기둥코 3, 한길긴뜨기 11, 빼뜨기').rounds[1]; return r.n + ' ' + !!r.ops[0].kind.cnt + ' ' + r.ops[r.ops.length - 1].kind.m; })(), '12 true join');
eq('tch ch2 not counted', (function () { var r = build('긴뜨기 12\n기둥코 2, 긴뜨기 12, 빼뜨기').rounds[1]; return r.n + ' ' + !!r.ops[0].kind.cnt + ' ' + r.ops[r.ops.length - 1].kind.m; })(), '12 false join');
eq('to end with join', counts('한길긴뜨기 12\n기둥코 3, 한길긴뜨기 2코 늘려뜨기 끝까지, 빼뜨기'), '12,23');
// 글 도안으로 풀었다가 다시 읽어도 같은지 (같은 코에, 조개 무늬)
['ko', 'sh', 'en'].forEach(function (lang) {
  [['사슬 3, 한길긴뜨기 11, 빼뜨기\n사슬 3, 같은 코에 한길긴뜨기 1, 한길긴뜨기 2코 늘려뜨기 11, 빼뜨기', 'round'],
   ['짧은뜨기 12\n(건너뛰기 2, 한 코에 (한길긴뜨기 2, 사슬 2, 한길긴뜨기 2))*4\n짧은뜨기 끝까지', 'round'],
   ['사슬 16\n한길긴뜨기 13\n기둥코 3, (건너뛰기 1, 한길긴뜨기 1, 사슬 1, 같은 코에 한길긴뜨기 1) 끝까지', 'rows'],
   ['짧은뜨기 6\n늘려뜨기 6\n짧1 늘1 x6\n짧은뜨기 2, 모아뜨기 1번을 6번 반복\n증감 없이 2단', 'round']].forEach(function (c, i) {
    var m1 = build(c[0], c[1]), text = DM.Model.written(m1, lang).filter(function (l) { return !/^(시작|Ch )/.test(l) || c[1] !== 'round'; }).join('\n');
    var body = text.replace(/^시작: /m, '').replace(/^Ch (\d+)$/m, 'ch $1');
    var m2 = build(body, c[1]);
    eq('round trip ' + lang + ' ' + i, m2.rounds.map(r => r.n).join(',') + ' p' + m2.problems, m1.rounds.map(r => r.n).join(',') + ' p' + m1.problems);
  });
});
eq('tail label', counts('짧은뜨기 6 (1단)\n늘려뜨기 6 (2단)\n(짧은뜨기, 늘려뜨기)*6 - 3단'), '6,12,18');
eq('tail rounds', counts('짧은뜨기 6\n늘려뜨기 6\n짧은뜨기 12, 4단\n짧은뜨기 12, 2단 반복'), '6,12,12,12,12,12,12,12');
eq('group not total', counts('짧은뜨기 6\n기둥코 1, (짧은뜨기 6)\n짧은뜨기 3, (짧은뜨기 3)'), '6,6,6');
eq('note paren quiet', (function () { var m = build('짧은뜨기 6 (여기서 실 색 바꿈)\n늘려뜨기 6 (솜 넣기)'); return m.rounds.map(r => r.n).join(',') + ' p' + m.problems; })(), '6,12 p0');
eq('typo in group still flagged', probs('짧은뜨기 6\n(짧은뜨기, 늘려뜩기)*6'), '1');
// 모르는 말: 잘못 적은 뜨기 이름은 오류, 설명하는 말은 넘어갔다고만 알림, 뜨기 없는 줄은 메모
eq('prose is a hint', (function () { var m = build('1단: 매직링에 짧은뜨기 6코를 떠 줍니다\n2단: 먼저 늘려뜨기를 6번 합니다\n3단: 짧은뜨기 12코 예쁘게'); return m.rounds.map(r => r.n).join(',') + ' p' + m.problems + ' ' + m.info[2].status + ' ' + !!m.info[2].hint; })(), '6,12,12 p0 ok true');
eq('typo glued', (function () { var m = build('짧은뜨기 6\n짧은뜨기 3, 늘려뜩기 3'); return m.info[1].status + ' ' + (m.info[1].msg.indexOf('뜩기') >= 0); })(), 'err true');
eq('typo with number', (function () { var m = build('짧은뜨기 6\n짧은뜨기 6, 쨟은뜨기 6'); return m.info[1].status; })(), 'err');
eq('typo short latin', build('6 sc in MR\n6 scc, inc x6').info[1].status, 'err');
eq('headings are notes', (function () { var m = build('머리\n짧은뜨기 6\n늘려뜨기 6\n마무리: 돗바늘로 조여 주기 2번\n귀 (2개 만들기)\n짧은뜨기 12\n다리 2개'); return m.rounds.map(r => r.n).join(',') + ' p' + m.problems + ' ' + [0, 3, 4, 6].map(i => m.info[i].kind).join(','); })(), '6,12,12 p0 note,note,note,note');
eq('restart notice', (function () { var m = build('머리\n1단: 매직링에 짧은뜨기 6\n2단: 늘려뜨기 6\n귀\n1단: 매직링에 짧은뜨기 6'); return String(m.restart) + ' ' + /새 부분/.test(m.notice || ''); })(), '4 true');
eq('no restart notice', String(build('1단: 매직링에 짧은뜨기 6\n2단: 늘려뜨기 6\n짧은뜨기 12, 2단 반복').restart), 'undefined');
eq('stitchless with number is an error', build('짧은뜨기 6\n뭐지 6').info[1].status, 'err');
// 한 글자 줄임말은 낱말 속에서 잡지 않는다
eq('short inside words', (function () { var m = build('짧은뜨기 6\n늘6\n짧1늘1 반복\n(짧2 늘)*6\n짧 6, 줄 9\n긴 꼬리는 나중에 답니다\n한 줄에 한 단씩'); return m.rounds.map(r => r.n).join(',') + ' ' + m.info[5].kind + ',' + m.info[6].kind; })(), '6,12,18,24,15 note,note');
eq('needle is not inc', (function () { var m = build('짧은뜨기 6\n늘려뜨기 6\n돗바늘로 마무리'); return m.rounds.length + ' ' + m.info[2].kind; })(), '2 note');
eq('total words', counts('짧은뜨기 6\n늘려뜨기 6 모두 12코\n(짧은뜨기, 늘려뜨기)*6 전부 18코\n짧은뜨기 모두'), '6,12,18,18');
// 통째로 붙여 넣은 글: 풀어 쓴 문장, 책 꼴, 영문 한길 원형
eq('prose ko', (function () { var m = build('매직링에 짧은뜨기 6코를 떠 줍니다\n모든 코에 늘려뜨기를 해서 12코를 만듭니다\n짧은뜨기 1코, 늘려뜨기 1코를 6번 반복합니다 (18코)\n짧은뜨기 2코 뜨고 늘려뜨기 1코, 이것을 6번 반복해요\n증감 없이 짧은뜨기로 3단을 뜹니다\n짧은뜨기 2코 뜨고 2코 모아뜨기, 끝까지 반복'); return m.rounds.map(r => r.n).join(',') + ' p' + m.problems; })(), '6,12,18,24,24,24,24,18 p0');
eq('blog ko', (function () { var m = build('<머리>\n1단: 원형코에 짧은뜨기 6코\n2단: 짧은뜨기 2코 늘려뜨기 x 6 = 12코\n4단: (짧1, 늘1)*6 [18]\n5단: 짧은뜨기 2코 + 늘려뜨기 1코, 6회 반복 (24코)\n6단 : 짧 3, 늘 1 × 6 → 30\n7단~8단: 증감없이 30코\n11단: 짧은뜨기 3코, 줄여뜨기 1코 x 6 (24코)\n12단: 뒷고리만 짧은뜨기 24\n15단: 짧2줄1 반복 (18)\n마무리: 돗바늘로 남은 코를 조여 줍니다\n※ 솜은 12단쯤에서 넣어 주세요'); return m.rounds.map(r => r.n).join(',') + ' p' + m.problems; })(), '6,12,18,24,30,30,30,24,24,18 p0');
eq('book en', (function () { var m = build('HEAD\nRnd 1: With pink, 6 sc in magic ring. (6 sts)\nRnd 2: 2 sc in each st around. (12 sts)\nRnd 3: [Sc in next st, 2 sc in next st] 6 times. (18 sts)\nRnd 4: *Sc in next 2 sts, 2 sc in next st; rep from * around. (24 sts)\nRnds 5-7: Sc in each st around.\nRnd 8: [Sc in next 2 sts, sc2tog] 6 times. (18 sts)\nStuff firmly.\nRnd 9: (sc, dec) x 6 [12]\nFasten off, leaving a long tail.'); return m.rounds.map(r => r.n).join(',') + ' p' + m.problems; })(), '6,12,18,24,24,24,24,18,12 p0');
eq('doily en', (function () { var m = build('Ch 4, sl st to first ch to form a ring.\nRnd 1: Ch 3 (counts as first dc here and throughout), 11 dc in ring, join with sl st to top of beg ch-3. (12 dc)\nRnd 2: Ch 3, dc in same st, 2 dc in each st around, join. (24 dc)\nRnd 3: Ch 3, 2 dc in next st, *dc in next st, 2 dc in next st; rep from * around, join. (36 dc)\nRnd 4: Ch 1, sc in same st, *sk 2 sts, 5 dc in next st, sk 2 sts, sc in next st; rep from * around, join with sl st to first sc.'); return m.start.kind + ' ' + m.rounds.map(r => r.n + '/' + r.consumed).join(',') + ' p' + m.problems; })(), 'chring 12/12,24/12,36/24,36/36 p0');
eq('partial repeat needs a join', probs('짧은뜨기 20\n(짧은뜨기 2, 늘려뜨기) 끝까지'), '1');
eq('typo near abbr', (function () { var m = build('6 sc in MR\ninc x6\nsc, icn, sc 9, inc'); return m.info[2].status; })(), 'err');
eq('en prose hint', (function () { var m = build('6 sc in MR\nwith white yarn work inc x6 loosely'); return m.rounds[1].n + ' ' + m.info[1].status + ' ' + !!m.info[1].hint; })(), '12 ok true');
console.log(fail ? fail + ' FAILED' : 'rules passed');
if (fail) process.exitCode = 1;
