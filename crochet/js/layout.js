/* 자동 배치 엔진
   - 원형과 타원은 같은 엔진으로 그린다 (원은 뼈대 길이 0인 타원).
   - 각 코는 앞 단에서 자기가 뜨는 코 위에 서려고 하고, 서로 겹치면 가장 적게 움직여 편다.
   - 평면(왕복, 원통 펼침)도 같은 방식으로 줄 맞춰 그린다. */
(function (root) {
  'use strict';
  var DM = root.DM = root.DM || {}, St = DM.Stitch, P = St.P, Path = St.Path;

  var INK = '#1d2321', GUIDE = '#cfd6d2', LABEL = '#2c3632';

  // 글자 폭 재기. 브라우저에서는 app이 캔버스 측정으로 바꿔 끼운다.
  DM.measure = DM.measure || function (text, size) {
    var w = 0, s = String(text);
    for (var i = 0; i < s.length; i++) w += s.charCodeAt(i) > 0x2e7f ? 1 : (s[i] === ' ' ? 0.3 : 0.56);
    return w * size;
  };

  function r2(v) { return Math.round(v * 100) / 100; }

  // ── 순서를 지키며 가장 적게 움직이기 (등위 회귀) ──
  function isotonic(y) {
    var v = [], w = [], i, j;
    for (i = 0; i < y.length; i++) {
      v.push(y[i]); w.push(1);
      while (v.length > 1 && v[v.length - 2] > v[v.length - 1]) {
        var b = v.pop(), wb = w.pop(), a = v.pop(), wa = w.pop();
        v.push((a * wa + b * wb) / (wa + wb)); w.push(wa + wb);
      }
    }
    var out = [];
    for (i = 0; i < v.length; i++) for (j = 0; j < w[i]; j++) out.push(v[i]);
    return out;
  }
  // 원하는 자리 t에 가깝게, 이웃과는 gaps 이상 떨어지게. lo~hi는 양끝 한계(닫힌 단).
  function spread(t, gaps, lo, hi) {
    var n = t.length, c = [0], i;
    for (i = 1; i < n; i++) c.push(c[i - 1] + gaps[i - 1]);
    var z = isotonic(t.map(function (v, k) { return v - c[k]; }));
    if (lo != null) {
      var ymax = Math.max(lo, hi - c[n - 1]);
      z = z.map(function (v) { return Math.min(Math.max(v, lo), ymax); });
    }
    return z.map(function (v, k) { return v + c[k]; });
  }

  // ── 좌표계 ──
  // 타원(스타디움): 뼈대는 (0,0)~(L,0). tau는 오른쪽 위 모서리에서 시작해 반시계로 돈다.
  function ringGeom(L) {
    var PI = Math.PI, T = 2 * L + 2 * PI;
    return {
      closed: true, L: L, T: T,
      per: function (R) { return 2 * L + 2 * PI * R; },
      s: function (tau, R) {
        if (tau <= L) return tau;
        if (tau <= L + PI) return L + (tau - L) * R;
        if (tau <= 2 * L + PI) return L + PI * R + (tau - L - PI);
        return 2 * L + PI * R + (tau - 2 * L - PI) * R;
      },
      tau: function (s, R) {
        if (s <= L) return s;
        if (s <= L + PI * R) return L + (s - L) / R;
        if (s <= 2 * L + PI * R) return L + PI + (s - L - PI * R);
        return 2 * L + PI + (s - 2 * L - PI * R) / R;
      },
      up: function (tau) {
        var f;
        if (tau <= L) return P(0, -1);
        if (tau <= L + PI) { f = tau - L; return P(-Math.sin(f), -Math.cos(f)); }
        if (tau <= 2 * L + PI) return P(0, 1);
        f = tau - 2 * L - PI; return P(Math.sin(f), Math.cos(f));
      },
      pt: function (tau, R) {
        var u = this.up(tau);
        if (tau <= L) return P(L - tau, -R);
        if (tau <= L + PI) return P(R * u.x, R * u.y);
        if (tau <= 2 * L + PI) return P(tau - L - PI, R);
        return P(L + R * u.x, R * u.y);
      }
    };
  }
  var flatGeom = {
    closed: false,
    s: function (x) { return x; }, tau: function (s) { return s; },
    up: function () { return P(0, -1); },
    pt: function (x, R) { return P(x, -R); }
  };
  // 뼈대에서 R만큼 떨어진 닫힌 곡선
  function stadium(L, R) {
    var k = 0.5523 * R, p = new Path();
    p.M(P(L, -R)).L(P(0, -R))
      .C(P(-k, -R), P(-R, -k), P(-R, 0)).C(P(-R, k), P(-k, R), P(0, R))
      .L(P(L, R))
      .C(P(L + k, R), P(L + R, k), P(L + R, 0)).C(P(L + R, -k), P(L + k, -R), P(L, -R)).Z();
    return p.d;
  }

  function rowHeight(round, S) {
    var h = 0;
    round.ops.forEach(function (op) { h = Math.max(h, St.height(op.kind)); });
    return (h || 0.55) * S;
  }

  /* 한 단의 칸 자리 정하기
     prevPos: 앞 단 코들의 자리 (원형은 tau, 평면은 x). 없으면 고르게 놓는다.
     Rm: 간격을 재는 높이, dir: 평면에서 뜨는 방향 (+1 오른쪽으로, -1 왼쪽으로) */
  function placeRound(round, prevPos, geom, Rm, cfg, dir) {
    var S = cfg.S, slots = [], ops = round.ops, i, j, n;
    function parentQ(k) {
      if (!prevPos || !prevPos.length) return null;
      var idx = Math.max(0, Math.min(k, prevPos.length - 1));
      if (round.rev) idx = prevPos.length - 1 - idx;
      var p = prevPos[idx];
      return geom.closed ? geom.s(p, Rm) : dir * p;
    }
    ops.forEach(function (op) {
      var k = op.kind;
      op.slots = []; op.spread = null;
      if (k.m === 'skip') return;
      var w = St.width(k) * S, t = null;
      if (op.parents.length) {
        var sum = 0, cnt = 0;
        op.parents.forEach(function (pi) { var q = parentQ(pi); if (q != null) { sum += q; cnt++; } });
        if (cnt) t = sum / cnt;
        if (op.parents.length >= 2) {
          var q0 = parentQ(op.parents[0]), q1 = parentQ(op.parents[1]);
          if (q0 != null && q1 != null) op.spread = Math.abs(q1 - q0);
        }
      }
      var m = Math.max(1, op.kids.length);
      for (j = 0; j < m; j++) {
        var sl = { op: op, j: j, w: w, t: t, kid: op.kids.length ? op.kids[j] : -1 };
        slots.push(sl); op.slots.push(sl);
      }
    });
    n = slots.length;
    if (!n) return { slots: slots, prodPos: [] };

    var W = 0, acc = 0, uni = [], per = geom.closed ? geom.per(Rm) : 0;
    slots.forEach(function (s) { W += s.w; });
    slots.forEach(function (s) { uni.push(acc + s.w / 2); acc += s.w; });
    if (geom.closed) uni = uni.map(function (v) { return v * per / W; });

    var anchored = slots.some(function (s) { return s.t != null; });
    if (!anchored) {
      slots.forEach(function (s, k) { s.t = uni[k]; });
    } else {
      // 앞 단에 닿지 않는 칸(사슬, 기둥코, 피코)은 양옆 칸 사이에 고르게 둔다
      i = 0;
      while (i < n) {
        if (slots[i].t != null) { i++; continue; }
        var a = i;
        while (i < n && slots[i].t == null) i++;
        var b = i - 1, lt = a > 0 ? slots[a - 1].t : null, rt = i < n ? slots[i].t : null, cnt = b - a + 1;
        for (j = a; j <= b; j++) {
          if (lt != null && rt != null) slots[j].t = lt + (rt - lt) * (j - a + 1) / (cnt + 1);
          else if (rt != null) slots[j].t = rt - (b - j + 1) * slots[j].w;
          else slots[j].t = lt + (j - a + 1) * slots[j].w;
        }
      }
      var ev = geom.closed ? cfg.even : 0;
      if (ev > 0) slots.forEach(function (s, k) { s.t = s.t * (1 - ev) + uni[k] * ev; });
    }
    // 늘려뜨기의 가닥들은 한 묶음으로 붙여 둔다 (코가 듬성한 단에서도 부채가 벌어지지 않게)
    ops.forEach(function (op) {
      var m = op.slots ? op.slots.length : 0;
      if (m < 2) return;
      var c = 0;
      op.slots.forEach(function (s) { c += s.t; });
      c /= m;
      op.slots.forEach(function (s, k) { s.t = c + (k - (m - 1) / 2) * s.w; });
    });

    var gaps = [], t = slots.map(function (s) { return s.t; }), q;
    for (i = 0; i < n - 1; i++) gaps.push((slots[i].w + slots[i + 1].w) / 2 * cfg.tight);
    if (geom.closed) {
      var lo = slots[0].w / 2 * cfg.tight, tail = slots[n - 1].w / 2 * cfg.tight, need = lo + tail;
      gaps.forEach(function (v) { need += v; });
      if (need > per) {
        var f = per / need;
        gaps = gaps.map(function (v) { return v * f; }); lo *= f; tail *= f;
      }
      q = spread(t, gaps, lo, per - tail);
    } else q = spread(t, gaps);

    var prodPos = [];
    slots.forEach(function (s, k) {
      s.q = q[k];
      s.pos = geom.closed ? geom.tau(q[k], Rm) : dir * q[k];
      if (s.kid >= 0) prodPos[s.kid] = s.pos;
    });
    return { slots: slots, prodPos: prodPos };
  }

  function emitRound(out, hits, round, geom, B, H, cfg, ri) {
    var S = cfg.S, st = { color: cfg.ink, lw: cfg.lw, plus: cfg.plus };
    // 한 코에 함께 뜬 코들(브이 무늬, 조개 무늬, 기둥코와 같은 코)은 발을 한 점에 모은다
    // (짧은뜨기처럼 기둥이 없는 기호는 제자리에 둔다. 모으면 사이의 사슬과 겹친다)
    var foot = {};
    function fans(op) { return op.share != null && (op.kind.m === 'tch' || St.height(op.kind) > 1.2); }
    round.ops.forEach(function (op) {
      if (!fans(op) || !op.slots || !op.slots.length) return;
      var f = foot[op.share] || (foot[op.share] = { s: 0, n: 0 });
      op.slots.forEach(function (sl) { f.s += sl.pos; f.n++; });
    });
    round.ops.forEach(function (op) {
      if (!op.slots || !op.slots.length) return;
      var k = op.kind, hk = St.height(k) * S, topOff, fc = fans(op) && foot[op.share] ? foot[op.share].s / foot[op.share].n : null;
      if ((k.m === 'one' && k.b === 'ch') || k.m === 'picot') topOff = B + H;   // 사슬은 단의 윗줄에
      else topOff = B + (hk || H);
      var g = { S: S, tops: [], feet: [], ups: [], spread: op.spread };
      op.slots.forEach(function (sl) {
        g.tops.push(geom.pt(sl.pos, topOff));
        g.feet.push(geom.pt(fc != null ? fc : sl.pos, B));
        g.ups.push(geom.up(sl.pos));
        var c = geom.pt(sl.pos, B + (hk || H) / 2);
        hits.push({ x: c.x, y: c.y, r: ri });
      });
      St.draw(out, k, g, st);
    });
  }

  function labelText(r, mode, n) {
    if (mode === 'num' || mode === 'box') return r;
    return r + '(' + n + ')';
  }
  function pushLabel(out, x, y, text, cfg, align) {
    var size = cfg.labelSize, w = DM.measure(text, size, 600), ax = align === 'l' ? x : align === 'r' ? x - w : x - w / 2;
    if (cfg.label === 'box') {
      var bw = Math.max(w + 8, size + 6), bh = size + 6, bx = align === 'l' ? x : align === 'r' ? x - bw : x - bw / 2;
      var p = new Path(), r = 3, x0 = bx, y0 = y - bh / 2, x1 = bx + bw, y1 = y + bh / 2;
      p.M(P(x0 + r, y0)).L(P(x1 - r, y0)).Q(P(x1, y0), P(x1, y0 + r)).L(P(x1, y1 - r)).Q(P(x1, y1), P(x1 - r, y1))
        .L(P(x0 + r, y1)).Q(P(x0, y1), P(x0, y1 - r)).L(P(x0, y0 + r)).Q(P(x0, y0), P(x0 + r, y0)).Z();
      out.push({ t: 'p', d: p.d, f: '#ffffff', s: LABEL, w: 0.9 });
      out.push({ t: 't', x: bx + bw / 2, y: y, text: text, size: size, weight: 600, fill: LABEL, align: 'c', base: 'm' });
      return bw;
    }
    out.push({ t: 't', x: ax + w / 2, y: y, text: text, size: size, weight: 600, fill: LABEL, align: 'c', base: 'm', halo: '#ffffff' });
    return w;
  }

  // ── 원형, 타원 ──
  function ringChart(model, rounds, base, cfg) {
    var S = cfg.S, start = model.start || { kind: 'ring' }, oval = model.type === 'oval';
    var pitch = 0.86 * S, M = oval ? Math.max(1, start.M || start.n || 1) : 0, L = oval ? (M - 1) * pitch : 0;
    var geom = ringGeom(L), gap = cfg.gap * S, k, B, ringR = 0, prevPos = null;
    var bands = [], guides = [], syms = [], labels = [], hits = [], marks = {}, startSym = [];
    var st = { color: cfg.ink, lw: cfg.lw };

    if (oval) {
      B = 0.5 * S;
      var cp = new Path();
      for (k = 0; k < M; k++) cp.ellipse(P(k * pitch, 0), P(0.3 * S, 0), P(0, 0.135 * S));
      startSym.push({ t: 'p', d: cp.d, s: cfg.ink, w: cfg.lw });
      prevPos = [];
      for (k = 0; k < 2 * M - 1; k++) {
        if (k < M - 1) prevPos.push(k * pitch);
        else if (k === M - 1) prevPos.push(L + Math.PI / 2);
        else prevPos.push(L + Math.PI + (k - M + 1) * pitch);
      }
    } else if (start.kind === 'chring') {
      ringR = Math.max(0.55 * S, start.n * 0.64 * S / (2 * Math.PI));
      B = ringR + 0.42 * S;
      var rp = new Path();
      for (k = 0; k < start.n; k++) {
        var a = Math.PI / 2 + k * 2 * Math.PI / start.n, c = P(ringR * Math.cos(a), -ringR * Math.sin(a));
        var tg = P(-Math.sin(a), -Math.cos(a)), nr = P(Math.cos(a), -Math.sin(a));
        var half = Math.min(0.3 * S, Math.PI * ringR / start.n * 0.9);
        rp.ellipse(c, P(tg.x * half, tg.y * half), P(nr.x * 0.13 * S, nr.y * 0.13 * S));
      }
      startSym.push({ t: 'p', d: rp.d, s: cfg.ink, w: cfg.lw });
    } else {
      B = 0.68 * S;
      // 매직링: 작은 소용돌이
      var sp = new Path(), i, turns = 1.7, r0 = 0.05 * S, r1 = 0.27 * S, N = 44;
      for (i = 0; i <= N; i++) {
        var th = turns * 2 * Math.PI * i / N, rr = r0 + (r1 - r0) * i / N, pt = P(rr * Math.cos(th), -rr * Math.sin(th));
        if (i === 0) sp.M(pt); else sp.L(pt);
      }
      startSym.push({ t: 'p', d: sp.d, s: cfg.ink, w: cfg.lw });
    }

    rounds.forEach(function (r, idx) {
      var ri = base + idx, H = rowHeight(r, S), W = 0;
      r.ops.forEach(function (op) { if (op.kind.m !== 'skip') W += St.width(op.kind) * S * Math.max(1, op.kids.length); });
      // 코가 많아 자리가 모자라면 그 단부터 바깥으로 밀어낸다
      var Rm = B + H * 0.5, needR = (W * cfg.tight * 1.03 - 2 * L) / (2 * Math.PI);
      if (needR > Rm) { B += needR - Rm; Rm = needR; }
      var c2 = { S: S, tight: cfg.tight, even: oval ? cfg.evenOval : cfg.even };
      var pl = placeRound(r, prevPos, geom, Rm, c2, 1);
      if (pl.prodPos.length) prevPos = pl.prodPos;
      emitRound(syms, hits, r, geom, B, H, cfg, ri);
      var mid = B + H / 2, outer = B + H + gap / 2;
      if (r.color) bands.push({ t: 'p', d: stadium(L, mid), s: r.color, w: H + gap, a: cfg.bandAlpha });
      marks[ri] = { t: 'p', d: stadium(L, mid), s: cfg.hilite, w: H + gap * 0.9, a: 0.5 };
      if (cfg.guides) guides.push({ t: 'p', d: stadium(L, outer), s: GUIDE, w: 1 });
      if (cfg.label !== 'none') {
        var lp = geom.pt(0, outer);
        pushLabel(labels, lp.x, lp.y, labelText(r.no, cfg.label, r.n), cfg, 'c');
      }
      B += H + gap;
    });

    var Rout = B + 4, pad = cfg.labelSize * 0.8;
    return {
      items: bands.concat(guides, startSym, syms, labels), hits: hits, marks: marks,
      x0: -Rout, y0: -Rout - pad, x1: L + Rout, y1: Rout
    };
  }

  function isPlain(r) {
    if (r.n !== r.avail || r.consumed !== r.avail || !r.ops.length) return false;
    var b = r.ops[0].kind;
    for (var i = 0; i < r.ops.length; i++) {
      var k = r.ops[i].kind;
      if (k.m !== 'one' || k.b !== b.b || k.b === 'ch' || k.loop !== b.loop || k.post !== b.post) return false;
    }
    return true;
  }

  // ── 평면: 왕복뜨기, 원통을 펼친 그림 ──
  function flatChart(model, rounds, base, cfg, tube) {
    var S = cfg.S, pitch = 0.86 * S, gap = cfg.gapFlat * S, B = 0, prevPos = null, k;
    var bands = [], syms = [], labels = [], hits = [], marks = {}, rows = [];
    var minX = Infinity, maxX = -Infinity;
    function ext(x) { if (x < minX) minX = x; if (x > maxX) maxX = x; }

    if (!tube) {
      var start = model.start || { n: 1 }, N = start.n, turn = start.turn || 0, usable = Math.max(1, N - turn);
      var cp = new Path();
      prevPos = [];
      for (k = 0; k < usable; k++) { prevPos.push(k * pitch); cp.ellipse(P(k * pitch, -0.26 * S), P(0.3 * S, 0), P(0, 0.135 * S)); ext(k * pitch); }
      syms.push({ t: 'p', d: cp.d, s: cfg.ink, w: cfg.lw });
      if (turn > 0) {
        var tx = (usable - 1) * pitch + 0.82 * pitch;
        St.draw(syms, St.mk('ch', 'tch', turn), { S: S, tops: [P(tx, -turn * 0.6 * S)], feet: [P(tx, -0.02 * S)], ups: [P(0, -1)] }, { color: cfg.ink, lw: cfg.lw });
        ext(tx);
      }
      B = 0.55 * S + gap * 0.7;
    } else if (rounds.length && rounds[0].avail !== Infinity && rounds[0].avail > 0) {
      prevPos = [];
      for (k = 0; k < rounds[0].avail; k++) prevPos.push(-k * pitch);
    }

    // 같은 단이 4번 넘게 이어지면 가운데를 접는다
    var fold = {};
    if (cfg.collapse) {
      var i = 0;
      while (i < rounds.length) {
        var j = i;
        if (isPlain(rounds[i])) {
          while (j + 1 < rounds.length && isPlain(rounds[j + 1]) && rounds[j + 1].n === rounds[i].n &&
            rounds[j + 1].color === rounds[i].color && St.key(rounds[j + 1].ops[0].kind) === St.key(rounds[i].ops[0].kind)) j++;
          if (j - i + 1 >= 4) for (k = i + 1; k < j; k++) fold[k] = { a: i + 1, b: j - 1 };
        }
        i = j + 1;
      }
    }

    rounds.forEach(function (r, idx) {
      var ri = base + idx, H = rowHeight(r, S), dir = tube ? -1 : (idx % 2 === 0 ? -1 : 1);
      var pl = placeRound(r, prevPos, flatGeom, 0, { S: S, tight: cfg.tight, even: 0 }, dir);
      if (pl.prodPos.length) prevPos = pl.prodPos;
      var f = fold[idx];
      if (f) {
        if (idx === f.a) {
          var Hc = 0.8 * S;
          rows.push({ ri: ri, B: B, H: Hc, dir: dir, r: r, fold: f, from: rounds[f.a].no, to: rounds[f.b].no });
          B += Hc + gap;
        } else rows.push({ ri: ri, alias: true, of: base + f.a });
        return;
      }
      pl.slots.forEach(function (s) { ext(s.pos); });
      emitRound(syms, hits, r, flatGeom, B, H, cfg, ri);
      rows.push({ ri: ri, B: B, H: H, dir: dir, r: r });
      B += H + gap;
    });
    if (minX === Infinity) { minX = 0; maxX = 0; }

    var xl = minX - 0.55 * S, xr = maxX + 0.55 * S, labL = 0, labR = 0, rowOf = {};
    rows.forEach(function (row) {
      if (row.alias) return;
      var y0 = -(row.B + row.H + gap / 2), y1 = -(row.B - gap / 2), yc = -(row.B + row.H / 2), r = row.r;
      var rect = new Path();
      rect.M(P(xl, y0)).L(P(xr, y0)).L(P(xr, y1)).L(P(xl, y1)).Z();
      rowOf[row.ri] = rect.d.slice();   // 색 띠와 따로 둔다 (자리 옮길 때 두 번 옮겨지지 않게)
      if (r.color) bands.push({ t: 'p', d: rect.d, f: r.color, a: cfg.bandAlpha });
      var text, w;
      if (row.fold) {
        // 접힌 단: 가운데 점 세 개
        var dp = new Path(), cx = (minX + maxX) / 2;
        for (k = -1; k <= 1; k++) dp.ellipse(P(cx + k * 0.42 * S, yc), P(0.055 * S, 0), P(0, 0.055 * S));
        syms.push({ t: 'p', d: dp.d, f: cfg.ink });
        text = cfg.label === 'none' ? '' : (row.from + '~' + row.to + (cfg.label === 'count' ? '(' + r.n + ')' : ''));
      } else text = cfg.label === 'none' ? '' : labelText(r.no, cfg.label, r.n);
      // 번호는 뜨기 시작하는 쪽, 화살표는 끝나는 쪽
      var ar = new Path(), s = 0.17 * S, axp = row.dir < 0 ? xl - 0.2 * S : xr + 0.2 * S;
      ar.M(P(axp + row.dir * s, yc)).L(P(axp - row.dir * s * 0.6, yc - s * 0.8)).L(P(axp - row.dir * s * 0.6, yc + s * 0.8)).Z();
      labels.push({ t: 'p', d: ar.d, f: LABEL });
      if (text) {
        if (row.dir < 0) { w = pushLabel(labels, xr + 0.3 * S, yc, text, cfg, 'l'); labR = Math.max(labR, w + 0.3 * S); }
        else { w = pushLabel(labels, xl - 0.3 * S, yc, text, cfg, 'r'); labL = Math.max(labL, w + 0.3 * S); }
      }
    });
    rows.forEach(function (row) {
      var d = row.alias ? rowOf[row.of] : rowOf[row.ri];
      if (d) marks[row.ri] = { t: 'p', d: d, f: cfg.hilite, a: 0.5 };
    });
    var side = 0.55 * S;
    return {
      items: bands.concat(syms, labels), hits: hits, marks: marks,
      x0: xl - Math.max(labL, side) - 4, y0: -(B - gap / 2) - 4, x1: xr + Math.max(labR, side) + 4, y1: tube ? gap / 2 + 2 : 0.3 * S
    };
  }

  function shift(items, dx, dy) {
    items.forEach(function (it) {
      if (it.t === 'p') {
        var d = it.d, isX = true;
        for (var i = 0; i < d.length; i++) {
          if (typeof d[i] === 'number') { d[i] = r2(d[i] + (isX ? dx : dy)); isX = !isX; } else isX = true;
        }
      } else { it.x += dx; it.y += dy; }
    });
  }
  function clonePath(it) { var o = {}; for (var k in it) o[k] = it[k]; o.d = it.d.slice(); return o; }

  // 어느 단부터 평면으로 그릴지
  function flatFrom(model, opt) {
    var R = model.rounds, f = opt.flat;
    if (model.type === 'rows') return 0;
    if (f === 'off' || f == null) return R.length;
    if (typeof f === 'number') return Math.max(0, Math.min(f, R.length));
    for (var i = 1; i < R.length - 1; i++) if (R[i].n <= R[i - 1].n) return i;   // 자동: 코가 더 늘지 않는 단부터
    return R.length;
  }

  /* 차트 한 장 만들기
     opt: { sym, stroke, label, labelSize, flat, guides, collapse, plus, ink, even } */
  function chart(model, opt) {
    opt = opt || {};
    var S = St.U * (opt.sym || 100) / 100;
    var cfg = {
      S: S, lw: 1.35 * (opt.stroke || 100) / 100 * Math.max(0.8, S / St.U), ink: opt.ink || INK,
      label: opt.label || 'count', labelSize: Math.round(10 * (opt.labelSize || 100) / 100 * 10) / 10,
      guides: opt.guides !== false, collapse: opt.collapse !== false, plus: !!opt.plus,
      gap: 0.34, gapFlat: 0.36, tight: 0.92, even: opt.even != null ? opt.even : 0.55, evenOval: 0.12,
      hilite: '#ffd43b', bandAlpha: 0.3
    };
    var R = model.rounds, parts = [], ff = flatFrom(model, opt);
    if (model.type === 'rows') parts.push(flatChart(model, R, 0, cfg, false));
    else {
      if (ff < R.length) parts.push(flatChart(model, R.slice(ff), ff, cfg, true));
      if (ff > 0 || !R.length) parts.push(ringChart(model, R.slice(0, ff), 0, cfg));
    }
    // 부분(평면, 원형)마다 따로 돌려준다. 화면에서는 위에서 아래로 쌓고, PDF에서는 부분별로 크기를 맞춰 쪽에 담는다
    var w = 0, h = 0, vgap = 1.1 * S, out = [];
    parts.forEach(function (p, i) {
      var pw = p.x1 - p.x0, ph = p.y1 - p.y0, marks = {}, k;
      shift(p.items, -p.x0, -p.y0);
      for (k in p.marks) { var m = clonePath(p.marks[k]); shift([m], -p.x0, -p.y0); marks[k] = m; }
      out.push({ items: p.items, marks: marks, w: Math.ceil(pw), h: Math.ceil(ph),
        hits: p.hits.map(function (ht) { return { x: ht.x - p.x0, y: ht.y - p.y0, r: ht.r }; }) });
      w = Math.max(w, pw);
      h += ph + (i < parts.length - 1 ? vgap : 0);
    });
    return { parts: out, gap: Math.round(vgap), w: Math.ceil(w), h: Math.ceil(h), flatFrom: ff, S: S };
  }

  DM.Layout = { chart: chart, shift: shift, flatFrom: flatFrom, spread: spread, isotonic: isotonic };
})(typeof window !== 'undefined' ? window : globalThis);
