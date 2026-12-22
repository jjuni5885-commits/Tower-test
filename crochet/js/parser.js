/* 글 도안 해석기
   "짧은뜨기 6", "(짧은뜨기 2, 짧은뜨기 2코 늘려뜨기)*6", "(sc 2, inc) x6", "(짧2, 늘1)×6"
   같은 글을 읽어 줄마다 묶음 구조(AST)로 바꾼다. */
(function (root) {
  'use strict';
  var DM = root.DM = root.DM || {};

  // ── 한글 사전: [말, 종류, 값, 짧은말 여부] ──
  var KO = [
    ['짧은뜨기', 'BASE', 'sc'], ['짧은', 'BASE', 'sc'], ['짧뜨', 'BASE', 'sc'], ['짧', 'BASE', 'sc', 1],
    ['한길긴뜨기', 'BASE', 'dc'], ['한길긴', 'BASE', 'dc'], ['한길', 'BASE', 'dc'],
    ['두길긴뜨기', 'BASE', 'tr'], ['두길긴', 'BASE', 'tr'], ['두길', 'BASE', 'tr'],
    ['세길긴뜨기', 'BASE', 'dtr'], ['세길긴', 'BASE', 'dtr'], ['세길', 'BASE', 'dtr'],
    ['네길긴뜨기', 'BASE', 'ttr'], ['네길긴', 'BASE', 'ttr'], ['네길', 'BASE', 'ttr'],
    ['긴뜨기', 'BASE', 'hdc'], ['긴', 'BASE', 'hdc', 1],
    ['빼뜨기', 'BASE', 'sl'], ['빼', 'BASE', 'sl', 1],
    ['사슬뜨기', 'BASE', 'ch'], ['사슬코', 'BASE', 'ch'], ['사슬', 'BASE', 'ch'], ['체인', 'BASE', 'ch'],
    ['기둥사슬', 'TCH'], ['기둥코', 'TCH'], ['기둥', 'TCH'],
    ['늘려뜨기', 'INC'], ['늘리기', 'INC'], ['늘림', 'INC'], ['늘려', 'INC'], ['늘', 'INC', null, 1],
    ['모아뜨기', 'DEC'], ['줄여뜨기', 'DEC'], ['줄이기', 'DEC'], ['줄임', 'DEC'], ['모아', 'DEC'], ['줄여', 'DEC'], ['줄', 'DEC', null, 1],
    ['구슬뜨기', 'CL'], ['구슬', 'CL'], ['팝콘뜨기', 'PC'], ['팝콘', 'PC'], ['퍼프뜨기', 'PUFF'], ['퍼프', 'PUFF'],
    ['뒤이랑뜨기', 'LOOP', 'b'], ['뒷이랑뜨기', 'LOOP', 'b'], ['뒤이랑', 'LOOP', 'b'], ['뒷이랑', 'LOOP', 'b'],
    ['뒷고리', 'LOOP', 'b'], ['뒤고리', 'LOOP', 'b'],
    ['앞이랑뜨기', 'LOOP', 'f'], ['앞이랑', 'LOOP', 'f'], ['앞고리', 'LOOP', 'f'],
    ['이랑뜨기', 'LOOP', 'b'], ['이랑', 'LOOP', 'b'],
    ['앞걸어뜨기', 'POST', 'f'], ['앞걸어', 'POST', 'f'], ['앞걸이', 'POST', 'f'],
    ['뒤걸어뜨기', 'POST', 'b'], ['뒤걸어', 'POST', 'b'], ['뒤걸이', 'POST', 'b'],
    ['건너뛰기', 'SKIP'], ['건너뛰고', 'SKIP'], ['건너뛰', 'SKIP'], ['건너', 'SKIP'], ['스킵', 'SKIP'],
    ['매직서클', 'MR'], ['매직링', 'MR'], ['원형기초코', 'MR'], ['원형코', 'MR'],
    ['피코뜨기', 'PICOT'], ['피코', 'PICOT'],
    ['되돌아짧은뜨기', 'RSC'], ['게뜨기', 'RSC'],
    ['단끝까지', 'ALL'], ['끝까지', 'ALL'], ['한바퀴', 'ALL'], ['전부', 'ALL'], ['모두', 'ALL'],
    ['반복', 'REPWORD'], ['번', 'UNIT_REP'], ['회', 'UNIT_REP'], ['코', 'UNIT_ST'], ['개', 'UNIT_ST'],
    ['총', 'TOTAL'], ['합계', 'TOTAL']
  ];
  KO.sort(function (a, b) { return b[0].length - a[0].length; });

  // 뜻 없이 지나가는 말
  var KO_IGNORE = ['그리고', '그다음', '다음', '뜨고', '뜨기', '뜬다', '뜹니다', '합니다', '한다', '해요', '하기', '마다', '만들기', '고리',
    '시작', '단', '줄', '행', '후', '각', '첫', '안에', '안', '에', '를', '을', '로'];
  KO_IGNORE.sort(function (a, b) { return b.length - a.length; });

  var EN = [
    [/^half[\s-]*double(\s+crochet)?\b/i, 'BASE', 'hdc'],
    [/^double[\s-]*treble(\s+crochet)?\b/i, 'BASE', 'dtr'],
    [/^(treble|triple)(\s+crochet)?\b/i, 'BASE', 'tr'],
    [/^double(\s+crochet)?\b/i, 'BASE', 'dc'],
    [/^single(\s+crochet)?\b/i, 'BASE', 'sc'],
    [/^slip[\s-]*stitch(es)?\b/i, 'BASE', 'sl'], [/^sl[\s-]*st\b/i, 'BASE', 'sl'], [/^(slst|ss|sl)\b/i, 'BASE', 'sl'],
    [/^magic\s+(ring|circle|loop)\b/i, 'MR'], [/^(mr|mc)\b/i, 'MR'],
    [/^fp(?=sc|hdc|dc|tr)/i, 'POST', 'f'], [/^bp(?=sc|hdc|dc|tr)/i, 'POST', 'b'],
    [/^hdc(?![a-z])/i, 'BASE', 'hdc'], [/^dtr(?![a-z])/i, 'BASE', 'dtr'], [/^(trtr|ttr)(?![a-z])/i, 'BASE', 'ttr'],
    [/^sc(?![a-z])/i, 'BASE', 'sc'], [/^dc(?![a-z])/i, 'BASE', 'dc'], [/^(tr|tc)(?![a-z])/i, 'BASE', 'tr'],
    [/^(turning[\s-]*ch(ains?)?|t-?ch)(?![a-z])/i, 'TCH'],
    [/^(chains?|ch)(?![a-z])/i, 'BASE', 'ch'],
    [/^(inv\s*dec|decrease|dec)(?![a-z])/i, 'DEC'], [/^(increase|inc)(?![a-z])/i, 'INC'],
    [/^tog(ether)?\b/i, 'TOG'],
    [/^(skip|sk)(?![a-z])/i, 'SKIP'],
    [/^(blo|back\s+loops?(\s+only)?)\b/i, 'LOOP', 'b'], [/^(flo|front\s+loops?(\s+only)?)\b/i, 'LOOP', 'f'],
    [/^(popcorn|pc)\b/i, 'PC'], [/^(bobble|bo|cluster|cl)\b/i, 'CL'], [/^(puff|ps)\b/i, 'PUFF'],
    [/^picot\b/i, 'PICOT'], [/^(rsc|crab(\s+stitch)?)\b/i, 'RSC'],
    [/^(around|to\s+(the\s+)?end)\b/i, 'ALL'], [/^times?\b/i, 'UNIT_REP'], [/^(sts?|stitch(es)?)\b/i, 'UNIT_ST'],
    [/^(in|into)\b/i, 'IN'], [/^(next|same)\b/i, 'NEXT'], [/^each\b/i, 'EACH'], [/^(rep|repeat)\b/i, 'REPWORD'],
    [/^(of|the|and|then|a|an|from|turn|join|with|work|make|to|form|ring|fo|fasten\s+off|rnd|round|row|r)\b/i, 'IGN']
  ];
  var EN_WORDS = ['sc', 'hdc', 'dc', 'tr', 'dtr', 'ch', 'sl st', 'inc', 'dec', 'skip', 'blo', 'flo', 'around', 'popcorn', 'bobble', 'puff', 'picot', 'magic ring'];

  var NAME_TOK = { BASE: 1, INC: 1, DEC: 1, ST: 1, CL: 1, PC: 1, PUFF: 1, LOOP: 1, POST: 1, SKIP: 1, TCH: 1, PICOT: 1, RSC: 1, TOG: 1 };

  function isHangul(c) { return /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(c); }

  // 글자 사이 띄어쓰기를 허용하며 맞춰 본다 ("짧은 뜨기")
  function matchKo(s, i, word) {
    var j = i, c;
    for (c = 0; c < word.length; c++) {
      if (c > 0) while (s[j] === ' ') j++;
      if (s[j] !== word[c]) return -1;
      j++;
    }
    return j;
  }
  function findKo(s, i) {
    for (var k = 0; k < KO.length; k++) {
      var e = matchKo(s, i, KO[k][0]);
      if (e > 0) return { e: e, ent: KO[k] };
    }
    return null;
  }

  // "여섯 코", "열두 번", "육 코" 같은 한글 숫자 (단위 앞에서만)
  var N1 = { '하나': 1, '한': 1, '둘': 2, '두': 2, '셋': 3, '세': 3, '넷': 4, '네': 4, '다섯': 5, '여섯': 6, '일곱': 7, '여덟': 8, '아홉': 9 };
  var N10 = { '열': 10, '스물': 20, '스무': 20, '서른': 30, '마흔': 40, '쉰': 50, '예순': 60, '일흔': 70, '여든': 80, '아흔': 90 };
  var S1 = { '일': 1, '이': 2, '삼': 3, '사': 4, '오': 5, '육': 6, '칠': 7, '팔': 8, '구': 9 };
  var RE_NATIVE = /^(열|스물|스무|서른|마흔|쉰|예순|일흔|여든|아흔)?\s?(하나|한|둘|두|셋|세|넷|네|다섯|여섯|일곱|여덟|아홉)?(?=\s?(코|번|회|개|바퀴))/;
  var RE_SINO = /^(?:([일이삼사오육칠팔구])?(백))?(?:([일이삼사오육칠팔구])?(십))?([일이삼사오육칠팔구])?(?=\s?(코|번|회|개))/;
  function koNumber(s, i) {
    var rest = s.slice(i), m = RE_NATIVE.exec(rest), v;
    if (m && (m[1] || m[2])) { v = (m[1] ? N10[m[1]] : 0) + (m[2] ? N1[m[2]] : 0); return { v: v, e: i + m[0].length }; }
    m = RE_SINO.exec(rest);
    if (m && m[0].length) {
      v = (m[2] ? (m[1] ? S1[m[1]] : 1) * 100 : 0) + (m[4] ? (m[3] ? S1[m[3]] : 1) * 10 : 0) + (m[5] ? S1[m[5]] : 0);
      if (v > 0) return { v: v, e: i + m[0].length };
    }
    return null;
  }

  function tokenize(src) {
    var s = src, i = 0, n = s.length, out = [], unknown = [], ch, m, rest, k;
    function prev() { return out[out.length - 1]; }
    function unk(txt) { if (txt && unknown.indexOf(txt) < 0) unknown.push(txt); out.push({ k: 'UNK', v: txt }); }
    while (i < n) {
      ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      rest = s.slice(i);
      m = /^\d+/.exec(rest);
      if (m) { out.push({ k: 'NUM', v: Math.min(parseInt(m[0], 10), 9999) }); i += m[0].length; continue; }
      if ('([{（［'.indexOf(ch) >= 0) { out.push({ k: 'LP' }); i++; continue; }
      if (')]}）］'.indexOf(ch) >= 0) { out.push({ k: 'RP' }); i++; continue; }
      if (',，、+;·/&'.indexOf(ch) >= 0) { out.push({ k: 'COMMA' }); i++; continue; }
      if ('*×✕⨯'.indexOf(ch) >= 0) { out.push({ k: 'STAR' }); i++; continue; }
      if (ch === '=' || ch === '→' || ch === '⇒') { i++; if (s[i] === '>') i++; out.push({ k: 'TOTAL' }); continue; }
      if (ch === '-' && s[i + 1] === '>') { out.push({ k: 'TOTAL' }); i += 2; continue; }
      if (':：.-~–—_|!?\'"`<>'.indexOf(ch) >= 0) { i++; continue; }

      if (isHangul(ch)) {
        var hit = findKo(s, i);
        if (hit) {
          var e = hit.ent, tok = { k: e[1] };
          if (e[2] != null) tok.v = e[2];
          if (e[3]) tok.short = true;
          out.push(tok); i = hit.e;
          m = /^(에서|에다가|에다|에|으로|로|을|를|씩|와|과|은|는)(?![가-힣])/.exec(s.slice(i));
          if (m) i += m[0].length;
          continue;
        }
        var nm = koNumber(s, i);
        if (nm) { out.push({ k: 'NUM', v: nm.v }); i = nm.e; continue; }
        var ig = null;
        for (k = 0; k < KO_IGNORE.length; k++) if (rest.indexOf(KO_IGNORE[k]) === 0) { ig = KO_IGNORE[k]; break; }
        if (ig) { i += ig.length; continue; }
        // 모르는 말: 아는 말이 다시 시작될 때까지 모아 둔다
        var j = i + 1;
        while (j < n && isHangul(s[j]) && !findKo(s, j)) j++;
        unk(s.slice(i, j)); i = j; continue;
      }

      if (/[a-z]/i.test(ch)) {
        m = /^([XxVvAWMTF])(?![a-zA-Z])/.exec(rest);
        if (m) {
          var c1 = m[1], p = prev();
          if (c1 === 'x' || c1 === 'X') {
            if (/^[xX]\s*\d/.test(rest) && p && (p.k === 'RP' || NAME_TOK[p.k])) out.push({ k: 'STAR' });
            else out.push({ k: 'BASE', v: 'sc', en: true });
          } else if (c1 === 'v' || c1 === 'V') out.push({ k: 'ST', v: { b: 'sc', m: 'inc', n: 2 } });
          else if (c1 === 'A') out.push({ k: 'ST', v: { b: 'sc', m: 'dec', n: 2 } });
          else if (c1 === 'W') out.push({ k: 'ST', v: { b: 'sc', m: 'inc', n: 3 } });
          else if (c1 === 'M') out.push({ k: 'ST', v: { b: 'sc', m: 'dec', n: 3 } });
          else if (c1 === 'T') out.push({ k: 'BASE', v: 'hdc', en: true });
          else out.push({ k: 'BASE', v: 'dc', en: true });
          i++; continue;
        }
        var got = false;
        for (k = 0; k < EN.length; k++) {
          m = EN[k][0].exec(rest);
          if (m) {
            var t2 = { k: EN[k][1] };
            if (EN[k][2]) t2.v = EN[k][2];
            if (t2.k === 'BASE') t2.en = true;
            out.push(t2); i += m[0].length; got = true; break;
          }
        }
        if (got) continue;
        m = /^[a-z]+/i.exec(rest);
        unk(m[0]); i += m[0].length; continue;
      }
      unk(ch); i++;
    }
    return { toks: out, unknown: unknown };
  }

  var MODES = { INC: 'inc', DEC: 'dec', CL: 'cl', PC: 'pc', PUFF: 'puff' };
  var DEFN = { inc: 2, dec: 2, cl: 3, pc: 5, puff: 3 };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // 한 줄(단 내용)을 묶음 구조로
  function parseBody(src) {
    var tk = tokenize(src), toks = tk.toks, pos = 0;
    var meta = { total: null, ring: false, unknown: tk.unknown };
    function peek(o) { return toks[pos + (o || 0)]; }
    function next() { return toks[pos++]; }
    function is(t, k) { return !!t && t.k === k; }
    function starter(t) {
      return !!t && (t.k === 'BASE' || t.k === 'ST' || !!MODES[t.k] || t.k === 'LOOP' || t.k === 'POST' ||
        t.k === 'SKIP' || t.k === 'TCH' || t.k === 'PICOT' || t.k === 'RSC');
    }
    function modeAhead(o) {   // "2코 늘려뜨기" 꼴이 o 위치에서 시작하는가
      return is(peek(o), 'NUM') && is(peek(o + 1), 'UNIT_ST') && !!peek(o + 2) && !!MODES[peek(o + 2).k];
    }
    function eatRepUnits() { while (is(peek(), 'UNIT_REP') || is(peek(), 'REPWORD')) next(); }

    function parseRep() {
      var t = peek(), rep = 1, got = false;
      if (is(t, 'STAR')) {
        next();
        if (is(peek(), 'NUM')) { rep = next().v; got = true; }
        else if (is(peek(), 'ALL')) { next(); return Infinity; }
      } else if (is(t, 'NUM') && !starter(peek(1)) && !modeAhead(0)) { rep = next().v; got = true; }
      else if (is(t, 'ALL')) { next(); return Infinity; }
      else if (is(t, 'REPWORD')) { next(); if (is(peek(), 'NUM')) { rep = next().v; got = true; } }
      if (got) { if (is(peek(), 'UNIT_ST')) next(); eatRepUnits(); }
      return rep === Infinity ? rep : clamp(rep, 0, 500);
    }

    function parseStitch() {
      var lead = null, leadUnit = false, t;
      if (is(peek(), 'NUM')) {
        lead = next().v;
        if (is(peek(), 'UNIT_ST')) { next(); leadUnit = true; }
        if (!starter(peek())) return { type: 'num', v: lead };
      }
      var kind = { b: 'sc', m: 'one', n: 1 }, hasBase = false, hasMode = false, baseTok = null;
      while (is(peek(), 'LOOP') || is(peek(), 'POST')) { t = next(); if (t.k === 'LOOP') kind.loop = t.v; else kind.post = t.v; }
      t = peek();
      if (!t) return null;
      if (t.k === 'BASE') { kind.b = t.v; hasBase = true; baseTok = t; next(); }
      else if (t.k === 'ST') { kind.b = t.v.b; kind.m = t.v.m; kind.n = t.v.n; hasBase = hasMode = true; next(); }
      else if (t.k === 'SKIP') { kind.m = 'skip'; hasMode = true; next(); }
      else if (t.k === 'TCH') { kind.b = 'ch'; kind.m = 'tch'; hasMode = true; next(); }
      else if (t.k === 'PICOT') { kind.b = 'ch'; kind.m = 'picot'; kind.n = 3; hasMode = true; next(); }
      else if (t.k === 'RSC') { kind.m = 'rsc'; hasMode = true; next(); }

      for (;;) {
        t = peek();
        if (!t) break;
        if (!hasMode && modeAhead(0)) {                       // 짧은뜨기 2코 늘려뜨기
          kind.n = clamp(t.v, 2, 9); next(); next(); kind.m = MODES[next().k]; hasMode = true; continue;
        }
        if (!hasMode && t.k === 'NUM' && is(peek(1), 'TOG')) { // sc2tog
          kind.n = clamp(t.v, 2, 9); next(); next(); kind.m = 'dec'; hasMode = true; continue;
        }
        if (!hasMode && MODES[t.k]) {
          // "짧 늘", "sc inc"는 두 코로 본다
          if (hasBase && baseTok && ((baseTok.short && t.short) || (baseTok.en && kind.b === 'sc'))) break;
          kind.m = MODES[t.k]; next(); hasMode = true;
          if (lead != null && leadUnit && !hasBase) { kind.n = clamp(lead, 2, 9); lead = null; }   // 3코 늘려뜨기
          else kind.n = DEFN[kind.m];
          if (!hasBase && kind.m === 'puff') kind.b = 'hdc';
          if (!hasBase && (kind.m === 'cl' || kind.m === 'pc')) kind.b = 'dc';
          continue;
        }
        if (t.k === 'LOOP') { kind.loop = t.v; next(); continue; }
        if (t.k === 'POST') { kind.post = t.v; next(); continue; }
        break;
      }

      var count = null;
      if (is(peek(), 'IN')) {                                 // 영문: "2 sc in next st", "sc in next 3 sts"
        next();
        var each = false, nxt = false;
        while (is(peek(), 'EACH') || is(peek(), 'IGN')) { if (peek().k === 'EACH') each = true; next(); }
        if (is(peek(), 'MR')) { next(); meta.ring = true; }
        else {
          if (is(peek(), 'NEXT')) { next(); nxt = true; }
          if (is(peek(), 'NUM')) count = next().v;
          else if ((nxt || each) && lead != null && lead > 1 && kind.m === 'one') {   // 2 sc in next st / in each st
            kind.m = 'inc'; kind.n = clamp(lead, 2, 9); lead = null;
            if (each) count = Infinity;
          } else if (each) count = Infinity;
        }
        while (is(peek(), 'UNIT_ST') || is(peek(), 'IGN')) next();
        if (is(peek(), 'ALL')) { next(); count = Infinity; }
      }
      if (count == null) {
        if (lead != null) count = lead;
        else if (is(peek(), 'NUM') && !modeAhead(0) && !is(peek(1), 'TOG')) {
          count = next().v;
          if (is(peek(), 'UNIT_ST')) next();
          eatRepUnits();
        } else count = 1;
      }
      if (is(peek(), 'STAR') && is(peek(1), 'NUM')) { next(); count = count === Infinity ? Infinity : count * next().v; eatRepUnits(); }
      if (is(peek(), 'ALL')) { next(); count = Infinity; }
      if (kind.m === 'tch') { kind.n = clamp(count === Infinity ? 1 : count, 1, 8); count = 1; }
      if (count !== Infinity) count = clamp(count, 0, 2000);
      return { type: 'st', kind: kind, count: count };
    }

    function parseSeq(inGroup) {
      var items = [], numOnly = null, t, last, afterUnk = false;
      for (;;) {
        t = peek();
        if (!t) break;
        if (t.k === 'UNK') { next(); afterUnk = true; continue; }   // 모르는 말 뒤의 숫자는 버린다
        if (t.k === 'RP') { if (inGroup) break; next(); continue; }
        if (t.k === 'LP') {
          next();
          var inner = parseSeq(true);
          if (is(peek(), 'RP')) next();
          if (!inner.items.length) { if (inner.numOnly != null) meta.total = inner.numOnly; continue; }
          items.push({ type: 'grp', items: inner.items, rep: parseRep() });
          continue;
        }
        if (t.k === 'TOTAL') {
          next();
          if (is(peek(), 'NUM')) { meta.total = next().v; if (is(peek(), 'UNIT_ST')) next(); }
          continue;
        }
        if (t.k === 'MR') { next(); meta.ring = true; continue; }
        if (t.k === 'NUM' || starter(t)) {
          var it = parseStitch();
          if (!it) { next(); continue; }
          if (it.type === 'num') { if (!afterUnk) numOnly = it.v; afterUnk = false; continue; }
          afterUnk = false;
          items.push(it); continue;
        }
        last = items[items.length - 1];
        if (t.k === 'STAR') {
          next();
          if (is(peek(), 'NUM') && last) {
            var n2 = next().v;
            if (last.type === 'grp') last.rep = last.rep === Infinity ? Infinity : clamp(last.rep * n2, 0, 500);
            else last.count = last.count === Infinity ? Infinity : clamp(last.count * n2, 0, 2000);
            eatRepUnits();
          }
          continue;
        }
        if (t.k === 'ALL') { next(); if (last) { if (last.type === 'grp') last.rep = Infinity; else last.count = Infinity; } continue; }
        next();
      }
      return { items: items, numOnly: numOnly };
    }

    var top = parseSeq(false);
    if (top.numOnly != null && top.items.length && meta.total == null) meta.total = top.numOnly;
    return { items: top.items, meta: meta };
  }

  // ── 색 이름 ──
  var COLORS = {
    '빨강': '#d9483b', '빨간색': '#d9483b', '빨간': '#d9483b', '레드': '#d9483b', '진빨강': '#a82a22',
    '주황': '#ee8a2b', '주황색': '#ee8a2b', '오렌지': '#ee8a2b',
    '노랑': '#f0c233', '노란색': '#f0c233', '노란': '#f0c233', '옐로': '#f0c233', '연노랑': '#f6e089', '연노란색': '#f6e089', '겨자': '#c9a227', '겨자색': '#c9a227',
    '연두': '#a5cc55', '연두색': '#a5cc55', '초록': '#3f9a52', '초록색': '#3f9a52', '녹색': '#3f9a52', '진초록': '#22663a', '카키': '#7b7f45', '민트': '#8fd6c1',
    '청록': '#1f8f8a', '청록색': '#1f8f8a', '하늘': '#77bde8', '하늘색': '#77bde8', '파랑': '#2f6fd0', '파란색': '#2f6fd0', '파란': '#2f6fd0', '블루': '#2f6fd0',
    '남색': '#2b3f8c', '네이비': '#2b3f8c', '보라': '#7d55c7', '보라색': '#7d55c7', '연보라': '#c3aee8', '라벤더': '#c3aee8',
    '분홍': '#ee8eb0', '분홍색': '#ee8eb0', '핑크': '#ee8eb0', '연분홍': '#f8c6d6', '연핑크': '#f8c6d6', '자주': '#a8326e', '자주색': '#a8326e',
    '갈색': '#8a5a3c', '브라운': '#8a5a3c', '밤색': '#6b4226', '연갈색': '#b98d68', '베이지': '#dcc8a6', '아이보리': '#f0e6cf', '크림': '#f3e9c9', '살구': '#f5c3a0', '살구색': '#f5c3a0', '살색': '#f5c3a0',
    '흰색': '#ffffff', '하양': '#ffffff', '흰': '#ffffff', '화이트': '#ffffff', '회색': '#9aa1a6', '그레이': '#9aa1a6', '진회색': '#5b6166', '검정': '#262626', '검은색': '#262626', '블랙': '#262626',
    'red': '#d9483b', 'orange': '#ee8a2b', 'yellow': '#f0c233', 'green': '#3f9a52', 'mint': '#8fd6c1', 'teal': '#1f8f8a', 'blue': '#2f6fd0', 'navy': '#2b3f8c',
    'purple': '#7d55c7', 'pink': '#ee8eb0', 'brown': '#8a5a3c', 'beige': '#dcc8a6', 'ivory': '#f0e6cf', 'cream': '#f3e9c9', 'white': '#ffffff', 'gray': '#9aa1a6', 'grey': '#9aa1a6', 'black': '#262626'
  };
  function parseColor(txt) {
    var s = String(txt || '').trim().replace(/[,.;]+$/, '');
    if (!s) return null;
    var m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(s);
    if (m) {
      var h = m[1].toLowerCase();
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      return { hex: '#' + h, name: '#' + h };
    }
    var key = s.replace(/\s+/g, '').toLowerCase();
    if (COLORS[key]) return { hex: COLORS[key], name: s };
    var key2 = key.replace(/색$/, '');
    if (COLORS[key2]) return { hex: COLORS[key2], name: s };
    return { hex: null, name: s };
  }

  var RE_PREFIX = [
    /^\s*(?:r(?:nd|ound|ow)?\.?\s*)?(\d+)\s*(?:[-~–—]\s*(\d+))?\s*(?:단|줄|행)?\s*[:：.)]\s*/i,
    /^\s*(\d+)\s*(?:[-~–—]\s*(\d+))?\s*(?:단|줄|행)(?:\s+|$)/,
    /^\s*r(?:nd|ound|ow)?\.?\s*(\d+)\s*(?:[-~–—]\s*(\d+))?\s+/i
  ];

  /* 글 전체 → 줄 목록
     type: blank | note | color | round
     round: { items, meta, range:[a,b]|null, color: {hex,name}|null } */
  function parse(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n');
    return lines.map(function (raw, ln) {
      var s = raw.replace(/이랑(뜨기)?\s*\(\s*(뒤|뒷|뒷고리|뒤쪽)\s*\)/g, '뒤이랑뜨기')
        .replace(/이랑(뜨기)?\s*\(\s*(앞|앞고리|앞쪽)\s*\)/g, '앞이랑뜨기');
      if (!s.trim()) return { ln: ln, type: 'blank', raw: raw };
      var m = /^\s*(#|\/\/)\s?(.*)$/.exec(s);
      if (m) return { ln: ln, type: 'note', raw: raw, text: m[2].trim() };
      m = /^\s*(?:색상|색깔|색|실색|실|colou?r)\s*[:：=]\s*(.+)$/i.exec(s) || /^\s*@\s*(.+)$/.exec(s);
      if (m) return { ln: ln, type: 'color', raw: raw, color: parseColor(m[1]) };

      var out = { ln: ln, type: 'round', raw: raw, range: null, color: null };
      var cm = /\s@\s*([^\s@][^@]*)$/.exec(s);
      if (cm) { out.color = parseColor(cm[1]); s = s.slice(0, cm.index); }
      // "짧은뜨기 36, 5단 반복": 같은 단을 여러 번
      m = /[,，]?\s*[(（]?\s*(\d+)\s*단\s*(반복|동안)\s*[)）]?\s*$/.exec(s);
      if (m && parseInt(m[1], 10) > 0) { out.range = [1, Math.min(parseInt(m[1], 10), 200)]; s = s.slice(0, m.index); }
      for (var i = 0; !out.range && i < RE_PREFIX.length; i++) {
        m = RE_PREFIX[i].exec(s);
        if (m) {
          var a = parseInt(m[1], 10), b = m[2] ? parseInt(m[2], 10) : a;
          if (b < a) b = a;
          out.range = [a, Math.min(b, a + 199)];
          s = s.slice(m[0].length);
          break;
        }
      }
      var body = parseBody(s);
      out.items = body.items; out.meta = body.meta;
      return out;
    });
  }

  // 입력 중인 낱말이 아는 말의 앞부분인지 (입력 도중에는 오류로 보지 않으려고)
  function isPrefixOfKnown(word) {
    if (!word) return true;
    var w = word.replace(/\s+/g, '').toLowerCase(), i;
    for (i = 0; i < KO.length; i++) if (KO[i][0].length > w.length && KO[i][0].indexOf(w) === 0) return true;
    for (i = 0; i < EN_WORDS.length; i++) if (EN_WORDS[i].length > w.length && EN_WORDS[i].indexOf(w) === 0) return true;
    for (var c in COLORS) if (c.length > w.length && c.indexOf(w) === 0) return true;
    return false;
  }

  DM.Parser = { parse: parse, parseBody: parseBody, tokenize: tokenize, parseColor: parseColor, isPrefixOfKnown: isPrefixOfKnown, COLORS: COLORS };
})(typeof window !== 'undefined' ? window : globalThis);
