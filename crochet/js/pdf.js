/* PDF 만들기
   블록(제목, 차트, 메모 등)을 A4 쪽에 나눠 담고, 쪽마다 고해상도 그림으로 넣는다.
   한글 글꼴을 PDF에 심지 않아도 화면과 똑같이 나오고, 300dpi라 인쇄해도 선이 또렷하다. */
(function (root) {
  'use strict';
  var DM = root.DM = root.DM || {};

  var PW = 595.28, PH = 841.89, MARGIN = 42, PT = 0.75;   // A4(pt), 여백, 화면 1px = 0.75pt

  /* 여러 도안의 블록을 쪽에 배치한다.
     sheets: [DM.Sheet.build 결과] → pages: [[{ b: 블록, x, y, k }]] (단위 pt) */
  function paginate(sheets, shrink) {
    var pages = [[]], y = MARGIN, cw = PW - 2 * MARGIN, chMax = PH - 2 * MARGIN - 14, g = shrink || 1;
    function newPage() { pages.push([]); y = MARGIN; }
    function scaleOf(b) {
      var k = Math.min(PT * g, cw / b.w);
      if (b.h * k > chMax) k = chMax / b.h;
      return k;
    }
    sheets.forEach(function (sh, si) {
      var bl = sh.blocks;
      if (si > 0 && y > MARGIN) {
        // 다음 도안의 제목과 차트가 남은 자리에 들어가면 이어 담고, 아니면 새 쪽
        var need = 0;
        for (var j = 0; j < bl.length; j++) { need += bl[j].h * scaleOf(bl[j]) + bl[j].gap * PT; if (bl[j].kind === 'chart') break; }
        if (y + 26 + need > PH - MARGIN) newPage(); else y += 26;
      }
      bl.forEach(function (b, i) {
        var k = scaleOf(b), h = b.h * k, keep = h;
        // 제목은 차트와, 소제목은 첫 줄과 떨어지지 않게
        if ((b.kind === 'title' || b.kind === 'head') && bl[i + 1]) {
          var nx = bl[i + 1], t = i + 1;
          keep += b.gap * PT;
          while (nx && nx.kind === 'title') { keep += nx.h * scaleOf(nx) + nx.gap * PT; nx = bl[++t]; }
          if (nx) keep += nx.h * scaleOf(nx);
        }
        if (y > MARGIN && y + keep > PH - MARGIN) newPage();
        pages[pages.length - 1].push({ b: b, x: MARGIN + (cw - b.w * k) / 2, y: y, k: k });
        y += h + b.gap * PT * g;
      });
    });
    pages.lastY = y;
    return pages;
  }
  // 마지막 쪽에 조금만 넘어가면(기호 설명 몇 줄 등) 전체를 살짝 줄여 한 쪽을 아낀다
  function layoutPages(sheets) {
    var pages = paginate(sheets, 1), tries = [0.94, 0.88, 0.82];
    if (pages.length > 1 && pages.lastY - MARGIN < 0.24 * (PH - 2 * MARGIN)) {
      for (var i = 0; i < tries.length; i++) {
        var p2 = paginate(sheets, tries[i]);
        if (p2.length < pages.length) return p2;
      }
    }
    return pages;
  }

  function latin(s) { var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; }
  function utf16hex(s) {
    var h = 'FEFF';
    for (var i = 0; i < s.length; i++) h += ('000' + s.charCodeAt(i).toString(16)).slice(-4).toUpperCase();
    return '<' + h + '>';
  }

  /* 쪽 그림(JPEG)들을 PDF 파일로 묶는다. images: [{ data: Uint8Array, w, h }] */
  function assemble(images, title) {
    var parts = [], offsets = [], pos = 0, n = images.length, objCount = 2 + n * 3 + 1;
    function put(x) { var a = typeof x === 'string' ? latin(x) : x; parts.push(a); pos += a.length; }
    function obj(id, body) { offsets[id] = pos; put(id + ' 0 obj\n' + body + '\nendobj\n'); }
    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    var kids = [];
    for (var i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
    obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>');
    images.forEach(function (im, i) {
      var pid = 3 + i * 3, cid = pid + 1, iid = pid + 2;
      var content = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q';
      obj(pid, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 ' + iid + ' 0 R >> >> /Contents ' + cid + ' 0 R >>');
      obj(cid, '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
      offsets[iid] = pos;
      put(iid + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.data.length + ' >>\nstream\n');
      put(im.data);
      put('\nendstream\nendobj\n');
    });
    var infoId = objCount;
    obj(infoId, '<< /Title ' + utf16hex(title || '') + ' /Producer (crochet chart maker) >>');
    var xref = pos, x = 'xref\n0 ' + (objCount + 1) + '\n0000000000 65535 f \n';
    for (var id = 1; id <= objCount; id++) x += ('0000000000' + offsets[id]).slice(-10) + ' 00000 n \n';
    put(x + 'trailer\n<< /Size ' + (objCount + 1) + ' /Root 1 0 R /Info ' + infoId + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }

  function canvasToJpeg(cv, q) {
    return new Promise(function (res, rej) {
      cv.toBlob(function (b) {
        if (!b) { rej(new Error('toBlob')); return; }
        b.arrayBuffer().then(function (ab) { res(new Uint8Array(ab)); }, rej);
      }, 'image/jpeg', q);
    });
  }

  /* sheets → PDF Blob. opt: { title, mark, dpi } */
  function make(sheets, opt) {
    opt = opt || {};
    var pages = layoutPages(sheets), dpis = [opt.dpi || 300, 200, 144], images = [];
    function renderPage(pg, idx, dpi) {
      var S = dpi / 72, cv = document.createElement('canvas');
      cv.width = Math.round(PW * S); cv.height = Math.round(PH * S);
      var ctx = cv.getContext('2d');
      if (!ctx) throw new Error('canvas');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
      pg.forEach(function (pl) {
        ctx.save();
        ctx.translate(pl.x * S, pl.y * S); ctx.scale(pl.k * S, pl.k * S);
        DM.Draw.toCanvas(ctx, pl.b.items);
        ctx.restore();
      });
      ctx.save(); ctx.scale(S, S);
      var extra = [];
      if (opt.mark) {
        var ms = 30, mw = DM.measure(opt.mark, ms, 700) + 110, yy, xx, row = 0;
        for (yy = 90; yy < PH + 40; yy += 150, row++) for (xx = (row % 2 ? -mw / 2 : 0) + 20; xx < PW + 40; xx += mw)
          extra.push({ t: 't', x: xx, y: yy, text: opt.mark, size: ms, weight: 700, fill: '#6b7a75', align: 'l', base: 'm', rot: -Math.PI / 7, a: 0.11 });
      }
      if (pages.length > 1) extra.push({ t: 't', x: PW / 2, y: PH - 22, text: (idx + 1) + ' / ' + pages.length, size: 9, weight: 400, fill: '#3d4743', align: 'c', base: 'm' });
      DM.Draw.toCanvas(ctx, extra);
      ctx.restore();
      return canvasToJpeg(cv, 0.93).then(function (data) {
        var out = { data: data, w: cv.width, h: cv.height };
        cv.width = cv.height = 0;   // 메모리 바로 돌려주기
        return out;
      });
    }
    function attempt(di) {
      images = [];
      var chain = Promise.resolve();
      pages.forEach(function (pg, idx) {
        chain = chain.then(function () { return renderPage(pg, idx, dpis[di]); }).then(function (im) { images.push(im); });
      });
      return chain.then(function () { return assemble(images, opt.title); }, function (e) {
        if (di + 1 < dpis.length) return attempt(di + 1);    // 기기 메모리가 모자라면 해상도를 낮춰 다시
        throw e;
      });
    }
    return attempt(0).then(function (blob) { return { blob: blob, pages: pages.length }; });
  }

  DM.Pdf = { make: make, paginate: paginate, layoutPages: layoutPages, assemble: assemble, PW: PW, PH: PH };
})(typeof window !== 'undefined' ? window : globalThis);
