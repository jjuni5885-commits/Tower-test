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

  // 묶음을 한 번 돌 때 쓰는 앞 단 코수. "같은 코에" 뜨는 코는 새 코를 쓰지 않는다
  function consPer(it) {
    if (it.type === 'st') return it.same ? 0 : St.consumes(it.kind);
    var s = 0;
    it.items.forEach(function (x) { s += consPer(x) * (x.type === 'st' ? (x.count === Infinity ? 1 : x.count) : (x.rep === Infinity ? 1 : x.rep)); });
    return s;
  }
  function consTotal(items) {
    var s = 0, anchored = false;
    items.forEach(function (x) {
      // 줄 첫머리의 "같은 코에"는 함께 쓸 코가 아직 없으니 첫 코에 뜬다 (기둥코 사슬 3 뒤에서는 기둥코 자리를 함께 쓴다)
      if (x.type === 'st' && x.same && !anchored && x.count > 0) { s += 1; anchored = true; return; }
      var c = consPer(x) * (x.type === 'st' ? (x.count === Infinity ? 0 : x.count) : (x.rep === Infinity ? 0 : x.rep));
      s += c;
      if (c > 0 || (x.type === 'st' && x.kind.m === 'tch' && x.kind.n >= 3)) anchored = true;
    });
    return s;
  }

  // 반복을 풀어 코 목록으로. avail: 앞 단 코수 (원형 시작이면 Infinity)
  function expand(items, avail, warn, closed) {
    var ops = [], fixed = consTotal(items), usedInf = false, over = false;
    // 닫힌 단 끝의 빼뜨기는 단을 잇는 것이라 "끝까지"가 그 자리를 비워 두지 않는다
    var lastIt = items[items.length - 1], joinTail = false;
    if (closed && items.length > 1 && lastIt.type === 'st' && lastIt.kind.m === 'one' && lastIt.kind.b === 'sl' && lastIt.count === 1 && !lastIt.same) { fixed -= 1; joinTail = true; }
    // 묶음의 앞쪽 몇 항목이 남은 코를 딱 채우면 그만큼만 한 번 더 뜬다 (조개 무늬 단 끝: 마지막 짧은뜨기 대신 빼뜨기로 잇는다)
    function partial(list, left) {
      var sum = 0;
      for (var q = 0; q < list.length; q++) {
        var x = list[q], cq = x.type === 'st' ? x.count : x.rep;
        if (cq === Infinity) return null;
        sum += consPer(x) * cq;
        if (sum === left) return list.slice(0, q + 1);
        if (sum > left) return null;
      }
      return null;
    }
    // 사슬 3 이상의 기둥코는 한 코로 세므로 "끝까지"에서 한 자리를 비워 둔다
    if (items.length && items[0].type === 'st' && items[0].kind.m === 'tch' && items[0].kind.n >= 3) fixed += 1;
    function push(kind, same) {
      if (ops.length >= MAX_OPS) { over = true; return; }
      ops.push(same ? { kind: kind, same: true } : { kind: kind });
    }
    var tailPart = null;
    function run(list, top) {
      list.forEach(function (it) {
        var reps = it.type === 'st' ? it.count : it.rep;
        if (reps === Infinity) {
          if (!top || usedInf) reps = 1;
          else {
            usedInf = true;
            var c = consPer(it);
            if (avail === Infinity) { reps = 1; warn.push('매직링에 뜨는 단에서는 "끝까지"를 쓸 수 없습니다. 코수를 적어 주세요.'); }
            else if (c <= 0) { reps = 1; warn.push('"끝까지"는 앞 단 코를 쓰는 뜨기에만 쓸 수 있습니다.'); }
            else {
              reps = Math.max(0, Math.floor((avail - fixed) / c));
              var left = avail - fixed - reps * c;
              if (joinTail && it.type === 'grp' && left > 0) tailPart = partial(it.items, left);
            }
          }
        }
        for (var r = 0; r < reps && !over; r++) {
          if (it.type === 'st') push(it.kind, it.same);
          else run(it.items, false);
        }
        if (tailPart) { var tp = tailPart; tailPart = null; run(tp, false); }
      });
    }
    run(items, true);
    if (over) warn.push('한 단에 ' + MAX_OPS + '코까지만 그립니다.');
    return ops;
  }

  function link(ops, avail, closed) {
    var n = ops.length, i;
    var lastSl = closed && n > 2 && ops[n - 1].kind.m === 'one' && ops[n - 1].kind.b === 'sl';
    /* 단 첫머리의 기둥코(사슬 2 이상)를 한 코로 셀지 정한다: 코수가 맞는 쪽을 따르고, 알 수 없으면 사슬 3부터 센다.
       닫힌 단 끝의 빼뜨기는 단을 잇는 것으로 보고 뺀 채 맞춰 본다.
       기둥코 바로 뒤의 "같은 코에"는 기둥코를 세면 그 자리를 함께 쓰고, 안 세면 첫 코를 쓴다. */
    if (n && ops[0].kind.m === 'tch' && ops[0].kind.n >= 2) {
      var t0 = ops[0].kind, plain = 0, lead = 0, seen = false, cnt, end = lastSl ? n - 1 : n;
      for (i = 1; i < end; i++) {
        if (ops[i].same && St.consumes(ops[i].kind) === 1) { if (!seen) { lead = 1; seen = true; } }
        else { var c1 = St.consumes(ops[i].kind); plain += c1; if (c1 > 0) seen = true; }
      }
      var fitCnt = avail !== Infinity && plain === avail - 1, fitNo = avail !== Infinity && plain + lead === avail;
      if (lastSl && !fitCnt && !fitNo && avail !== Infinity) {          // 끝의 빼뜨기도 한 코로 뜬 경우
        if (plain + 1 === avail - 1) fitCnt = true; else if (plain + lead + 1 === avail) fitNo = true;
      }
      if (fitCnt && !fitNo) cnt = true;
      else if (fitNo && !fitCnt) cnt = false;
      else cnt = t0.n >= 3;
      if (cnt) ops[0].kind = { b: 'ch', m: 'tch', n: t0.n, cnt: true };
    }
    // 같은 코에 뜨는 코: 가장 가까운 앞쪽 코가 쓴 자리를 함께 쓴다. 그런 코가 없으면 제 코를 쓴다
    function plan() {
      var ptr = 0, owner = -1, uses = [];
      ops.forEach(function (op, idx) {
        var c = St.consumes(op.kind);
        if (op.same && c === 1 && owner >= 0) { uses.push(-1 - owner); return; }
        uses.push(c);
        ptr += c;
        if (c > 0 && op.kind.m !== 'skip') owner = idx;
      });
      return { uses: uses, total: ptr };
    }
    // 단 끝의 빼뜨기 = 단 잇기 (앞 단 코를 쓰지 않는다)
    if (closed && n > 1) {
      var last = ops[n - 1];
      if (last.kind.m === 'one' && last.kind.b === 'sl') {
        var used = plan().total - 1;
        if (avail === Infinity || used >= avail) last.kind = { b: 'sl', m: 'join', n: 1 };
      }
    }
    var pl = plan(), ptr = 0, prod = 0;
    ops.forEach(function (op, idx) {
      var u = pl.uses[idx], p = St.produces(op.kind), k;
      op.parents = []; op.kids = [];
      if (u < 0) {
        var own = ops[-1 - u];
        op.parents.push(own.parents[own.parents.length - 1]);
        if (own.share == null) own.share = -1 - u;                      // share: 한 코에 함께 뜬 코들의 묶음 번호 (그릴 때 발을 모은다)
        op.share = own.share;
      } else {
        for (k = 0; k < u; k++) op.parents.push(ptr + k);
        ptr += u;
      }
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
    // 단 첫머리에 적은 사슬 1~4코는 기둥코로 본다 ("사슬 1, 짧은뜨기 12", "ch 3, dc 11")
    function tchLead(items) {
      var i0 = items[0];
      if (items.length > 1 && i0.type === 'st' && i0.kind.m === 'one' && i0.kind.b === 'ch' && !i0.kind.loop && i0.count >= 1 && i0.count <= 4) {
        return [{ type: 'st', kind: { b: 'ch', m: 'tch', n: i0.count }, count: 1 }].concat(items.slice(1));
      }
      return items;
    }
    // 숫자가 없거나 "이름: 내용" 꼴이면 단이 아니라 글로 본다 (괄호 안과 "2개"의 숫자는 세지 않는다)
    function looksLikeNote(raw) {
      if (/^\s*[^\d\s:：()（）]{1,12}\s*[:：]/.test(raw)) return true;
      return !/\d/.test(raw.replace(/[(（\[][^)）\]]*[)）\]]/g, '').replace(/\d+(\.\d+)?\s*(개|단|번째|cm|mm|g|호|쪽|장|분|%)/gi, ''));
    }
    // 이 읽기로 앞 단 코를 남김없이 쓰고, 적어 둔 코수와도 맞는가
    function fits(items, avail, total) {
      var ops = expand(tchLead(items), avail, [], closed), res = link(ops, avail, closed);
      if (avail === Infinity || avail == null) return total != null && res.n === total;
      return res.consumed === avail && (total == null || res.n === total);
    }

    lines.forEach(function (L) {
      if (L.type === 'blank') { note(L.ln, { kind: 'blank' }); return; }
      if (L.type === 'note') { note(L.ln, { kind: 'note', label: '메모' }); return; }
      if (L.type === 'color') {
        var okc = L.color && L.color.hex;
        if (okc) color = L.color;
        var typingC = !okc && opt.cursorLine === L.ln;
        note(L.ln, { kind: 'color', label: '색', color: okc ? L.color.hex : null,
          status: okc || typingC ? 'ok' : 'err', msg: okc || typingC ? '' : '"' + (L.color ? L.color.name : '') + '" 색 이름을 알아보지 못했습니다. 빨강, 연노랑, 갈색 같은 이름이나 #ffcc00 꼴로 적어 주세요.' });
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
        // "증감 없이", "같은 코에"처럼 띄어 쓰는 말을 적는 도중: 줄 끝의 한글을 붙여 보고 아는 말의 앞부분이면 넘어간다
        var segm = /([가-힣ㄱ-ㅎㅏ-ㅣ ]+)$/.exec(L.raw), seg = segm ? segm[1].replace(/\s+/g, '').replace(/[ㄱ-ㅎㅏ-ㅣ]+$/, '') : '';
        if (unk.length && seg && (Parser.isPrefixOfKnown(seg) || Parser.isPrefixOfKnown(seg.slice(0, -1)))) {
          unk = unk.filter(function (u) { return seg.indexOf(u) < 0; });
          typing = true;
        }
      }
      /* 모르는 말. 뜨기 이름을 잘못 적은 것 같거나 줄에 뜨기가 하나도 없으면 오류로 알리고,
         뜨기는 다 읽혔는데 설명하는 말이 섞인 것("…6코를 떠 줍니다")이면 넘어갔다고만 알려 준다 */
      var hint = '';
      if (unk.length) {
        var typos = (L.meta.typos || []).filter(function (w) { return unk.indexOf(w) >= 0; });
        if (!items.length || typos.length) {
          warn.push('"' + (typos.length ? typos : unk).join('", "') + '" 부분을 알아보지 못해 건너뛰었습니다. 기호 이름과 띄어쓰기를 확인해 주세요.'); status = 'err';
        } else hint = '읽지 않고 넘어간 말: "' + unk.join('", "') + '"';
      }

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
        // 뜨기가 하나도 없는 줄: 제목이나 준비물 같은 글이면 메모로 둔다 ("머리", "마무리: 돗바늘로 조이기")
        if (status === 'err' && looksLikeNote(L.raw)) { note(L.ln, { kind: 'note', label: '메모', auto: true }); return; }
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

      // 도중에 매직링이나 1단이 다시 나오면 다른 부분(귀, 몸통)을 이어 적은 것이다
      var restartHere = model.rounds.length > 0 && (L.meta.ring || (L.range && !L.copies && L.range[0] === 1));
      if (restartHere && model.restart == null) model.restart = L.ln;
      if (restartHere && type === 'round') prevN = Infinity;      // 새 부분의 첫 단: 앞 부분의 코수와 견주지 않는다
      // "증감 없이"만 적은 줄: 앞 단과 같은 뜨기로 끝까지 뜬다
      if (L.meta.even && model.rounds.length) {
        var pb = null;
        model.rounds[model.rounds.length - 1].ops.forEach(function (op) { if (!pb && op.kind.m === 'one' && op.kind.b !== 'ch' && op.kind.b !== 'sl') pb = op.kind.b; });
        if (pb && pb !== 'sc') items = [{ type: 'st', kind: { b: pb, m: 'one', n: 1 }, count: Infinity }];
      }
      // 두 가지로 읽히는 줄("짧2, 늘1 x6"): 적힌 대로는 코수가 안 맞고 줄 전체 반복으로는 맞으면 그쪽으로 읽는다
      if (L.alt && L.alt.length && (model.rounds.length > 0 || type === 'round') && !fits(items, prevN, L.meta.total) && fits(L.alt, prevN, L.meta.total)) items = L.alt;
      items = tchLead(items);
      var copies = L.range ? (L.range[1] - L.range[0] + 1) : 1, firstNo = roundNo + 1, lastN = 0, lineStatus = status, softOnly = false;
      // 줄 끝에 "3단"만 적은 경우: 지금 뜰 단 번호와 같으면 단 번호로, 아니면 3단 반복으로 읽는다
      if (L.tail && L.tail !== roundNo + 1) copies = L.tail;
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
        var ops = expand(items, avail, rw, closed);
        var res = link(ops, avail, closed);
        ops.forEach(function (op) { useKind(op.kind); });
        if (avail !== Infinity) {
          if (res.consumed < avail) rw.push('앞 단 ' + avail + '코 중 ' + res.consumed + '코만 썼습니다 (' + (avail - res.consumed) + '코 남음).');
          else if (res.consumed > avail) rw.push('앞 단은 ' + avail + '코인데 ' + res.consumed + '코 자리가 필요합니다 (' + (res.consumed - avail) + '코 모자람).');
        }
        if (L.meta.total != null && L.meta.total !== res.n) rw.push('적어 둔 코수는 ' + L.meta.total + '코인데 계산한 코수는 ' + res.n + '코입니다.');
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
        status: lineStatus, soft: lineStatus === 'warn' && softOnly && status === 'ok',
        msg: warn.join(' ') + (hint && lineStatus !== 'ok' ? ' ' + hint + '.' : ''), hint: lineStatus === 'ok' ? hint : '' });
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
    if (model.restart != null) {
      model.notice = (model.restart + 1) + '째 줄에서 새 부분이 시작되는 것 같습니다. 부분마다 도안을 따로 만들어 주세요. 내보내기에서 한 PDF로 묶을 수 있습니다.';
    } else if (model.start && model.start.auto && model.rounds.length) {
      model.notice = (type === 'oval' ? '타원은' : '왕복은') + ' 첫 줄에 시작 사슬을 적습니다 (예: 사슬 ' + model.start.n + '). 지금은 사슬 ' + model.start.n + '코로 보고 그렸습니다.';
    }
    return model;
  }

  // ── 글 도안으로 풀어 쓰기 ──
  function fmtItems(items, lang, rows) {
    var all = lang === 'en' ? (rows ? ' across' : ' around') : ' 끝까지';
    return items.map(function (it) {
      if (it.type === 'grp') {
        var rep = it.rep === Infinity ? all : (it.rep !== 1 ? (lang === 'en' ? ' x' + it.rep : '×' + it.rep) : '');
        return '(' + fmtItems(it.items, lang, rows) + ')' + rep;
      }
      var nm = St.textName(it.kind, lang), c = it.count;
      if (it.kind.m === 'tch') return nm;
      if (it.same) {                                       // 같은 코에 뜨는 코. 다시 붙여 넣어도 읽히는 꼴로 적는다
        if (lang === 'en') return (c > 1 && c !== Infinity && nm.indexOf(' in next st') < 0 ? c + ' ' : '') + nm.replace(' in next st', '') + ' in same st';
        if (lang === 'sh') return '같은코에 ' + nm + (c === Infinity ? 1 : c);
        return '같은 코에 ' + (c > 1 && c !== Infinity ? nm + ' ' + c : nm);
      }
      if (c === Infinity) return nm + all;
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
      var head = en ? ((rows ? 'Row' : 'Rnd') + (i === j ? ' ' + r.no : 's ' + r.no + '-' + R[j].no) + ': ') : (no + '단: ');
      var body = fmtItems(r.items, lang, rows);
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
