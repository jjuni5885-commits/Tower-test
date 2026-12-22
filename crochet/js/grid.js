/* 칸 도안: 배색 도안과 방안뜨기
   칸은 위에서 아래로 저장하고, 단 번호는 아래에서 위로 센다(1단이 맨 아래).
   방안뜨기는 왕복뜨기 글 도안으로도 풀어 기호 그림을 그릴 수 있다. */
(function (root) {
  'use strict';
  var DM = root.DM = root.DM || {}, St = DM.Stitch, P = St.P, Path = St.Path;
  var CH = '0123456789abcdefghijklmnopqrstuvwxyz', MAXC = 12, INK = '#1d2321';

  function make(w, h, pal) {
    return { w: w, h: h, cells: new Array(w * h + 1).join('0'), pal: pal || ['#ffffff', '#d9483b'], dir: 'rows' };
  }
  function normalize(g) {
    var w = Math.max(2, Math.min(150, g.w | 0)), h = Math.max(2, Math.min(150, g.h | 0));
    var pal = (Array.isArray(g.pal) ? g.pal : []).filter(function (c) { return /^#[0-9a-f]{6}$/i.test(c); }).slice(0, MAXC);
    if (pal.length < 2) pal = ['#ffffff', '#d9483b'];
    var cells = String(g.cells || ''), out = '', i;
    for (i = 0; i < w * h; i++) { var v = CH.indexOf(cells[i]); out += CH[v >= 0 && v < pal.length ? v : 0]; }
    return { w: w, h: h, cells: out, pal: pal, dir: g.dir === 'tube' ? 'tube' : 'rows' };
  }
  function at(g, x, y) { return CH.indexOf(g.cells[y * g.w + x]); }
  function withCells(g, arr) { return { w: g.w, h: g.h, cells: arr.join(''), pal: g.pal.slice(), dir: g.dir }; }

  // 크기 바꾸기: 아래 오른쪽(1단 첫 코)을 기준으로 유지한다
  function resize(g, w, h) {
    var out = [], x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var sx = x - (w - g.w), sy = y - (h - g.h);
      out.push(sx >= 0 && sy >= 0 && sx < g.w && sy < g.h ? g.cells[sy * g.w + sx] : '0');
    }
    return { w: w, h: h, cells: out.join(''), pal: g.pal.slice(), dir: g.dir };
  }
  function flip(g, horizontal) {
    var out = [], x, y;
    for (y = 0; y < g.h; y++) for (x = 0; x < g.w; x++) out.push(g.cells[(horizontal ? y : g.h - 1 - y) * g.w + (horizontal ? g.w - 1 - x : x)]);
    return withCells(g, out);
  }
  function paint(g, pts, c) {            // pts: [[x,y],...]
    var arr = g.cells.split(''), ch = CH[c], changed = false;
    pts.forEach(function (p) {
      if (p[0] < 0 || p[1] < 0 || p[0] >= g.w || p[1] >= g.h) return;
      var i = p[1] * g.w + p[0];
      if (arr[i] !== ch) { arr[i] = ch; changed = true; }
    });
    return changed ? withCells(g, arr) : g;
  }
  function fill(g, x, y, c) {
    if (x < 0 || y < 0 || x >= g.w || y >= g.h) return g;
    var arr = g.cells.split(''), from = arr[y * g.w + x], to = CH[c];
    if (from === to) return g;
    var stack = [[x, y]];
    while (stack.length) {
      var p = stack.pop(), px = p[0], py = p[1];
      if (px < 0 || py < 0 || px >= g.w || py >= g.h || arr[py * g.w + px] !== from) continue;
      arr[py * g.w + px] = to;
      stack.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]);
    }
    return withCells(g, arr);
  }
  // 두 칸 사이를 잇는 칸들 (빠르게 그어도 끊기지 않게)
  function lineCells(x0, y0, x1, y1) {
    var out = [], dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
    for (;;) {
      out.push([x0, y0]);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
    return out;
  }
  function counts(g) {
    var n = g.pal.map(function () { return 0; });
    for (var i = 0; i < g.cells.length; i++) n[CH.indexOf(g.cells[i])]++;
    return n;
  }

  // 색 이름: 가장 가까운 이름을 붙인다
  var NAMED = [['흰색', '#ffffff'], ['아이보리', '#f0e6cf'], ['베이지', '#dcc8a6'], ['연노랑', '#f6e089'], ['노랑', '#f0c233'], ['주황', '#ee8a2b'],
    ['빨강', '#d9483b'], ['진빨강', '#a82a22'], ['분홍', '#ee8eb0'], ['연분홍', '#f8c6d6'], ['자주', '#a8326e'], ['보라', '#7d55c7'], ['연보라', '#c3aee8'],
    ['남색', '#2b3f8c'], ['파랑', '#2f6fd0'], ['하늘', '#77bde8'], ['청록', '#1f8f8a'], ['민트', '#8fd6c1'], ['초록', '#3f9a52'], ['진초록', '#22663a'], ['연두', '#a5cc55'],
    ['카키', '#7b7f45'], ['갈색', '#8a5a3c'], ['밤색', '#6b4226'], ['연갈색', '#b98d68'], ['살구', '#f5c3a0'], ['회색', '#9aa1a6'], ['진회색', '#5b6166'], ['검정', '#262626']];
  function rgb(hex) { return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]; }
  function hex(r, g, b) { return '#' + [r, g, b].map(function (v) { return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }).join(''); }
  function colorName(h) {
    var c = rgb(h), best = null, bd = 1e9;
    NAMED.forEach(function (n) { var d = rgb(n[1]), e = (c[0] - d[0]) * (c[0] - d[0]) * 0.3 + (c[1] - d[1]) * (c[1] - d[1]) * 0.59 + (c[2] - d[2]) * (c[2] - d[2]) * 0.11; if (e < bd) { bd = e; best = n[0]; } });
    return best;
  }
  // 겹치는 이름에는 번호를 붙인다 (빨강, 빨강 2)
  function names(g, filet) {
    if (filet) return ['비움', '채움'];
    var seen = {}, out = [];
    g.pal.forEach(function (h) { var n = colorName(h); seen[n] = (seen[n] || 0) + 1; out.push(seen[n] > 1 ? n + ' ' + seen[n] : n); });
    return out;
  }
  function lum(h) { var c = rgb(h); return (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255; }

  /* 칸 그림. 번호는 뜨는 방향을 따른다: 1단은 오른쪽에서 시작, 왕복이면 짝수 단은 왼쪽에서 시작 */
  function chart(g, opt, filet) {
    var c = Math.round(16 * (opt.sym || 100) / 100), w = g.w * c, h = g.h * c, ls = Math.max(8, Math.round(9 * (opt.labelSize || 100) / 100));
    var padL = 26, padR = 26, padB = 18, items = [], x, y, k;
    var pal = filet ? ['#ffffff', opt.ink || INK] : g.pal;
    // 칸: 같은 색이 이어지면 한 덩이로
    var paths = pal.map(function () { return new Path(); });
    for (y = 0; y < g.h; y++) {
      x = 0;
      while (x < g.w) {
        var v = at(g, x, y), x2 = x;
        if (filet && v > 1) v = 1;
        while (x2 + 1 < g.w && (filet ? Math.min(1, at(g, x2 + 1, y)) : at(g, x2 + 1, y)) === v) x2++;
        var p = paths[v] || paths[0];
        p.M(P(padL + x * c, y * c)).L(P(padL + (x2 + 1) * c, y * c)).L(P(padL + (x2 + 1) * c, (y + 1) * c)).L(P(padL + x * c, (y + 1) * c)).Z();
        x = x2 + 1;
      }
    }
    paths.forEach(function (p, i) { if (!p.empty()) items.push({ t: 'p', d: p.d, f: pal[i] }); });
    // 줄: 가는 줄, 5칸마다 굵은 줄 (오른쪽 아래에서부터 센다)
    var thin = new Path(), bold = new Path();
    for (k = 0; k <= g.w; k++) { var lx = padL + (g.w - k) * c; ((k % 5 === 0) ? bold : thin).M(P(lx, 0)).L(P(lx, h)); }
    for (k = 0; k <= g.h; k++) { var ly = (g.h - k) * c; ((k % 5 === 0) ? bold : thin).M(P(padL, ly)).L(P(padL + w, ly)); }
    items.push({ t: 'p', d: thin.d, s: '#aab4af', w: 0.6 });
    if (!bold.empty()) items.push({ t: 'p', d: bold.d, s: '#4b5753', w: 1.1 });
    var bx = new Path();
    bx.M(P(padL, 0)).L(P(padL + w, 0)).L(P(padL + w, h)).L(P(padL, h)).Z();
    items.push({ t: 'p', d: bx.d, s: opt.ink || INK, w: 1.4 });
    // 번호
    if (opt.label !== 'none') {
      var stepR = g.h > 40 ? 5 : g.h > 20 ? 2 : 1;
      for (k = 1; k <= g.h; k++) {
        if (k !== 1 && k % stepR !== 0 && !(stepR === 2 && k % 2 === 1 && g.dir === 'rows' && g.h <= 40)) continue;
        var ry = (g.h - k + 0.5) * c, left = g.dir === 'rows' && k % 2 === 0;
        items.push({ t: 't', x: left ? padL - 5 : padL + w + 5, y: ry, text: String(k), size: ls, weight: 600, fill: '#2c3632', align: left ? 'r' : 'l', base: 'm' });
      }
      for (k = 1; k <= g.w; k++) {
        if (k !== 1 && k % 5 !== 0) continue;
        items.push({ t: 't', x: padL + (g.w - k + 0.5) * c, y: h + 10, text: String(k), size: ls, weight: 600, fill: '#2c3632', align: 'c', base: 'm' });
      }
    }
    return { items: items, hits: [], marks: {}, w: padL + w + padR, h: h + padB, cell: c, ox: padL, oy: 0, grid: true };
  }

  // 단 r(1부터)의 칸을 뜨는 순서대로
  function rowInOrder(g, r) {
    var y = g.h - r, ltr = g.dir === 'rows' && r % 2 === 0, out = [], x;
    for (x = 0; x < g.w; x++) out.push(at(g, ltr ? x : g.w - 1 - x, y));
    return { cells: out, ltr: ltr };
  }
  function runs(cells) {
    var out = [], i = 0;
    while (i < cells.length) { var j = i; while (j + 1 < cells.length && cells[j + 1] === cells[i]) j++; out.push([cells[i], j - i + 1]); i = j + 1; }
    return out;
  }
  // 배색 글 도안: "1단 ←: 흰색 5, 빨강 3, 흰색 5"
  function written(g, lang) {
    var nm = names(g), out = [], en = lang === 'en';
    for (var r = 1; r <= g.h; r++) {
      var ro = rowInOrder(g, r);
      out.push((en ? 'Row ' + r : r + '단') + ' ' + (ro.ltr ? '→' : '←') + ': ' +
        runs(ro.cells).map(function (u) { return nm[u[0]] + ' ' + u[1]; }).join(', '));
    }
    return out;
  }
  /* 방안뜨기 → 왕복뜨기 글 도안. 칸 하나는 3코 폭:
     채운 칸 = 한길긴뜨기 3, 빈 칸 = 사슬 2(2코 건너뜀) + 한길긴뜨기 1. 단 첫머리 기둥코 3이 첫 한길긴뜨기 */
  function filetText(g) {
    var lines = ['사슬 ' + (g.w * 3 + 1)];
    for (var r = 1; r <= g.h; r++) {
      var ro = rowInOrder({ w: g.w, h: g.h, cells: g.cells, pal: g.pal, dir: 'rows' }, r), parts = ['기둥코 3'];
      runs(ro.cells.map(function (v) { return v ? 1 : 0; })).forEach(function (u) {
        if (u[0]) parts.push('한길긴뜨기 ' + (u[1] * 3));
        else parts.push(u[1] > 1 ? '(사슬 2, 건너뛰기 2, 한길긴뜨기)*' + u[1] : '사슬 2, 건너뛰기 2, 한길긴뜨기');
      });
      lines.push(parts.join(', '));
    }
    return lines.join('\n');
  }

  // ── 사진 → 배색 도안 (중앙값 자르기로 색 줄이기) ──
  function quantize(px, n) {      // px: [[r,g,b],...]
    var boxes = [px.slice()];
    while (boxes.length < n) {
      var bi = -1, br = -1, bc = 0;
      boxes.forEach(function (b, i) {
        if (b.length < 2) return;
        for (var c = 0; c < 3; c++) {
          var mn = 255, mx = 0;
          for (var k = 0; k < b.length; k++) { if (b[k][c] < mn) mn = b[k][c]; if (b[k][c] > mx) mx = b[k][c]; }
          var score = (mx - mn) * Math.sqrt(b.length);
          if (score > br) { br = score; bi = i; bc = c; }
        }
      });
      if (bi < 0 || br <= 0) break;
      var box = boxes[bi].sort(function (a, b) { return a[bc] - b[bc]; }), mid = box.length >> 1;
      boxes.splice(bi, 1, box.slice(0, mid), box.slice(mid));
    }
    return boxes.filter(function (b) { return b.length; }).map(function (b) {
      var s = [0, 0, 0];
      b.forEach(function (p) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; });
      return [s[0] / b.length, s[1] / b.length, s[2] / b.length];
    });
  }
  // data: RGBA 배열(w*h*4) → 칸 도안. 가장 많이 쓰인 색을 바탕(0번)으로 둔다
  function fromPixels(data, w, h, n) {
    var px = [], i;
    for (i = 0; i < w * h; i++) {
      var a = data[i * 4 + 3] / 255;
      px.push([data[i * 4] * a + 255 * (1 - a), data[i * 4 + 1] * a + 255 * (1 - a), data[i * 4 + 2] * a + 255 * (1 - a)]);
    }
    var pal = quantize(px, Math.max(2, Math.min(MAXC, n))), idx = [], cnt = pal.map(function () { return 0; });
    px.forEach(function (p) {
      var best = 0, bd = 1e12;
      pal.forEach(function (c, k) { var d = (p[0] - c[0]) * (p[0] - c[0]) * 0.3 + (p[1] - c[1]) * (p[1] - c[1]) * 0.59 + (p[2] - c[2]) * (p[2] - c[2]) * 0.11; if (d < bd) { bd = d; best = k; } });
      idx.push(best); cnt[best]++;
    });
    var order = pal.map(function (_, k) { return k; }).sort(function (a, b) { return cnt[b] - cnt[a]; }), map = [];
    order.forEach(function (o, k) { map[o] = k; });
    return { w: w, h: h, dir: 'rows', pal: order.map(function (o) { return hex(pal[o][0], pal[o][1], pal[o][2]); }),
      cells: idx.map(function (v) { return CH[map[v]]; }).join('') };
  }

  // 예시용 하트
  function heart(filet) {
    var rows = ['.............', '..XXX...XXX..', '.XXXXX.XXXXX.', '.XXXXXXXXXXX.', '.XXXXXXXXXXX.', '.XXXXXXXXXXX.', '..XXXXXXXXX..', '...XXXXXXX...', '....XXXXX....', '.....XXX.....', '......X......', '.............'];
    var g = make(13, rows.length, filet ? ['#ffffff', '#262626'] : ['#f0e6cf', '#d9483b']);
    g.cells = rows.join('').replace(/\./g, '0').replace(/X/g, '1');
    return g;
  }

  DM.Grid = { CH: CH, MAXC: MAXC, make: make, normalize: normalize, at: at, resize: resize, flip: flip, paint: paint, fill: fill, lineCells: lineCells,
    counts: counts, names: names, colorName: colorName, lum: lum, chart: chart, written: written, filetText: filetText, fromPixels: fromPixels, heart: heart };
})(typeof window !== 'undefined' ? window : globalThis);
