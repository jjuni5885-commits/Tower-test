/* 뜨개 기호: 정의, 이름, 그리기
   모든 기호는 "발(아랫단에 닿는 점)"과 "머리(윗단이 올라서는 점)"로 그린다.
   그래서 원형, 타원, 평면 어디에 놓여도 같은 함수로 그려진다. */
(function (root) {
  'use strict';
  var DM = root.DM = root.DM || {};

  var U = 24;   // 한 코의 기본 폭 (100% 기준 px)

  // h: 높이(U 배수), bars: 기둥에 긋는 빗금 수 (-1 = X 모양, -2 = 기둥 없음)
  var BASE = {
    sc:  { ko: '짧은뜨기',   kt: '짧은뜨기',   sh: '짧',   en: 'sc',    h: 1.0,  bars: -1 },
    hdc: { ko: '긴뜨기',     kt: '긴뜨기',     sh: '긴',   en: 'hdc',   h: 1.45, bars: 0 },
    dc:  { ko: '한길긴뜨기', kt: '한길긴뜨기', sh: '한길', en: 'dc',    h: 2.0,  bars: 1 },
    tr:  { ko: '두길긴뜨기', kt: '두길긴뜨기', sh: '두길', en: 'tr',    h: 2.6,  bars: 2 },
    dtr: { ko: '세길긴뜨기', kt: '세길긴뜨기', sh: '세길', en: 'dtr',   h: 3.2,  bars: 3 },
    ttr: { ko: '네길긴뜨기', kt: '네길긴뜨기', sh: '네길', en: 'trtr',  h: 3.8,  bars: 4 },
    sl:  { ko: '빼뜨기',     kt: '빼뜨기',     sh: '빼',   en: 'sl st', h: 0.55, bars: -2 },
    ch:  { ko: '사슬코',     kt: '사슬',       sh: '사슬', en: 'ch',    h: 0.55, bars: -2 }
  };

  /* kind = { b: 기본 뜨기, m: 방식, n: 가닥 수, loop: 'b'|'f', post: 'f'|'b' }
     m: one(한 코) inc(늘려뜨기) dec(모아뜨기) cl(구슬) pc(팝콘) puff(퍼프)
        skip(건너뛰기) tch(기둥코) picot(피코) rsc(되돌아 짧은뜨기) join(단 잇는 빼뜨기) */
  function mk(b, m, n, extra) {
    var k = { b: b || 'sc', m: m || 'one', n: n || 1 };
    if (extra) for (var x in extra) k[x] = extra[x];
    return k;
  }

  function key(k) {
    var s;
    if (k.m === 'one') s = k.b;
    else if (k.m === 'skip' || k.m === 'join' || k.m === 'rsc' || k.m === 'picot') s = k.m;
    else if (k.m === 'tch') s = 'tch' + k.n;
    else s = k.b + '.' + k.m + k.n;
    if (k.loop) s += '.' + k.loop + 'lo';
    if (k.post) s += '.' + k.post + 'p';
    return s;
  }

  function consumes(k) {
    switch (k.m) {
      case 'one': return k.b === 'ch' ? 0 : 1;
      case 'dec': return k.n;
      case 'tch': return k.cnt ? 1 : 0;        // cnt: 한 코로 세는 기둥코 (한길긴뜨기 단의 사슬 3)
      case 'picot': case 'join': return 0;
      default: return 1;
    }
  }
  function produces(k) {
    switch (k.m) {
      case 'inc': return k.n;
      case 'tch': return k.cnt ? 1 : 0;
      case 'skip': case 'picot': case 'join': return 0;
      default: return 1;
    }
  }
  // 단 높이를 정하는 키 (U 배수). 사슬, 기둥코, 빼뜨기는 단 높이를 정하지 않는다.
  function height(k) {
    var B = BASE[k.b] || BASE.sc;
    switch (k.m) {
      case 'skip': case 'tch': case 'picot': case 'join': return 0;
      case 'one': return (k.b === 'ch' || k.b === 'sl') ? 0 : B.h;
      case 'pc': return B.h + 0.12;
      default: return B.h;
    }
  }
  // 한 칸이 차지하는 폭 (U 배수)
  function width(k) {
    switch (k.m) {
      case 'one': return k.b === 'ch' ? 0.66 : k.b === 'sl' ? 0.6 : 0.86;
      case 'inc': return k.b === 'sc' ? 0.7 : 0.8;
      case 'dec': return 0.98;
      case 'cl': case 'puff': return 1.0;
      case 'pc': return 1.06;
      case 'tch': return 0.62;
      case 'picot': return 0.62;
      case 'join': return 0.5;
      default: return 0.86;
    }
  }

  // 범례, 기호 목록에 쓰는 이름
  function name(k, lang) {
    var B = BASE[k.b] || BASE.sc, s;
    if (lang === 'en') {
      switch (k.m) {
        case 'one': s = B.en; break;
        case 'inc': s = k.n === 2 ? (k.b === 'sc' ? 'inc' : B.en + ' inc') : k.n + ' ' + B.en + ' in next st'; break;
        case 'dec': s = (k.b === 'sc' && k.n === 2) ? 'dec' : B.en + k.n + 'tog'; break;
        case 'cl': s = 'bobble'; break;
        case 'pc': s = 'popcorn'; break;
        case 'puff': s = 'puff'; break;
        case 'skip': s = 'sk'; break;
        case 'tch': s = 'turning ch ' + k.n; break;
        case 'picot': s = 'picot'; break;
        case 'rsc': s = 'rsc'; break;
        case 'join': s = 'sl st'; break;
        default: s = B.en;
      }
      if (k.post) s = (k.post === 'f' ? 'FP' : 'BP') + s;
      if (k.loop) s = (k.loop === 'b' ? 'BLO ' : 'FLO ') + s;
      return s;
    }
    if (lang === 'sh') {
      switch (k.m) {
        case 'one': s = B.sh; break;
        case 'inc': s = (k.b === 'sc' ? '' : B.sh) + (k.b === 'sc' && k.n === 2 ? '' : k.n + '코') + '늘'; break;    // 늘, 3코늘, 한길2코늘
        case 'dec': s = (k.b === 'sc' ? '' : B.sh) + (k.b === 'sc' && k.n === 2 ? '' : k.n + '코') + '줄'; break;
        case 'cl': s = '구슬'; break;
        case 'pc': s = '팝콘'; break;
        case 'puff': s = '퍼프'; break;
        case 'skip': s = '건너'; break;
        case 'tch': s = '기둥' + k.n; break;
        case 'picot': s = '피코'; break;
        case 'rsc': s = '되짧'; break;
        case 'join': s = '빼'; break;
        default: s = B.sh;
      }
      if (k.post) s = (k.post === 'f' ? '앞걸어' : '뒤걸어') + s;      // 다시 붙여 넣어도 읽히게 앞에 붙인다
      if (k.loop) s = (k.loop === 'b' ? '뒤이랑' : '앞이랑') + s;
      return s;
    }
    switch (k.m) {
      case 'one': s = B.ko; break;
      case 'inc': s = B.ko + ' ' + k.n + '코 늘려뜨기'; break;
      case 'dec': s = B.ko + ' ' + k.n + '코 모아뜨기'; break;
      case 'cl': s = B.ko + ' ' + k.n + '코 구슬뜨기'; break;
      case 'pc': s = B.ko + ' ' + k.n + '코 팝콘뜨기'; break;
      case 'puff': s = '퍼프뜨기'; break;
      case 'skip': s = '건너뛰기'; break;
      case 'tch': s = '기둥코 ' + k.n; break;
      case 'picot': s = '피코'; break;
      case 'rsc': s = '되돌아 짧은뜨기'; break;
      case 'join': s = '빼뜨기'; break;
      default: s = B.ko;
    }
    if (k.post) s += (k.post === 'f' ? ' 앞걸어뜨기' : ' 뒤걸어뜨기');
    if (k.loop) s += (k.loop === 'b' ? ' 이랑뜨기(뒤)' : ' 이랑뜨기(앞)');
    return s;
  }
  // 글 도안에 쓰는 이름 (사슬코 → 사슬)
  function textName(k, lang) {
    if (lang === 'ko' && k.m === 'one' && k.b === 'ch' && !k.loop) return '사슬';
    return name(k, lang);
  }

  // ── 벡터 도우미 ──
  function P(x, y) { return { x: x, y: y }; }
  function add(a, b) { return P(a.x + b.x, a.y + b.y); }
  function sub(a, b) { return P(a.x - b.x, a.y - b.y); }
  function mul(a, s) { return P(a.x * s, a.y * s); }
  function lerp(a, b, t) { return P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t); }
  function unit(a) { var l = Math.hypot(a.x, a.y) || 1; return P(a.x / l, a.y / l); }
  function right(u) { return P(-u.y, u.x); }           // u가 위쪽일 때 화면 오른쪽
  function mean(ps) { var x = 0, y = 0; ps.forEach(function (p) { x += p.x; y += p.y; }); return P(x / ps.length, y / ps.length); }
  function r2(v) { return Math.round(v * 100) / 100; }

  function Path() { this.d = []; }
  Path.prototype.M = function (p) { this.d.push('M', r2(p.x), r2(p.y)); return this; };
  Path.prototype.L = function (p) { this.d.push('L', r2(p.x), r2(p.y)); return this; };
  Path.prototype.Q = function (c, p) { this.d.push('Q', r2(c.x), r2(c.y), r2(p.x), r2(p.y)); return this; };
  Path.prototype.C = function (a, b, p) { this.d.push('C', r2(a.x), r2(a.y), r2(b.x), r2(b.y), r2(p.x), r2(p.y)); return this; };
  Path.prototype.Z = function () { this.d.push('Z'); return this; };
  Path.prototype.line = function (a, b) { return this.M(a).L(b); };
  Path.prototype.ellipse = function (c, ax, ay) {     // ax, ay: 반축 벡터
    var k = 0.5523, p0 = add(c, ax), p1 = add(c, ay), p2 = sub(c, ax), p3 = sub(c, ay);
    return this.M(p0)
      .C(add(p0, mul(ay, k)), add(p1, mul(ax, k)), p1)
      .C(sub(p1, mul(ax, k)), add(p2, mul(ay, k)), p2)
      .C(sub(p2, mul(ay, k)), sub(p3, mul(ax, k)), p3)
      .C(add(p3, mul(ax, k)), sub(p0, mul(ay, k)), p0).Z();
  };
  Path.prototype.empty = function () { return this.d.length === 0; };

  // 기둥 위 빗금
  function slashes(sp, a, b, n, S) {
    if (n <= 0) return;
    var u = unit(sub(b, a)), r = right(u), i, t;
    for (i = 0; i < n; i++) {
      t = n === 1 ? 0.5 : 0.3 + 0.4 * i / (n - 1);
      var c = lerp(a, b, t);
      sp.line(sub(c, add(mul(r, 0.17 * S), mul(u, 0.075 * S))), add(c, add(mul(r, 0.17 * S), mul(u, 0.075 * S))));
    }
  }
  // 기둥 하나 (긴뜨기류): 발 a → 머리 b
  function leg(sp, a, b, base, S, bar) {
    var u = unit(sub(b, a)), r = right(u), n = BASE[base].bars;
    sp.line(a, b);
    if (bar) sp.line(sub(b, mul(r, 0.27 * S)), add(b, mul(r, 0.27 * S)));
    slashes(sp, a, b, n, S);
  }
  function crossX(sp, c, up, S, plus) {
    var rt = right(up), a = 0.25 * S;
    if (plus) {
      a = 0.3 * S;
      sp.line(sub(c, mul(rt, a)), add(c, mul(rt, a)));
      sp.line(sub(c, mul(up, a)), add(c, mul(up, a)));
    } else {
      sp.line(sub(sub(c, mul(rt, a)), mul(up, a)), add(add(c, mul(rt, a)), mul(up, a)));
      sp.line(add(sub(c, mul(rt, a)), mul(up, a)), sub(add(c, mul(rt, a)), mul(up, a)));
    }
  }
  // 여러 가닥을 가로지르는 한 줄 (∀, A 모양의 가로줄)
  function crossbar(sp, ms, rt, S) {
    var a = ms[0], b = ms[ms.length - 1], d = sub(b, a), l = Math.hypot(d.x, d.y), dir;
    if (l < 0.08 * S) { dir = rt; } else { dir = P(d.x / l, d.y / l); }
    var ext = Math.max(0.08 * S, (0.36 * S - l) / 2);
    sp.line(sub(a, mul(dir, ext)), add(b, mul(dir, ext)));
  }

  /* 기호 하나 그리기
     out: 그리기 목록, k: kind
     g: { tops:[점], feet:[점], ups:[단위벡터], S: 크기(px), spread: 모아뜨기 발 사이 거리, hRow: 단 높이 }
     st: { color, lw, plus: 짧은뜨기를 + 로 } */
  function draw(out, k, g, st) {
    var S = g.S, sp = new Path(), fp = new Path();
    var up = g.ups[0], rt = right(up), T = g.tops[0], F = g.feet[0];
    var n = Math.max(1, k.n || 1), i, ms;

    switch (k.m) {
      case 'skip': return;
      case 'one':
      case 'rsc':
        if (k.b === 'ch' && k.m === 'one') {
          sp.ellipse(sub(T, mul(up, 0.17 * S)), mul(rt, 0.3 * S), mul(up, 0.135 * S));
        } else if (k.b === 'sl' && k.m === 'one') {
          fp.ellipse(add(F, mul(up, 0.2 * S)), mul(rt, 0.115 * S), mul(up, 0.115 * S));
        } else if (k.b === 'sc' || k.m === 'rsc') {
          var c = lerp(F, T, 0.5);
          crossX(sp, c, up, S, st.plus);
          if (k.m === 'rsc') {
            sp.M(add(c, add(mul(rt, -0.24 * S), mul(up, 0.44 * S))))
              .Q(add(c, add(mul(rt, -0.12 * S), mul(up, 0.58 * S))), add(c, mul(up, 0.44 * S)))
              .Q(add(c, add(mul(rt, 0.12 * S), mul(up, 0.3 * S))), add(c, add(mul(rt, 0.24 * S), mul(up, 0.44 * S))));
          }
        } else {
          leg(sp, F, T, k.b, S, true);
        }
        break;
      case 'join':
        fp.ellipse(add(F, mul(up, 0.2 * S)), mul(rt, 0.115 * S), mul(up, 0.115 * S));
        break;
      case 'inc': {
        var A0 = mean(g.feet);
        if (k.b === 'sc') {
          // ∀ 모양: 가닥은 단 높이의 가운데 70%만 쓴다 (X와 크기를 맞추려고)
          ms = [];
          for (i = 0; i < g.tops.length; i++) {
            var a1 = lerp(A0, g.tops[i], 0.16), b1 = lerp(A0, g.tops[i], 0.86);
            sp.line(a1, b1); ms.push(lerp(a1, b1, 0.52));
          }
          crossbar(sp, ms, rt, S);
        } else {
          for (i = 0; i < g.tops.length; i++) leg(sp, A0, g.tops[i], k.b, S, true);
        }
        break;
      }
      case 'dec': {
        var d = Math.max(0.5 * S, Math.min(g.spread || 0.8 * S, 0.95 * S)), feet = [];
        for (i = 0; i < n; i++) feet.push(add(F, mul(rt, (i - (n - 1) / 2) * d)));
        if (k.b === 'sc') {
          ms = [];
          for (i = 0; i < n; i++) {
            var a2 = lerp(feet[i], T, 0.14), b2 = lerp(feet[i], T, 0.84);
            sp.line(a2, b2); ms.push(lerp(a2, b2, 0.44));
          }
          crossbar(sp, ms, rt, S);
        } else {
          for (i = 0; i < n; i++) { sp.line(feet[i], T); slashes(sp, feet[i], T, BASE[k.b].bars, S); }
          sp.line(sub(T, mul(rt, 0.27 * S)), add(T, mul(rt, 0.27 * S)));
        }
        break;
      }
      case 'cl': case 'pc': case 'puff': {
        var top = k.m === 'pc' ? sub(T, mul(up, 0.16 * S)) : T, bars = k.m === 'puff' ? 0 : Math.max(0, BASE[k.b].bars);
        for (i = 0; i < n; i++) {
          var off = (i - (n - 1) / 2) * (n > 3 ? 0.3 : 0.42) * S, mid = add(lerp(F, top, 0.5), mul(rt, off));
          var ctrl = add(lerp(F, top, 0.5), mul(rt, off * 2));
          sp.M(F).Q(ctrl, top);
          if (bars > 0) {
            var u2 = unit(sub(top, F)), r2v = right(u2);
            sp.line(sub(mid, add(mul(r2v, 0.1 * S), mul(u2, 0.05 * S))), add(mid, add(mul(r2v, 0.1 * S), mul(u2, 0.05 * S))));
          }
        }
        if (k.m === 'pc') sp.ellipse(sub(T, mul(up, 0.06 * S)), mul(rt, 0.22 * S), mul(up, 0.1 * S));
        else sp.line(sub(top, mul(rt, 0.27 * S)), add(top, mul(rt, 0.27 * S)));
        break;
      }
      case 'tch':
        for (i = 0; i < n; i++) sp.ellipse(add(F, mul(up, (i + 0.5) * 0.6 * S)), mul(up, 0.27 * S), mul(rt, 0.125 * S));
        break;
      case 'picot': {
        var b0 = sub(T, mul(up, 0.2 * S));
        sp.M(b0).C(add(b0, add(mul(rt, -0.34 * S), mul(up, 0.5 * S))), add(b0, add(mul(rt, 0.34 * S), mul(up, 0.5 * S))), b0);
        fp.ellipse(b0, mul(rt, 0.07 * S), mul(up, 0.07 * S));
        break;
      }
    }
    // 이랑뜨기: 발 아래 곡선 (뒤 ⌣, 앞 ⌢)
    if (k.loop) {
      var fc = k.m === 'inc' ? mean(g.feet) : F;
      if (k.loop === 'b') sp.M(add(fc, mul(rt, -0.27 * S))).Q(sub(fc, mul(up, 0.2 * S)), add(fc, mul(rt, 0.27 * S)));
      else sp.M(add(fc, add(mul(rt, -0.27 * S), mul(up, -0.13 * S)))).Q(add(fc, mul(up, 0.08 * S)), add(fc, add(mul(rt, 0.27 * S), mul(up, -0.13 * S))));
    }
    // 걸어뜨기: 발끝 갈고리 (앞 = 왼쪽, 뒤 = 오른쪽)
    if (k.post) {
      var sg = k.post === 'f' ? -1 : 1, f0 = k.m === 'inc' ? mean(g.feet) : F;
      sp.M(f0).Q(sub(f0, mul(up, 0.2 * S)), add(sub(f0, mul(up, 0.2 * S)), mul(rt, sg * 0.2 * S)));
    }
    if (!sp.empty()) out.push({ t: 'p', d: sp.d, s: st.color, w: st.lw });
    if (!fp.empty()) out.push({ t: 'p', d: fp.d, f: st.color });
  }

  // 범례, 기호 목록용 아이콘: 발 가운데가 (x, y), 위쪽으로 그린다. 높이(px)를 돌려준다.
  function icon(out, k, x, y, S, st) {
    var B = BASE[k.b] || BASE.sc, h = Math.max(height(k), 0.55) * S, up = P(0, -1), g, i, n = k.n || 1;
    if (k.m === 'tch') h = n * 0.6 * S;
    if (k.m === 'picot') h = 0.5 * S;
    g = { S: S, tops: [], feet: [], ups: [], spread: 0.7 * S };
    if (k.m === 'inc') {
      for (i = 0; i < n; i++) {
        var dx = (i - (n - 1) / 2) * (B.bars === -1 ? 0.62 : 0.7) * S;
        g.tops.push(P(x + dx, y - h)); g.feet.push(P(x + dx * 0.02, y)); g.ups.push(up);
      }
    } else {
      g.tops.push(P(x, y - h)); g.feet.push(P(x, y)); g.ups.push(up);
    }
    if (k.m === 'one' && k.b === 'ch') { g.tops[0] = P(x, y - 0.42 * S); h = 0.55 * S; }
    if (k.m === 'picot') { g.tops[0] = P(x, y - 0.1 * S); h = 0.6 * S; }
    draw(out, k, g, st);
    return h;
  }

  DM.Stitch = {
    U: U, BASE: BASE, mk: mk, key: key, consumes: consumes, produces: produces,
    height: height, width: width, name: name, textName: textName,
    draw: draw, icon: icon, Path: Path, P: P, right: right
  };
})(typeof window !== 'undefined' ? window : globalThis);
