/* 도안지 한 장 꾸미기: 제목, 차트, 메모, 글 도안, 기호 설명, 서명을 위에서 아래로 쌓는다.
   블록 단위로 돌려주므로 PDF에서는 블록을 쪽에 나눠 담는다. */
(function (root) {
  'use strict';
  var DM = root.DM = root.DM || {}, St = DM.Stitch, P = St.P, Path = St.Path;

  var INK = '#1d2321', RULE = '#b9c2be';

  function clone(it) {
    var o = {}, k;
    for (k in it) o[k] = it[k];
    if (o.d) o.d = it.d.slice();
    return o;
  }
  function placed(items, dx, dy) {
    var c = items.map(clone);
    DM.Layout.shift(c, dx, dy);
    return c;
  }

  // 기호 설명 블록
  function legendBlock(model, pat) {
    var kinds = [], names = {}, hasSl = false;
    model.kinds.forEach(function (k) { if (k.m === 'one' && k.b === 'sl') hasSl = true; });
    model.kinds.forEach(function (k) {
      if (k.m === 'skip') return;
      if (k.m === 'join' && hasSl) return;
      var nm = St.name(k, 'ko');
      if (names[nm]) return;
      names[nm] = 1; kinds.push({ k: k, name: nm });
    });
    if (model.start && model.start.kind === 'ring' && model.type === 'round' && model.rounds.length) kinds.unshift({ ring: true, name: '매직링 (원형코)' });
    var colors = model.colors || [];
    if (!kinds.length && !colors.length) return null;

    var S = 14, size = 12, items = [], st = { color: pat.opt.ink || INK, lw: 1.15, plus: !!pat.opt.plus };
    var rows = kinds.map(function (e) {
      var ih = e.ring ? 12 : Math.max(St.height(e.k), 0.55) * S;
      if (!e.ring && e.k.m === 'tch') ih = e.k.n * 0.6 * S;
      return { e: e, name: e.name, h: Math.max(22, ih + 9), ih: ih, tw: DM.measure(e.name, size, 400) };
    });
    colors.forEach(function (c) {
      var nm = c.name + '  ' + DM.Model.rangesText(c.ranges);
      rows.push({ color: c.hex, name: nm, h: 22, tw: DM.measure(nm, size, 400) });
    });
    var cols = rows.length > 7 ? 2 : 1, per = Math.ceil(rows.length / cols), colW = 0;
    rows.forEach(function (r) { colW = Math.max(colW, 44 + r.tw + 8); });
    colW = Math.max(colW, 120);
    var head = 26, y, maxH = 0, i, c;
    for (c = 0; c < cols; c++) {
      y = head;
      for (i = c * per; i < Math.min(rows.length, (c + 1) * per); i++) {
        var r = rows[i], x = c * (colW + 18), cy = y + r.h / 2;
        if (r.color) {
          var sw = new Path();
          sw.M(P(x + 12, cy - 7)).L(P(x + 26, cy - 7)).L(P(x + 26, cy + 7)).L(P(x + 12, cy + 7)).Z();
          items.push({ t: 'p', d: sw.d, f: r.color, s: '#8d9793', w: 0.8 });
          items.push({ t: 't', x: x + 44, y: cy, text: r.name, size: size, weight: 400, fill: INK, align: 'l', base: 'm' });
        } else {
          if (r.e.ring) {
            var sp = new Path(), j, N = 30;
            for (j = 0; j <= N; j++) {
              var th = 1.7 * 2 * Math.PI * j / N, rr = 1 + 5 * j / N, pt = P(x + 19 + rr * Math.cos(th), cy - rr * Math.sin(th));
              if (j === 0) sp.M(pt); else sp.L(pt);
            }
            items.push({ t: 'p', d: sp.d, s: st.color, w: st.lw });
          } else St.icon(items, r.e.k, x + 19, cy + r.ih / 2, S, st);
          items.push({ t: 't', x: x + 44, y: cy, text: r.e.name, size: size, weight: 400, fill: INK, align: 'l', base: 'm' });
        }
        y += r.h;
      }
      maxH = Math.max(maxH, y);
    }
    var w = cols * colW + (cols - 1) * 18;
    items.unshift({ t: 'p', d: ['M', 0, 21, 'L', w, 21], s: RULE, w: 1 });
    items.unshift({ t: 't', x: 0, y: 10, text: '기호 설명', size: 12, weight: 700, fill: INK, align: 'l', base: 'm' });
    return { kind: 'legend', w: w, h: maxH + 2, items: items, gap: 22 };
  }

  function textLines(kind, lines, size, lh, align, weight, gapAfter, font) {
    var w = 0, blocks = [];
    lines.forEach(function (ln) { w = Math.max(w, DM.measure(ln, size, weight, font)); });
    w = Math.ceil(w);
    lines.forEach(function (ln, i) {
      blocks.push({
        kind: kind, w: w, h: lh, gap: i === lines.length - 1 ? gapAfter : 0,
        items: ln ? [{ t: 't', x: align === 'c' ? w / 2 : 0, y: lh / 2, text: ln, size: size, weight: weight || 400, fill: INK, align: align, base: 'm', font: font }] : []
      });
    });
    return blocks;
  }

  // 색 네모와 설명으로 된 범례 (칸 도안용). rows: [{ color, text }]
  function swatchLegend(title, rows) {
    if (!rows.length) return null;
    var size = 12, items = [], w = 0, y = 26;
    rows.forEach(function (r) {
      var cy = y + 11, sw = new Path();
      sw.M(P(4, cy - 7)).L(P(18, cy - 7)).L(P(18, cy + 7)).L(P(4, cy + 7)).Z();
      items.push({ t: 'p', d: sw.d, f: r.color, s: '#8d9793', w: 0.8 });
      items.push({ t: 't', x: 28, y: cy, text: r.text, size: size, weight: 400, fill: INK, align: 'l', base: 'm' });
      w = Math.max(w, 28 + DM.measure(r.text, size, 400) + 6);
      y += 22;
    });
    w = Math.max(Math.ceil(w), 120);
    items.unshift({ t: 'p', d: ['M', 0, 21, 'L', w, 21], s: RULE, w: 1 });
    items.unshift({ t: 't', x: 0, y: 10, text: title, size: 12, weight: 700, fill: INK, align: 'l', base: 'm' });
    return { kind: 'legend', w: w, h: y + 2, items: items, gap: 22 };
  }

  /* build(pat, model, extra) → { w, h, items, hits, marks, blocks, chart }
     pat: { name, notes, opt:{...} }
     extra(칸 도안용): { chart, legend(블록 또는 null), written(줄 배열) } */
  function build(pat, model, extra) {
    extra = extra || {};
    var opt = pat.opt || {}, blocks = [], M = 34;
    var chart = extra.chart || DM.Layout.chart(model, opt);
    var textW = Math.max(360, Math.min(640, chart.w));

    if (pat.name && pat.name.trim()) {
      DM.Draw.wrap(pat.name.trim(), 640, 22, 700, 'title').forEach(function (ln, i, arr) {
        var w = Math.ceil(DM.measure(ln, 22, 700, 'title'));
        blocks.push({ kind: 'title', w: w, h: 30, gap: i === arr.length - 1 ? 14 : 0,
          items: [{ t: 't', x: w / 2, y: 15, text: ln, size: 22, weight: 700, fill: INK, align: 'c', base: 'm', font: 'title' }] });
      });
    }
    if (pat.photo && pat.photo.data && pat.photo.w > 0 && pat.photo.h > 0) {
      // 표지 사진: 제목 바로 아래, 높이 260까지
      var ph = Math.min(260, pat.photo.h), pw = ph * pat.photo.w / pat.photo.h;
      if (pw > 460) { pw = 460; ph = pw * pat.photo.h / pat.photo.w; }
      pw = Math.round(pw); ph = Math.round(ph);
      blocks.push({ kind: 'photo', w: pw, h: ph, gap: 18, items: [{ t: 'i', src: pat.photo.data, x: 0, y: 0, w: pw, h: ph }] });
    }
    // 차트는 부분(평면, 원형)마다 한 블록. 칸 도안은 통째로 한 블록
    var cparts = chart.parts || [{ items: chart.items, hits: chart.hits || [], marks: chart.marks || {}, w: chart.w, h: chart.h }];
    cparts.forEach(function (cp, i) {
      blocks.push({ kind: 'chart', w: cp.w, h: cp.h, gap: i === cparts.length - 1 ? 20 : (chart.gap || 20), items: cp.items, hits: cp.hits, marks: cp.marks });
    });
    if (pat.notes && pat.notes.trim()) {
      var nl = DM.Draw.wrap(pat.notes.trim(), textW, 13, 400);
      blocks = blocks.concat(textLines('note', nl, 13, 21, 'c', 400, 20));
    }
    if (opt.written) {
      var wl = [];
      (extra.written || DM.Model.written(model, opt.lang || 'ko')).forEach(function (ln) {
        DM.Draw.wrap(ln, Math.max(textW, 420), 13, 400).forEach(function (seg, i) { wl.push(i ? '      ' + seg : seg); });
      });
      if (wl.length) {
        blocks.push({ kind: 'head', w: Math.ceil(DM.measure('글 도안', 12, 700)), h: 22, gap: 2,
          items: [{ t: 't', x: 0, y: 11, text: opt.lang === 'en' ? 'Written pattern' : '글 도안', size: 12, weight: 700, fill: INK, align: 'l', base: 'm' }], alignLeftOf: 'written' });
        blocks = blocks.concat(textLines('written', wl, 13, 21, 'l', 400, 20));
      }
    }
    if (opt.legend !== false) {
      var lg = extra.legend !== undefined ? extra.legend : legendBlock(model, pat);
      if (lg) blocks.push(lg);
    }
    if (opt.sign && opt.sign.trim()) {
      var sg = opt.sign.trim(), sw = Math.ceil(DM.measure(sg, 11, 400));
      blocks.push({ kind: 'sign', w: sw, h: 18, gap: 0, items: [{ t: 't', x: sw / 2, y: 9, text: sg, size: 11, weight: 400, fill: '#3d4743', align: 'c', base: 'm' }] });
    }

    var CW = 380, wW = 0;
    blocks.forEach(function (b) { CW = Math.max(CW, b.w); if (b.kind === 'written') wW = b.w; });
    blocks.forEach(function (b) { if (b.alignLeftOf === 'written') b.w = wW; });
    var W = Math.ceil(CW + 2 * M), y = M, items = [], hits = [], marks = {}, k;
    blocks.forEach(function (b, i) {
      b.x = Math.round((W - b.w) / 2); b.y = y;
      items = items.concat(placed(b.items, b.x, b.y));
      if (b.kind === 'chart') {
        (b.hits || []).forEach(function (h) { hits.push({ x: h.x + b.x, y: h.y + b.y, r: h.r }); });
        for (k in b.marks) marks[k] = placed([b.marks[k]], b.x, b.y)[0];
      }
      y += b.h + (i < blocks.length - 1 ? b.gap : 0);
    });
    var H = Math.ceil(y + M);
    // 워터마크: 종이 전체에 옅은 사선 글씨
    if (opt.mark && opt.mark.trim()) {
      var mk = opt.mark.trim(), ms = 26, mw = DM.measure(mk, ms, 700) + 90, yy, xx, row = 0;
      for (yy = 60; yy < H + 40; yy += 130, row++) {
        for (xx = (row % 2 ? -mw / 2 : 0) + 30; xx < W + 40; xx += mw) {
          items.push({ t: 't', x: xx, y: yy, text: mk, size: ms, weight: 700, fill: '#6b7a75', align: 'l', base: 'm', rot: -Math.PI / 7, a: 0.11, wm: 1 });
        }
      }
    }
    return { w: W, h: H, items: items, hits: hits, marks: marks, blocks: blocks, chart: chart, margin: M };
  }

  DM.Sheet = { build: build, placed: placed, clone: clone, swatchLegend: swatchLegend };
})(typeof window !== 'undefined' ? window : globalThis);
