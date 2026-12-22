/* 해석한 줄 → 코 구조
   단마다 코를 펼치고(반복 풀기), 앞 단의 어느 코에 뜨는지 잇고, 코수를 검산한다. */
(function (root) {
  'use strict';
  var DM = root.DM = root.DM || {}, St = DM.Stitch, Parser = DM.Parser;

  var MAX_OPS = 1500, MAX_ROUNDS = 240;

  function onlyChains(items) {
    if (!items || !items.length) return 0;
    var n = 0;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.type !== 'st') return 0;
      var k = it.kind;
      if (k.m === 'one' && k.b === 'ch' && it.count !== Infinity) n += it.count;
      else if (k.m === 'one' && k.b === 'sl' && i === items.length - 1) { /* 사슬 고리를 닫는 빼뜨기 */ }
      else return 0;
    }
    return n;
  }

  // 묶음을 한 번 돌 때 쓰는 앞 단 코수
  function consPer(it) {
    if (it.type === 'st') return St.consumes(it.kind);
    var s = 0;
    it.items.forEach(function (x) { s += consPer(x) * (x.type === 'st' ? (x.count === Infinity ? 1 : x.count) : (x.rep === Infinity ? 1 : x.rep)); });
    return s;
  }
  function consTotal(items) {
    var s = 0;
    items.forEach(function (x) { s += consPer(x) * (x.type === 'st' ? (x.count === Infinity ? 0 : x.count) : (x.rep === Infinity ? 0 : x.rep)); });
    return s;
  }

  // 반복을 풀어 코 목록으로. avail: 앞 단 코수 (원형 시작이면 Infinity)
  function expand(items, avail, warn) {
    var ops = [], fixed = consTotal(items), usedInf = false, over = false;
    // 사슬 3 이상의 기둥코는 한 코로 세므로 "끝까지"에서 한 자리를 비워 둔다
    if (items.length && items[0].type === 'st' && items[0].kind.m === 'tch' && items[0].kind.n >= 3) fixed += 1;
    function push(kind) {
      if (ops.length >= MAX_OPS) { over = true; return; }
      ops.push({ kind: kind });
    }
    function run(list, top) {
      list.forEach(function (it) {
        var reps = it.type === 'st' ? it.count : it.rep;
        if (reps === Infinity) {
          if (!top || usedInf) reps = 1;
          else {
            usedInf = true;
            var c = consPer(it);
            if (avail === Infinity) { reps = 1; warn.push('매직링에 뜨는 단에서는 "끝까지"를 쓸 수 없어요. 코수를 적어 주세요.'); }
            else if (c <= 0) { reps = 1; warn.push('"끝까지"는 앞 단 코를 쓰는 뜨기에만 쓸 수 있어요.'); }
            else reps = Math.max(0, Math.floor((avail - fixed) / c));
          }
        }
        for (var r = 0; r < reps && !over; r++) {
          if (it.type === 'st') push(it.kind);
          else run(it.items, false);
        }
      });
    }
    run(items, true);
    if (over) warn.push('한 단에 ' + MAX_OPS + '코까지만 그려요.');
    return ops;
  }

  function link(ops, avail, closed) {
    // 단 첫머리의 기둥코(사슬 2 이상)를 한 코로 셀지 정한다: 코수가 맞는 쪽을 따르고, 알 수 없으면 사슬 3부터 센다
    if (ops.length && ops[0].kind.m === 'tch' && ops[0].kind.n >= 2) {
      var rest = 0, t0 = ops[0].kind, cnt;
      for (var a = 1; a < ops.length; a++) rest += St.consumes(ops[a].kind);
      if (avail !== Infinity && rest === avail - 1) cnt = true;
      else if (avail !== Infinity && rest === avail) cnt = false;
      else cnt = t0.n >= 3;
      if (cnt) ops[0].kind = { b: 'ch', m: 'tch', n: t0.n, cnt: true };
    }
    // 단 끝의 빼뜨기 = 단 잇기 (앞 단 코를 쓰지 않는다)
    if (closed && ops.length > 1) {
      var last = ops[ops.length - 1];
      if (last.kind.m === 'one' && last.kind.b === 'sl') {
        var used = 0;
        for (var i = 0; i < ops.length - 1; i++) used += St.consumes(ops[i].kind);
        if (avail === Infinity || used >= avail) last.kind = { b: 'sl', m: 'join', n: 1 };
      }
    }
    var ptr = 0, prod = 0;
    ops.forEach(function (op) {
      var c = St.consumes(op.kind), p = St.produces(op.kind), k;
      op.parents = []; op.kids = [];
      for (k = 0; k < c; k++) op.parents.push(ptr + k);
      ptr += c;
      for (k = 0; k < p; k++) op.kids.push(prod++);
    });
    return { consumed: ptr, n: prod };
  }

  /* build(text, type, opt)
     type: 'round'(원형) | 'oval'(타원) | 'rows'(왕복)
     opt.cursorLine: 입력 중인 줄 (그 줄의 덜 쓴 낱말은 오류로 보지 않는다) */
  function build(text, type, opt) {
    opt = opt || {};
    var lines = Parser.parse(text);
    var model = { type: type, lines: lines, rounds: [], start: null, info: [], kinds: [], colors: [], problems: 0, total: 0 };
    var kindSeen = {}, color = null, roundNo = 0, prevN = null, first = true;
    var closed = type !== 'rows';

    function note(ln, obj) { model.info[ln] = obj; }
    function useKind(k) {
      if (k.m === 'skip') return;
      var key = St.key(k);
      if (!kindSeen[key]) { kindSeen[key] = 1; model.kinds.push(k); }
    }

    lines.forEach(function (L) {
      if (L.type === 'blank') { note(L.ln, { kind: 'blank' }); return; }
      if (L.type === 'note') { note(L.ln, { kind: 'note', label: '메모' }); return; }
      if (L.type === 'color') {
        var okc = L.color && L.color.hex;
        if (okc) color = L.color;
        var typingC = !okc && opt.cursorLine === L.ln;
        note(L.ln, { kind: 'color', label: '색', color: okc ? L.color.hex : null,
          status: okc || typingC ? 'ok' : 'err', msg: okc || typingC ? '' : '"' + (L.color ? L.color.name : '') + '" 색을 몰라요. 빨강, 연노랑, 갈색 같은 이름이나 #ffcc00 꼴로 적어 주세요.' });
        return;
      }
      if (L.color) { if (L.color.hex) color = L.color; }

      var warn = [], status = 'ok', items = L.items, unk = L.meta.unknown.slice();
      // 입력 중인 낱말은 봐준다
      var typing = false;
      if (unk.length && opt.cursorLine === L.ln) {
        // 줄 끝의 덜 쓴 낱말: 아는 말의 앞부분이면(한글 조합 중인 마지막 글자는 빼고 본다) 넘어간다
        var tm = /([가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z]+)\s*$/.exec(L.raw), tail = tm ? tm[1].replace(/[ㄱ-ㅎㅏ-ㅣ]+$/, '') : null, lastU = unk[unk.length - 1];
        if (tm && tm[1].slice(-lastU.length) === lastU &&
            (Parser.isPrefixOfKnown(tail) || Parser.isPrefixOfKnown(tail.slice(0, -1)) || Parser.isPrefixOfKnown(lastU))) {
          unk.pop(); typing = true;
        }
      }
      if (unk.length) { warn.push('"' + unk.join('", "') + '"은(는) 알아듣지 못해 건너뛰었어요. 기호 이름과 띄어쓰기를 확인해 주세요.'); status = 'err'; }

      // 시작 줄 (사슬만 있는 첫 줄)
      if (first && items.length) {
        var chN = onlyChains(items);
        if (chN > 0 && (type === 'rows' || type === 'oval' || (type === 'round' && !L.meta.ring))) {
          first = false;
          model.start = { kind: type === 'round' ? 'chring' : 'chain', n: Math.min(chN, 400), ln: L.ln };
          useKind(St.mk('ch'));
          prevN = type === 'round' ? Infinity : model.start.n;
          note(L.ln, { kind: 'start', label: '시작', count: model.start.n, status: status, msg: warn.join(' ') });
          if (status !== 'ok') model.problems++;
          return;
        }
      }
      if (!items.length) {
        if (typing) { note(L.ln, { kind: 'typing', label: '', status: 'typing' }); return; }
        note(L.ln, { kind: 'empty', label: '', status: status === 'err' ? 'err' : 'ok', msg: warn.join(' ') });
        if (status === 'err') model.problems++;
        return;
      }
      if (first) {
        first = false;
        if (type === 'round') { model.start = { kind: 'ring' }; prevN = Infinity; }
        else {
          // 시작 사슬을 안 적었으면 첫 단에 필요한 만큼 자동으로 둔다
          var need = consTotal(items);
          if (type === 'oval') need = Math.max(3, Math.ceil((need + 1) / 2) + 1);
          model.start = { kind: 'chain', n: Math.max(1, Math.min(need, 400)), auto: true };
          useKind(St.mk('ch'));
          prevN = model.start.n;
        }
      }

      // 단 첫머리에 적은 사슬 1~4코는 기둥코로 본다 ("사슬 1, 짧은뜨기 12", "ch 3, dc 11")
      var i0 = items[0];
      if (items.length > 1 && i0.type === 'st' && i0.kind.m === 'one' && i0.kind.b === 'ch' && !i0.kind.loop && i0.count >= 1 && i0.count <= 4) {
        items = [{ type: 'st', kind: { b: 'ch', m: 'tch', n: i0.count }, count: 1 }].concat(items.slice(1));
      }
      var copies = L.range ? (L.range[1] - L.range[0] + 1) : 1, firstNo = roundNo + 1, lastN = 0, lineStatus = status, softOnly = false;
      for (var c = 0; c < copies && model.rounds.length < MAX_ROUNDS; c++) {
        roundNo++;
        var rw = [], avail = prevN, isFirstRound = model.rounds.length === 0, startInfo = null;
        // 타원 1단: 사슬 양쪽을 돌아 뜬다. 쓸 수 있는 자리는 2M-1
        if (isFirstRound && type === 'oval') {
          var need1 = consTotal(items), N = model.start.n, t = N - (need1 + 1) / 2;
          var M = (t === Math.floor(t) && t >= 0 && t <= 3) ? N - t : N;
          if (M < 1) M = 1;
          model.start.M = M;
          avail = 2 * M - 1;
        }
        // 왕복 1단: 시작 사슬에서 남는 1~4코는 기둥코로 본다
        if (isFirstRound && type === 'rows') {
          var need2 = consTotal(items), hasTch = items.some(function (x) { return x.type === 'st' && x.kind.m === 'tch'; });
          var hasInf = items.some(function (x) { return (x.type === 'st' ? x.count : x.rep) === Infinity; });
          var left = model.start.n - need2;
          if (!hasTch && !hasInf && left >= 1 && left <= 4 && need2 > 0) { model.start.turn = left; avail = need2; }
        }
        var ops = expand(items, avail, rw);
        var res = link(ops, avail, closed);
        ops.forEach(function (op) { useKind(op.kind); });
        if (avail !== Infinity) {
          if (res.consumed < avail) rw.push('앞 단 ' + avail + '코 중 ' + res.consumed + '코만 썼어요 (' + (avail - res.consumed) + '코 남음).');
          else if (res.consumed > avail) rw.push('앞 단은 ' + avail + '코인데 ' + res.consumed + '코 자리가 필요해요 (' + (res.consumed - avail) + '코 모자람).');
        }
        if (L.meta.total != null && L.meta.total !== res.n) rw.push('적어 둔 코수 ' + L.meta.total + '와 계산한 코수 ' + res.n + '가 달라요.');
        var mismatch = rw.length > 0;
        if (c === 0) softOnly = rw.length === 1 && avail !== Infinity && res.consumed < avail && L.meta.total == null;
        model.rounds.push({
          no: roundNo, ln: L.ln, ops: ops, n: res.n, consumed: res.consumed, avail: avail,
          items: items, ring: isFirstRound && type === 'round', rev: type === 'rows',
          color: color ? color.hex : null, colorName: color ? color.name : null,
          warn: rw, sig: c > 0 ? 'copy' : null
        });
        if (mismatch && lineStatus === 'ok') lineStatus = 'warn';
        if (c === 0) warn = warn.concat(rw);
        lastN = res.n;
        prevN = res.n;
      }
      var label = copies > 1 ? firstNo + '~' + roundNo : String(firstNo);
      // soft: 앞 단 코가 남았다는 것뿐인 경고 (아직 적는 중일 수 있다)
      note(L.ln, { kind: 'round', label: label, no: firstNo, noEnd: roundNo, count: lastN,
        status: lineStatus, soft: lineStatus === 'warn' && softOnly && status === 'ok', msg: warn.join(' ') });
      if (lineStatus !== 'ok') model.problems++;
    });

    // 쓰인 색 묶기 (범례용)
    var cmap = {};
    model.rounds.forEach(function (r) {
      if (!r.color) return;
      var e = cmap[r.color];
      if (!e) { e = cmap[r.color] = { hex: r.color, name: r.colorName, ranges: [] }; model.colors.push(e); }
      var last = e.ranges[e.ranges.length - 1];
      if (last && last[1] === r.no - 1) last[1] = r.no; else e.ranges.push([r.no, r.no]);
    });
    model.total = model.rounds.length ? model.rounds[model.rounds.length - 1].n : 0;
    if (model.start && model.start.auto && model.rounds.length) {
      model.notice = (type === 'oval' ? '타원은' : '왕복은') + ' 첫 줄에 시작 사슬을 적습니다 (예: 사슬 ' + model.start.n + '). 지금은 사슬 ' + model.start.n + '코로 보고 그렸습니다.';
    }
    return model;
  }

  // ── 글 도안으로 풀어 쓰기 ──
  function fmtItems(items, lang) {
    return items.map(function (it) {
      if (it.type === 'grp') {
        var rep = it.rep === Infinity ? (lang === 'en' ? ' around' : ' 끝까지') : (it.rep !== 1 ? (lang === 'en' ? ' x' + it.rep : '×' + it.rep) : '');
        return '(' + fmtItems(it.items, lang) + ')' + rep;
      }
      var nm = St.textName(it.kind, lang), c = it.count;
      if (it.kind.m === 'tch') return nm;
      if (c === Infinity) return nm + (lang === 'en' ? ' around' : ' 끝까지');
      if (lang === 'sh') return nm + c;
      if (lang === 'en' && c > 1 && nm.indexOf(' in next') > 0) return '(' + nm + ') x' + c;
      return c > 1 ? nm + ' ' + c : nm;
    }).join(', ');
  }
  function rangesText(rs, lang) {
    return rs.map(function (r) { return r[0] === r[1] ? String(r[0]) : r[0] + '~' + r[1]; }).join(', ') + (lang === 'en' ? '' : '단');
  }
  // 한 줄에 여러 단이 묶이면 "8~10단"으로 적는다
  function written(model, lang) {
    lang = lang || 'ko';
    var out = [], en = lang === 'en', rows = model.type === 'rows';
    if (model.start && model.start.kind !== 'ring') {
      out.push(en ? ('Ch ' + model.start.n + (model.start.kind === 'chring' ? ', join with sl st to form a ring' : ''))
        : ('시작: 사슬 ' + model.start.n + (model.start.kind === 'chring' ? ', 빼뜨기로 고리 만들기' : '')));
    }
    var i = 0, R = model.rounds, lastColor = null;
    while (i < R.length) {
      var r = R[i], j = i;
      while (j + 1 < R.length && R[j + 1].ln === r.ln) j++;
      if (r.color !== lastColor && r.color) out.push((en ? 'Color: ' : '색: ') + r.colorName);   // 다시 붙여 넣어도 읽히는 꼴
      lastColor = r.color;
      var no = i === j ? String(r.no) : r.no + '~' + R[j].no;
      var head = en ? ((rows ? 'Row ' : 'Rnd ') + no + ': ') : (no + '단: ');
      var body = fmtItems(r.items, lang);
      if (r.ring) {
        var chr = model.start && model.start.kind === 'chring';
        body = en ? ((chr ? 'in ring, ' : 'in MR, ') + body) : ((chr ? '고리 안에 ' : '매직링에 ') + body);
      }
      out.push(head + body + (en ? ' (' + R[j].n + ')' : ' (' + R[j].n + '코)'));
      i = j + 1;
    }
    return out;
  }

  DM.Model = { build: build, written: written, fmtItems: fmtItems, rangesText: rangesText };
})(typeof window !== 'undefined' ? window : globalThis);
