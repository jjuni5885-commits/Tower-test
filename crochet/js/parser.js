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
    ['단끝까지', 'ALL'], ['끝까지', 'ALL'], ['한바퀴', 'ALL'], ['전부', 'ALL'], ['모두', 'ALL'], ['전체', 'ALL'],
    // 뜨기 이름 앞에 붙는 말: 모든 코에(코마다 뜬다), 증감 없이(코수 그대로), 같은 코에, 한 코에
    ['모든코마다', 'ALLPRE'], ['모든코에', 'ALLPRE'], ['모든코', 'ALLPRE'], ['매코마다', 'ALLPRE'], ['코마다', 'ALLPRE'], ['매코', 'ALLPRE'], ['모든', 'ALLPRE'],
    ['증감없이', 'EVEN'], ['코늘림없이', 'EVEN'], ['늘림없이', 'EVEN'], ['변화없이', 'EVEN'],
    ['같은자리에', 'SAMEPRE'], ['같은곳에', 'SAMEPRE'], ['같은코에', 'SAMEPRE'], ['같은코', 'SAMEPRE'],
    ['한코안에', 'ONEST'], ['한코에', 'ONEST'],
    ['반복', 'REPWORD'], ['번', 'UNIT_REP'], ['회', 'UNIT_REP'], ['코', 'UNIT_ST'], ['개', 'UNIT_ST'],
    ['총', 'TOTAL'], ['합계', 'TOTAL']
  ];
  KO.sort(function (a, b) { return b[0].length - a[0].length; });

  // 뜻 없이 지나가는 말
  var KO_IGNORE = ['뜨세요', '뜨기', '뜬다', '뜹니다', '합니다', '하세요', '주세요', '한다', '해요', '하기',
    '마다', '만들기', '고리', '계속', '앞단', '전단', '아랫단', '떠줍니다', '떠주세요', '떠줘요', '떠서', '떠', '줍니다', '먼저', '이어서', '다시',
    '이것을', '이것', '이걸', '이를', '이과정을', '위과정을', '과정을', '이렇게', '같이', '만듭니다', '만든다', '만들어요', '됩니다', '된다', '돼요', '되도록',
    '시작', '단', '줄', '행', '후', '각', '첫', '안에', '안', '에', '를', '을', '로'];
  KO_IGNORE.sort(function (a, b) { return b.length - a.length; });
  // 앞뒤를 끊어 주는 말: 쉼표처럼 읽는다 ("짧은뜨기 2코 뜨고 늘려뜨기", "늘려뜨기를 해서 12코")
  var KO_SEP = ['그리고', '그런다음', '그다음', '다음에', '다음', '뜨고', '해서', '하고', '한후', '한뒤', '후에'];
  KO_SEP.sort(function (a, b) { return b.length - a.length; });

  var EN = [
    [/^half[\s-]*double(\s+crochet)?\b/i, 'BASE', 'hdc'],
    [/^double[\s-]*treble(\s+crochet)?\b/i, 'BASE', 'dtr'],
    [/^(treble|triple)(\s+crochet)?\b/i, 'BASE', 'tr'],
    [/^double(\s+crochet)?\b/i, 'BASE', 'dc'],
    [/^single(\s+crochet)?\b/i, 'BASE', 'sc'],
    [/^slip[\s-]*stitch(es)?\b/i, 'BASE', 'sl'], [/^sl[\s-]*st\b/i, 'BASE', 'sl'], [/^(slst|ss|sl)\b/i, 'BASE', 'sl'],
    [/^magic\s+(ring|circle|loop)\b/i, 'MR'], [/^(mr|mc)\b/i, 'MR'],
    [/^fp(?=sc|hdc|dc|tr)/i, 'POST', 'f'], [/^bp(?=sc|hdc|dc|tr)/i, 'POST', 'b'],
    [/^(chains?|ch)\s?-\s?\d+(\s*-?\s*(spaces?|sps?|loops?|lps?))?(?![a-z])/i, 'UNIT_ST'],      // "ch-3", "ch-2 sp": 앞 단의 사슬 자리를 가리키는 말
    [/^hdcs?(?![a-z])/i, 'BASE', 'hdc'], [/^dtrs?(?![a-z])/i, 'BASE', 'dtr'], [/^(trtr|ttr)s?(?![a-z])/i, 'BASE', 'ttr'],
    [/^scs?(?![a-z])/i, 'BASE', 'sc'], [/^dcs?(?![a-z])/i, 'BASE', 'dc'], [/^(tr|tc)s?(?![a-z])/i, 'BASE', 'tr'],
    [/^(turning[\s-]*ch(ains?)?|t-?ch)(?![a-z])/i, 'TCH'],
    [/^(chains?|chs?)(?![a-z])/i, 'BASE', 'ch'],
    [/^(inv\s*dec|decrease|dec)(?![a-z])/i, 'DEC'], [/^(increase|inc)(?![a-z])/i, 'INC'],
    [/^tog(ether)?\b/i, 'TOG'],
    [/^(skip|sk)(?![a-z])/i, 'SKIP'],
    [/^(blo|back\s+loops?(\s+only)?)\b/i, 'LOOP', 'b'], [/^(flo|front\s+loops?(\s+only)?)\b/i, 'LOOP', 'f'],
    [/^(popcorn|pc)\b/i, 'PC'], [/^(bobble|bo|cluster|cl)\b/i, 'CL'], [/^(puff|ps)\b/i, 'PUFF'],
    [/^picot\b/i, 'PICOT'], [/^(rsc|crab(\s+stitch)?)\b/i, 'RSC'],
    [/^(around|across|to\s+(the\s+)?end)\b/i, 'ALL'], [/^times?\b/i, 'UNIT_REP'], [/^(sts?|stitch(es)?|sps?|spaces?)\b/i, 'UNIT_ST'],
    [/^(in|into|over|to)\b/i, 'IN'], [/^same\b/i, 'SAME'], [/^(next|first|last|beg(inning)?|prev(ious)?)\b/i, 'NEXT'],
    [/^(each|every|all)\b/i, 'EACH'], [/^(rep|repeat)\b/i, 'REPWORD'], [/^more\b/i, 'MORE'], [/^as\b/i, 'AS'], [/^total\b/i, 'TOTAL'],
    [/^(of|the|and|then|a|an|from|turn|join|joining|with|work|make|form|ring|fo|fasten\s+off|evenly|even|top|rnds?|rounds?|rows?|r)\b/i, 'IGN']
  ];
  var EN_WORDS = ['sc', 'hdc', 'dc', 'tr', 'dtr', 'ch', 'sl st', 'inc', 'dec', 'skip', 'blo', 'flo', 'around', 'across', 'popcorn', 'bobble', 'puff', 'picot', 'magic ring',
    'repeat', 'same', 'next', 'each', 'turning ch', 'times'];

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
  /* 한 글자 줄임말(짧, 긴, 빼, 늘, 줄)은 낱말 속에서 잘못 잡히기 쉽다 ("돗바늘", "긴 꼬리", "한 줄에").
     앞이 한글이 아니고(줄임말끼리 붙은 "짧늘"은 예외), 뒤에 숫자나 구분 기호, 다른 뜨기 이름이 올 때만 뜨기 이름으로 본다 */
  var SHORT1 = '짧긴빼늘줄';
  function shortOk(s, i, e, glued) {      // glued: 바로 앞까지가 아는 말이었다 ("3코늘", "뒤이랑짧")
    var b = i > 0 ? s[i - 1] : '';
    if (b && /[가-힣]/.test(b) && SHORT1.indexOf(b) < 0 && !glued) return false;
    var rest = s.slice(e);
    if (/^\s*(?:$|[\d,，、()（）\[\]{}*×xX+;:=→.@#]|[짧긴빼늘줄])/.test(rest)) return true;
    var j = e;
    while (s[j] === ' ') j++;
    for (var k = 0; k < KO.length; k++) if (KO[k][0].length > 1 && matchKo(s, j, KO[k][0]) > 0) return true;
    return false;
  }
  function findKo(s, i, glued) {
    for (var k = 0; k < KO.length; k++) {
      var e = matchKo(s, i, KO[k][0]);
      if (e > 0) {
        if (KO[k][3] && KO[k][0].length === 1 && !shortOk(s, i, e, glued)) continue;
        return { e: e, ent: KO[k] };
      }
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
    var s = src, i = 0, n = s.length, out = [], unknown = [], ch, m, rest, k, lastEnd = -1, lastStart = -1;   // 아는 말이 끝난 자리, 시작한 자리
    function prev() { return out[out.length - 1]; }
    function unk(txt, at) {
      var p0 = out[out.length - 1], glued = at > 0 && lastEnd === at && !!p0 && !!NAME_TOK[p0.k];
      if (glued && lastStart >= 0) txt = s.slice(lastStart, at + txt.length).replace(/\s+/g, '');   // "늘려뜩기": 붙어 있던 앞말까지 보여 준다
      if (txt && unknown.indexOf(txt) < 0) unknown.push(txt);
      out.push(glued ? { k: 'UNK', v: txt, glued: true } : { k: 'UNK', v: txt });
    }
    while (i < n) {
      ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      rest = s.slice(i);
      m = /^\d+/.exec(rest);
      if (m) { out.push({ k: 'NUM', v: Math.min(parseInt(m[0], 10), 9999) }); i += m[0].length; lastEnd = i; continue; }
      if ('([{（［'.indexOf(ch) >= 0) { out.push({ k: 'LP' }); i++; continue; }
      if (')]}）］'.indexOf(ch) >= 0) { out.push({ k: 'RP' }); i++; continue; }
      if (',，、+;·/&'.indexOf(ch) >= 0) { out.push({ k: 'COMMA' }); i++; continue; }
      if (ch === '*') { out.push({ k: 'STAR', ast: true }); i++; continue; }   // 별표는 곱하기이기도 하고 "*…; rep from *"의 표시이기도 하다
      if ('×✕⨯'.indexOf(ch) >= 0) { out.push({ k: 'STAR' }); i++; continue; }
      if (ch === '=' || ch === '→' || ch === '⇒') { i++; if (s[i] === '>') i++; out.push({ k: 'TOTAL' }); continue; }
      if (ch === '-' && s[i + 1] === '>') { out.push({ k: 'TOTAL' }); i += 2; continue; }
      if (':：.-~–—_|!?\'"`<>'.indexOf(ch) >= 0) { i++; continue; }

      if (isHangul(ch)) {
        var hit = findKo(s, i, lastEnd === i);
        if (hit) {
          var e = hit.ent, tok = { k: e[1] };
          if (e[2] != null) tok.v = e[2];
          if (e[3]) tok.short = true;
          if (e[0] === '코마다' && prev() && prev().k === 'NUM') tok = { k: 'UNIT_ST' };          // "2코마다"는 코수다
          if (tok.k === 'ALL' && (e[0] === '모두' || e[0] === '전부' || e[0] === '전체') && /^\s*\d/.test(s.slice(hit.e))) tok = { k: 'TOTAL' };   // "모두 24코": 코수
          if (tok.k === 'SAMEPRE' && prev() && prev().k === 'TCH') out.pop();                     // "기둥코와 같은 코에": 기둥코는 자리를 가리키는 말
          out.push(tok); lastStart = i; i = hit.e;
          m = /^(에서|에다가|에다|에|으로|로|을|를|씩|와|과|은|는|만|도)(?![가-힣])/.exec(s.slice(i));
          if (m) i += m[0].length;
          else lastEnd = i;
          continue;
        }
        var nm = koNumber(s, i);
        if (nm) { out.push({ k: 'NUM', v: nm.v }); i = nm.e; continue; }
        var ig = null;
        for (k = 0; k < KO_SEP.length; k++) if (rest.indexOf(KO_SEP[k]) === 0) { ig = KO_SEP[k]; break; }
        if (ig) { out.push({ k: 'COMMA' }); i += ig.length; continue; }
        for (k = 0; k < KO_IGNORE.length; k++) if (rest.indexOf(KO_IGNORE[k]) === 0) { ig = KO_IGNORE[k]; break; }
        if (ig) { i += ig.length; continue; }
        // 모르는 말: 아는 말이 다시 시작될 때까지 모아 둔다
        var j = i + 1;
        while (j < n && isHangul(s[j]) && !findKo(s, j)) j++;
        unk(s.slice(i, j), i); i = j; continue;
      }

      if (/[a-z]/i.test(ch)) {
        m = /^([TF])([VAWM])(?![a-zA-Z])/.exec(rest);      // TV, FV, TA, FA: 긴뜨기, 한길긴뜨기의 늘림과 줄임
        if (m) {
          out.push({ k: 'ST', v: { b: m[1] === 'T' ? 'hdc' : 'dc', m: (m[2] === 'V' || m[2] === 'W') ? 'inc' : 'dec', n: (m[2] === 'V' || m[2] === 'A') ? 2 : 3 } });
          i += 2; continue;
        }
        m = /^([XxVvAWMTF])(?![a-zA-Z])/.exec(rest);
        if (m) {
          var c1 = m[1], p = prev(), pp = out[out.length - 2];
          if (c1 === 'x' || c1 === 'X') {
            var xm = /^[xX]\s*\d+\s*([a-zA-Z]?)/.exec(rest);
            if (xm && p && (p.k === 'RP' || NAME_TOK[p.k])) out.push({ k: 'STAR' });
            // "늘1 x6": 숫자 뒤의 x 숫자도 곱하기 (뒤에 다른 기호가 바로 붙는 "2x 3v"는 짧은뜨기)
            else if (xm && !xm[1] && p && (p.k === 'NUM' || p.k === 'UNIT_ST' || p.k === 'UNIT_REP')) out.push({ k: 'STAR' });
            // "(sc, inc) 6x", "repeat 6x": 묶음 뒤 숫자에 붙은 x는 "번"
            else if (!xm && p && p.k === 'NUM' && pp && (pp.k === 'RP' || pp.k === 'REPWORD' || pp.k === 'STAR')) out.push({ k: 'UNIT_REP' });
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
        if (COLORS[m[0].toLowerCase()]) { i += m[0].length; continue; }      // "with pink": 색 이름은 지나간다
        unk(m[0], i); i += m[0].length; continue;
      }
      unk(ch, i); i++;
    }
    return { toks: out, unknown: unknown };
  }

  var MODES = { INC: 'inc', DEC: 'dec', CL: 'cl', PC: 'pc', PUFF: 'puff' };
  var DEFN = { inc: 2, dec: 2, cl: 3, pc: 5, puff: 3 };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // 아는 영문 약어와 한 글자 차이(빠짐, 더함, 바뀜, 자리 바꿈)인가: "scc", "icn", "hcd"
  var ABBR = ['sc', 'hdc', 'dc', 'tr', 'dtr', 'ch', 'inc', 'dec', 'sk', 'blo', 'flo', 'tog', 'rsc'];
  function nearAbbr(w) {
    w = w.toLowerCase();
    if (w.length < 3) return false;
    return ABBR.some(function (a) {
      var la = a.length, lw = w.length, i = 0, j, k;
      if (Math.abs(la - lw) > 1) return false;
      while (i < la && i < lw && a[i] === w[i]) i++;
      if (la === lw) {
        if (a.slice(i + 1) === w.slice(i + 1)) return true;                                   // 한 글자 바뀜
        return i + 1 < la && a[i] === w[i + 1] && a[i + 1] === w[i] && a.slice(i + 2) === w.slice(i + 2);   // 이웃 글자 자리 바꿈
      }
      j = la > lw ? i + 1 : i; k = la > lw ? i : i + 1;
      return a.slice(j) === w.slice(k);                                                       // 한 글자 빠짐, 더함
    });
  }
  function takes(kind) {            // 앞 단 코에 뜨는 코인가 (사슬, 기둥코, 피코는 아니다)
    if (kind.m === 'one') return kind.b !== 'ch';
    return kind.m !== 'tch' && kind.m !== 'picot';
  }
  function cloneItem(it) {
    var o = {}, k;
    for (k in it) o[k] = it[k];
    if (it.kind) { o.kind = {}; for (k in it.kind) o.kind[k] = it.kind[k]; }
    if (it.items) o.items = it.items.map(cloneItem);
    return o;
  }
  function stripMarks(items) {
    items.forEach(function (it) {
      delete it.repN; delete it.c0; delete it.repWord; delete it.led;
      if (it.items) stripMarks(it.items);
    });
  }
  function hasInf(items) {
    return items.some(function (it) { return it.type === 'grp' ? (it.rep === Infinity || hasInf(it.items)) : it.count === Infinity; });
  }
  function makesStitches(items) {
    return items.some(function (it) { return it.type === 'grp' || takes(it.kind); });
  }
  // 줄 첫머리의 기둥코(사슬 1~4) 다음부터가 되풀이되는 부분
  function seqStart(items) {
    var a = items[0];
    if (items.length > 1 && a && a.type === 'st' && (a.kind.m === 'tch' ||
        (a.kind.m === 'one' && a.kind.b === 'ch' && !a.kind.loop && a.count >= 1 && a.count <= 4))) return 1;
    return 0;
  }
  // items[from..]을 rep번 되풀이하는 한 묶음으로 바꾼다
  function wrapFrom(items, from, rep) {
    var part = items.splice(from, items.length - from), o;
    if (!part.length) return;
    if (part.length === 1) {
      o = part[0];
      if (o.type === 'grp') o.rep = (o.rep === Infinity || rep === Infinity) ? Infinity : clamp(o.rep * rep, 0, 500);
      else if (o.kind.m !== 'tch') o.count = (o.count === Infinity || rep === Infinity) ? Infinity : clamp(o.count * rep, 0, 2000);
      items.push(o);
      return;
    }
    items.push({ type: 'grp', items: part, rep: rep });
  }
  function toInc(it) {
    var k = { b: it.kind.b, m: 'inc', n: clamp(it.count, 2, 9) };
    if (it.kind.loop) k.loop = it.kind.loop;
    if (it.kind.post) k.post = it.kind.post;
    it.kind = k; it.count = 1;
  }
  function canShare(kind) { return takes(kind) && kind.m !== 'dec' && kind.m !== 'skip'; }
  /* 한 코에 모아 뜨기 ("(dc 2, ch 2, dc 2) in next st", "한 코에 짧은뜨기 3", "같은 코에 한길긴뜨기")
     same이 아니면 첫 코만 앞 단 코를 쓰고, 나머지는 그 코에 함께 뜬다. same이면 모두 바로 앞 코와 같은 코에 뜬다. */
  function intoOne(it, same) {
    if (it.type === 'st') {
      if (same) { if (canShare(it.kind)) it.same = true; }
      else if (it.kind.m === 'one' && takes(it.kind) && it.count > 1 && it.count <= 9) toInc(it);
      return it;
    }
    var first = !same;
    it.items.forEach(function (x) {
      if (x.type !== 'st' || !canShare(x.kind)) return;
      if (first) {
        first = false;
        if (x.kind.m === 'one' && x.count > 1 && x.count <= 9) toInc(x);
      } else x.same = true;
    });
    return it;
  }
  // 끝까지 뜨기. perStitch: "모든 코에 짧은뜨기 2"처럼 코마다 여러 코를 뜬다는 뜻일 수 있다
  function spreadAll(it, perStitch) {
    if (it.type === 'grp') { it.rep = Infinity; return; }
    if (it.kind.m === 'tch') return;
    if (it.count > 1 && it.count !== Infinity) {
      if (perStitch && it.kind.m === 'one' && takes(it.kind) && it.count <= 5) { toInc(it); it.count = Infinity; }
      return;                                    // "증감 없이 짧은뜨기 36": 적어 둔 코수를 따른다
    }
    it.count = Infinity;
  }

  // 한 줄(단 내용)을 묶음 구조로
  function parseBody(src) {
    var tk = tokenize(src), toks = tk.toks, pos = 0;
    var meta = { total: null, ring: false, unknown: tk.unknown, typos: [] };   // typos: 모르는 말 가운데 뜨기 이름을 잘못 적은 것으로 보이는 것
    var starAt = -1, seqDone = false;   // "*…; rep from *" 묶음이 시작된 자리, 줄 전체 반복을 이미 정했는지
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
    function eatRepUnits() {  // "번", "회", "반복"을 넘긴다. "반복"이 있었으면 true
      var w = false;
      while (is(peek(), 'UNIT_REP') || is(peek(), 'REPWORD')) { if (next().k === 'REPWORD') w = true; }
      return w;
    }
    function opensAt(o) {     // o 자리에서 뜨기나 묶음이 시작되는가
      var a = peek(o);
      if (!a) return false;
      if (starter(a) || a.k === 'LP' || a.k === 'ALLPRE' || a.k === 'EVEN' || a.k === 'SAMEPRE' || a.k === 'ONEST') return true;
      if (a.k === 'NUM') return starter(peek(o + 1)) || ((is(peek(o + 1), 'UNIT_ST') || is(peek(o + 1), 'UNIT_REP')) && starter(peek(o + 2)));
      return false;
    }
    function leadNumBefore() { // 바로 앞이 뜨기 앞에 붙는 숫자인가 ("6 scc"). "inc x6 loosely"의 6은 아니다
      var a = toks[pos - 1], b = toks[pos - 2];
      return is(a, 'NUM') && (!b || b.k === 'COMMA' || b.k === 'LP' || b.k === 'RP');
    }
    function repStartAt(i) {  // 토큰 i에서 반복 횟수가 시작되는가
      var a = toks[i], b = toks[i + 1];
      if (!a) return false;
      if (a.k === 'STAR') return !!b && (b.k === 'NUM' || b.k === 'ALL');
      if (a.k === 'NUM') return !!b && b.k === 'UNIT_REP';
      return a.k === 'REPWORD' || a.k === 'ALL';
    }

    // 묶음 뒤의 반복 횟수
    function parseRep() {
      var t = peek(), rep = 1, got = false;
      if (is(t, 'STAR') && !(t.ast && starAt >= 0)) {
        next();
        if (is(peek(), 'NUM')) { rep = next().v; got = true; }
        else if (is(peek(), 'ALL')) { next(); return Infinity; }
      } else if (is(t, 'NUM') && !starter(peek(1)) && !modeAhead(0) && !is(peek(1), 'UNIT_ST')) { rep = next().v; got = true; }
      else if (is(t, 'ALL')) { next(); return Infinity; }
      else if (is(t, 'REPWORD') && starAt < 0) {
        next();
        if (is(peek(), 'NUM') && !starter(peek(1))) { rep = next().v; got = true; }
        else { if (is(peek(), 'ALL')) next(); return Infinity; }          // "(…) 반복": 끝까지
      }
      if (got) {
        if (is(peek(), 'UNIT_ST')) next();
        if (is(peek(), 'MORE')) { next(); rep += 1; }
        eatRepUnits();
      }
      return rep === Infinity ? rep : clamp(rep, 0, 500);
    }
    // 묶음 뒤의 "in next st", "in same st", "in each st around"
    function groupIn() {
      if (!is(peek(), 'IN')) return null;
      next();
      var q = { each: false, same: false }, t;
      for (;;) {
        t = peek();
        if (is(t, 'EACH')) q.each = true;
        else if (is(t, 'SAME')) q.same = true;
        else if (!(is(t, 'IGN') || is(t, 'NEXT') || is(t, 'UNIT_ST'))) break;
        next();
      }
      if (is(peek(), 'BASE')) { next(); if (is(peek(), 'NUM') && is(peek(1), 'UNIT_ST')) next(); }
      while (is(peek(), 'UNIT_ST') || is(peek(), 'IGN')) next();
      if (is(peek(), 'AS')) { next(); while (peek() && !is(peek(), 'COMMA') && !is(peek(), 'RP')) next(); }
      if (is(peek(), 'ALL')) { next(); q.each = true; }
      return q;
    }

    function parseStitch() {
      var lead = null, leadUnit = false, t;
      if (is(peek(), 'NUM')) {
        lead = next().v;
        if (is(peek(), 'UNIT_ST')) { next(); leadUnit = true; }
        else if (is(peek(), 'UNIT_REP') && starter(peek(1))) next();      // "6번 늘려뜨기"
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
      if (kind.m === 'skip') while (is(peek(), 'NEXT') || is(peek(), 'IGN')) next();      // skip next 2 sts

      var count = null, same = false, repN = null, c0 = null, repWord = false, led = false;
      if (is(peek(), 'IN')) {                                 // 영문: "2 sc in next st", "sc in next 3 sts", "dc in same st"
        next();
        var each = false, nxt = false;
        while (is(peek(), 'EACH') || is(peek(), 'IGN')) { if (peek().k === 'EACH') each = true; next(); }
        if (is(peek(), 'MR')) { next(); meta.ring = true; }
        else {
          while (is(peek(), 'NEXT') || is(peek(), 'SAME') || is(peek(), 'EACH')) {
            t = next();
            if (t.k === 'SAME') same = true; else if (t.k === 'EACH') each = true; else nxt = true;
          }
          if (is(peek(), 'NUM') && !is(peek(1), 'TOG')) {
            var inN = next().v;
            if (!(kind.m === 'dec' && inN === kind.n)) count = inN;          // "dec over next 2 sts"는 한 번
          } else if (!same && (nxt || each) && lead != null && lead > 1 && kind.m === 'one') {   // 2 sc in next st / in each st
            kind.m = 'inc'; kind.n = clamp(lead, 2, 9); lead = null;
            if (each) count = Infinity;
          } else if (each) count = Infinity;
          // 단위로 쓰인 코 이름: "in next sc", "in each dc", "in ch-2 sp"
          if (is(peek(), 'BASE') && (nxt || each || same || is(peek(1), 'UNIT_ST') || (is(peek(1), 'NUM') && is(peek(2), 'UNIT_ST')))) {
            next();
            if (is(peek(), 'NUM') && is(peek(1), 'UNIT_ST')) next();
          }
        }
        while (is(peek(), 'UNIT_ST') || is(peek(), 'IGN')) next();
        if (is(peek(), 'AS')) { next(); while (peek() && !is(peek(), 'COMMA') && !is(peek(), 'RP')) next(); }   // "in same st as ch 3"
        if (is(peek(), 'ALL')) { next(); count = Infinity; }
      }
      if (count == null) {
        if (lead != null) { count = lead; led = true; }
        else if (is(peek(), 'NUM') && !modeAhead(0) && !is(peek(1), 'TOG')) {
          count = next().v;
          if (is(peek(), 'UNIT_ST')) next();
          // "늘려뜨기 6번": 줄 전체를 6번일 수도 있다. 숫자 뒤에 바로 오는 "반복"은 줄 전체에 걸리는 말이라 남겨 둔다
          if (is(peek(), 'UNIT_REP')) { repN = count; c0 = 1; if (eatRepUnits()) repWord = true; }
        } else count = 1;
      }
      if (is(peek(), 'STAR') && is(peek(1), 'NUM') && !(peek().ast && starAt >= 0)) {
        next();
        var mulN = next().v;
        c0 = count; repN = mulN;
        count = count === Infinity ? Infinity : count * mulN;
        if (eatRepUnits()) repWord = true;
      }
      if (is(peek(), 'ALL')) { next(); count = Infinity; }
      if (kind.m === 'tch') { kind.n = clamp(count === Infinity ? 1 : count, 1, 8); count = 1; repN = null; }
      if (count !== Infinity) count = clamp(count, 0, 2000);
      var it = { type: 'st', kind: kind, count: count };
      if (led) it.led = true;
      if (same && canShare(kind)) it.same = true;
      if (repN != null && count !== Infinity && c0 !== Infinity) { it.repN = repN; it.c0 = c0; if (repWord) it.repWord = true; }
      return it;
    }

    function parseSeq(inGroup) {
      var items = [], numOnly = null, t, last, afterUnk = false, pend = null;   // pend: 다음 뜨기에 붙을 앞말
      function setPend(k) { pend = pend || {}; pend[k] = true; }
      function toEnd(it) { if (it.type === 'grp') it.rep = Infinity; else if (it.kind.m !== 'tch') it.count = Infinity; }
      function addItem(it) {
        if (pend) {
          if (pend.one) intoOne(it, false);
          if (pend.same) intoOne(it, true);
          if (pend.all) spreadAll(it, true);
          if (pend.even) spreadAll(it, false);
          pend = null;
        }
        items.push(it);
      }
      // 줄 전체(또는 별표부터)를 rep번 되풀이
      function closeSeq(rep) {
        var from = (starAt >= 0 && starAt < items.length) ? starAt : seqStart(items);
        starAt = -1;
        if (!items.length) return;
        var only = items.length - from === 1 ? items[from] : null;
        if (rep === Infinity && only && only.type === 'st' && only.count > 1) return;      // "늘려뜨기 6 반복": 6번으로 끝
        wrapFrom(items, from, rep);
        seqDone = true;
      }
      // 되풀이 횟수: "6번", "6 times", "5 more times", "x6", "around". 없으면 끝까지
      function seqRep() {
        var rep = Infinity, more = false;
        if (is(peek(), 'STAR') && is(peek(1), 'NUM')) next();
        if (is(peek(), 'NUM') && !starter(peek(1)) && !modeAhead(0) && !is(peek(1), 'UNIT_ST')) {
          rep = next().v;
          if (is(peek(), 'MORE')) { next(); more = true; }
          eatRepUnits();
          if (is(peek(), 'MORE')) { next(); more = true; }
          rep = clamp(rep + (more ? 1 : 0), 0, 500);
        } else if (is(peek(), 'ALL')) next();
        return rep;
      }
      for (;;) {
        t = peek();
        if (!t) break;
        if (t.k === 'UNK') {                                        // 모르는 말 뒤의 숫자는 버린다
          // 뜨기 이름에 붙어 있거나, 뒤에 숫자가 오거나, 묶음 안에 있거나, 짧은 영문 약어면 잘못 적은 뜨기 이름으로 본다
          if ((t.glued || inGroup || is(peek(1), 'NUM') || (/^[a-z]+$/i.test(t.v) && (leadNumBefore() || nearAbbr(t.v)))) &&
              meta.typos.indexOf(t.v) < 0) meta.typos.push(t.v);
          next(); afterUnk = true; continue;
        }
        if (t.k === 'RP') { if (inGroup) break; next(); continue; }
        if (t.k === 'LP') {
          // 닫힌 괄호 안에 모르는 말이 있고 뒤에 반복 횟수가 없으면 설명으로 보고 통째로 건너뛴다
          var close = pos + 1, depth = 1, hasUnk = false;
          for (; close < toks.length; close++) {
            if (toks[close].k === 'LP') depth++;
            else if (toks[close].k === 'RP') { if (--depth === 0) break; }
            else if (toks[close].k === 'UNK') hasUnk = true;
          }
          if (hasUnk && close < toks.length && !repStartAt(close + 1)) {
            var prose = true, q;
            for (q = pos + 1; q < close; q++) if (starter(toks[q])) prose = false;
            for (q = pos + 1; q < close; q++) {
              if (toks[q].k !== 'UNK') continue;
              var ui = meta.unknown.indexOf(toks[q].v);
              if (prose) { if (ui >= 0) meta.unknown.splice(ui, 1); }                   // "(여기서 솜 넣기)": 그냥 메모
              else if (meta.typos.indexOf(toks[q].v) < 0) meta.typos.push(toks[q].v);   // 뜨기 이름이 섞인 괄호: 잘못 적은 묶음일 수 있다
            }
            pos = close + 1; continue;
          }
          next();
          var inner = parseSeq(true);
          if (is(peek(), 'RP')) next();
          if (!inner.items.length) { if (inner.numOnly != null) meta.total = inner.numOnly; continue; }
          var one0 = inner.items.length === 1 && inner.items[0].type === 'st' ? inner.items[0] : null;
          last = items[items.length - 1];
          if (one0 && one0.kind.m === 'tch' && one0.kind.n === 1) {                   // "사슬 3 (기둥코)": 앞의 사슬이 기둥코라는 설명
            if (last && last.type === 'st' && last.kind.m === 'one' && last.kind.b === 'ch' && last.count >= 1 && last.count <= 8) {
              last.kind = { b: 'ch', m: 'tch', n: last.count }; last.count = 1;
            }
            continue;
          }
          if (!inGroup && one0 && one0.led && one0.kind.m === 'one' && one0.kind.b !== 'ch' && !one0.same && one0.count !== Infinity && one0.count >= 2 &&
              pos >= toks.length && makesStitches(items)) {
            meta.total = one0.count; continue;                                          // "(12 sc)": 줄 끝에 코 이름과 함께 적은 코수 (숫자가 앞에 온 꼴만)
          }
          var g = { type: 'grp', items: inner.items, rep: 1 }, gi = groupIn();
          if (gi) intoOne(g, gi.same);
          var r = parseRep();
          g.rep = (gi && gi.each && r === 1) ? Infinity : r;
          addItem(g);
          continue;
        }
        if (t.k === 'TOTAL') {
          next();
          if (is(peek(), 'NUM')) {
            meta.total = next().v;
            if (is(peek(), 'UNIT_ST')) next();
            else if (is(peek(), 'BASE') && !is(peek(1), 'NUM')) next();        // "= 12 sc"
          }
          continue;
        }
        if (t.k === 'MR') { next(); meta.ring = true; continue; }
        if (t.k === 'ALLPRE') { next(); setPend('all'); continue; }
        if (t.k === 'EVEN') { next(); setPend('even'); continue; }
        if (t.k === 'SAMEPRE') { next(); setPend('same'); continue; }
        if (t.k === 'ONEST') { next(); setPend('one'); continue; }
        if (!inGroup) {
          if (t.k === 'STAR' && t.ast) {
            if (starAt >= 0 && starAt < items.length && !opensAt(1)) { next(); closeSeq(seqRep()); continue; }   // "*…* 6 times"
            if (opensAt(1)) { next(); starAt = items.length; continue; }                                         // "*sc 2, inc; rep from *"
          }
          if (t.k === 'REPWORD') {                                            // "…반복", "repeat from * around", "repeat 6 times"
            next();
            while (is(peek(), 'IGN')) next();
            if (is(peek(), 'STAR') && peek().ast && !is(peek(1), 'NUM')) next();
            closeSeq(seqRep());
            continue;
          }
          if (t.k === 'NUM' && is(peek(1), 'UNIT_REP') && items.length && !starter(peek(2))) {   // "…을 6번 반복"
            closeSeq(seqRep());
            continue;
          }
        }
        if (t.k === 'NUM' || starter(t)) {
          var it = parseStitch();
          if (!it) { next(); continue; }
          if (it.type === 'num') { if (!afterUnk) numOnly = it.v; afterUnk = false; continue; }
          afterUnk = false;
          addItem(it); continue;
        }
        last = items[items.length - 1];
        if (t.k === 'STAR') {
          next();
          if (is(peek(), 'NUM') && last) {
            var n2 = next().v;
            if (last.type === 'grp') last.rep = last.rep === Infinity ? Infinity : clamp(last.rep * n2, 0, 500);
            else if (last.kind.m !== 'tch') {
              if (last.count !== Infinity) { last.c0 = last.count; last.repN = n2; }
              last.count = last.count === Infinity ? Infinity : clamp(last.count * n2, 0, 2000);
            }
            if (eatRepUnits() && last.type === 'st' && last.repN != null) last.repWord = true;
          }
          continue;
        }
        if (t.k === 'ALL') {
          var before = toks[pos - 1];
          next();
          if (last && !(before && before.k === 'COMMA')) toEnd(last);
          else setPend('even');                                               // "끝까지 짧은뜨기"
          continue;
        }
        next();
      }
      if (pend && (pend.all || pend.even)) {
        last = items[items.length - 1];
        if (last) toEnd(last);
        else if (!inGroup) { items.push({ type: 'st', kind: { b: 'sc', m: 'one', n: 1 }, count: Infinity }); meta.even = true; }   // "증감 없이"만 적은 줄
      }
      return { items: items, numOnly: numOnly };
    }

    var top = parseSeq(false), items = top.items, alt = null;
    if (top.numOnly != null && items.length && meta.total == null) meta.total = top.numOnly;
    /* 마지막 뜨기에 붙은 "6번", "x6"은 그 뜨기만 6번일 수도, 줄 전체를 6번일 수도 있다 ("짧2, 늘1 x6").
       둘 다 돌려주고, 코 구조를 만들 때 앞 단 코수와 맞는 쪽을 쓴다. "반복"이 붙었으면 줄 전체 쪽을 먼저 본다. */
    var s0 = seqStart(items), lastIt = items[items.length - 1];
    if (!seqDone && lastIt && lastIt.type === 'st' && lastIt.repN != null && items.length - s0 >= 2 && !hasInf(items)) {
      var l2 = cloneItem(lastIt);
      l2.count = lastIt.c0;
      var seq = items.slice(0, s0).map(cloneItem).concat([{ type: 'grp', items: items.slice(s0, -1).map(cloneItem).concat([l2]), rep: clamp(lastIt.repN, 0, 500) }]);
      if (lastIt.repWord) { alt = items; items = seq; } else alt = seq;
    }
    stripMarks(items);
    if (alt) stripMarks(alt);
    return { items: items, alt: alt, meta: meta };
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

  // 단 번호: "3단:", "3~5단", "R3:", "Rnd 3-5:", "Rnds 5 to 8:", "1R:", "3."
  var RW = '(?:r(?:nds?|ounds?|ows?)?\\.?)', RU = '(?:' + RW + '(?![a-z])|단|줄|행|라운드)', SEP = '(?:[-~–—]|to\\b|and\\b|&)';
  var RE_PREFIX = [
    new RegExp('^\\s*(?:' + RW + '\\s*)?(\\d+)\\s*' + RU + '?\\s*(?:' + SEP + '\\s*(?:' + RW + '\\s*)?(\\d+)\\s*' + RU + '?)?\\s*[:：.)]\\s*', 'i'),
    new RegExp('^\\s*(\\d+)\\s*(?:' + RU + '?\\s*' + SEP + '\\s*(\\d+)\\s*)?' + RU + '(?:\\s+|$)', 'i'),
    new RegExp('^\\s*' + RW + '\\s*(\\d+)\\s*(?:' + SEP + '\\s*(?:' + RW + '\\s*)?(\\d+))?\\s+', 'i')
  ];

  /* 글 전체 → 줄 목록
     type: blank | note | color | round
     round: { items, meta, range:[a,b]|null, color: {hex,name}|null } */
  function parse(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n');
    return lines.map(function (raw, ln) {
      var s = raw.replace(/이랑(뜨기)?\s*\(\s*(뒤|뒷|뒷고리|뒤쪽)\s*\)/g, '뒤이랑뜨기')
        .replace(/이랑(뜨기)?\s*\(\s*(앞|앞고리|앞쪽)\s*\)/g, '앞이랑뜨기')
        // 기둥코를 코로 세는지 적어 둔 설명 괄호는 지운다: "(counts as dc)", "(does not count as a st)", "(첫 코로 센다)"
        .replace(/[(（\[][^()（）\[\]]*(?:counts?\s+as|not\s+count|doesn'?t\s+count|코로\s*(?:센다|셉니다|세요|셈|치지|세지))[^()（）\[\]]*[)）\]]/gi, ' ');
      if (!s.trim()) return { ln: ln, type: 'blank', raw: raw };
      var m = /^\s*(#|\/\/|※|▶|▷|■|□|●|○|◆|◇|★|☆|✔|✓|→|<[^>]*>\s*$)\s?(.*)$/.exec(s);
      if (m) return { ln: ln, type: 'note', raw: raw, text: m[2].trim() };
      m = /^\s*(?:색상|색깔|색|실색|실|colou?r)\s*[:：=]\s*(.+)$/i.exec(s) || /^\s*@\s*(.+)$/.exec(s);
      if (m) return { ln: ln, type: 'color', raw: raw, color: parseColor(m[1]) };

      var out = { ln: ln, type: 'round', raw: raw, range: null, color: null };
      var cm = /\s@\s*([^\s@][^@]*)$/.exec(s);
      if (cm) { out.color = parseColor(cm[1]); s = s.slice(0, cm.index); }
      // "짧은뜨기 36, 5단 반복", "증감 없이 5단": 같은 단을 여러 번
      var copies = 0, tail = 0;
      m = /[,，]?\s*[(（]?\s*(\d+)\s*단\s*(?:을|를|씩|만)?\s*(반복(?:합니다|해요|한다|하기)?|동안|뜨기|뜬다|뜹니다|뜨세요|떠\s*줍니다|떠\s*주세요)?\s*[)）]?\s*\.?\s*$/.exec(s);
      if (m && m.index > 0 && parseInt(m[1], 10) > 0 && /[^\s\d~–—-]/.test(s.slice(0, m.index))) {
        if (m[2] || /(증감|늘림|변화)\s*없이/.test(s)) copies = Math.min(parseInt(m[1], 10), 200);
        else tail = Math.min(parseInt(m[1], 10), 200);
        s = s.slice(0, m.index);
      }
      for (var i = 0; i < RE_PREFIX.length; i++) {
        m = RE_PREFIX[i].exec(s);
        if (m) {
          var a = parseInt(m[1], 10), b = m[2] ? parseInt(m[2], 10) : a;
          if (b < a) b = a;
          out.range = [a, Math.min(b, a + 199)];
          s = s.slice(m[0].length);
          break;
        }
      }
      if (copies) { out.range = [1, copies]; out.copies = true; }
      else if (tail && !out.range) out.tail = tail;
      var body = parseBody(s);
      out.items = body.items; out.meta = body.meta; out.alt = body.alt;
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
