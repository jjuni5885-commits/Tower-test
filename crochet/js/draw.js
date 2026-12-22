/* 그리기 목록을 화면(canvas)과 파일(SVG)로 옮긴다. 같은 목록이라 화면과 파일이 똑같이 나온다. */
(function (root) {
  'use strict';
  var DM = root.DM = root.DM || {};

  var FONT = {
    ui: '"IBM Plex Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", sans-serif',
    title: '"Gowun Batang", "Nanum Myeongjo", "Apple SD Gothic Neo", "Noto Serif KR", "Noto Serif CJK KR", serif',
    mono: '"Nanum Gothic Coding", "D2Coding", Menlo, Consolas, monospace'
  };
  function fontCss(size, weight, font) { return (weight || 400) + ' ' + size + 'px ' + FONT[font || 'ui']; }

  function tracePath(ctx, d) {
    var i = 0, n = d.length;
    while (i < n) {
      var c = d[i];
      if (c === 'M') { ctx.moveTo(d[i + 1], d[i + 2]); i += 3; }
      else if (c === 'L') { ctx.lineTo(d[i + 1], d[i + 2]); i += 3; }
      else if (c === 'Q') { ctx.quadraticCurveTo(d[i + 1], d[i + 2], d[i + 3], d[i + 4]); i += 5; }
      else if (c === 'C') { ctx.bezierCurveTo(d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5], d[i + 6]); i += 7; }
      else if (c === 'Z') { ctx.closePath(); i += 1; }
      else i += 1;
    }
  }

  // 표지 사진: 한 번 읽어 두고 다시 쓴다. 다 읽히면 DM.onImage()로 화면을 다시 그리게 한다
  var imgCache = {};
  function image(src) {
    var im = imgCache[src];
    if (!im && typeof Image !== 'undefined') {
      im = imgCache[src] = new Image();
      im.onload = function () { if (DM.onImage) DM.onImage(); };
      im.src = src;
    }
    return im;
  }
  function loadImage(src) {
    var im = image(src);
    if (!im || (im.complete && im.naturalWidth)) return Promise.resolve(im);
    return new Promise(function (res) { im.addEventListener('load', function () { res(im); }); im.addEventListener('error', function () { res(im); }); });
  }

  function toCanvas(ctx, items) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (var k = 0; k < items.length; k++) {
      var it = items[k];
      ctx.globalAlpha = it.a != null ? it.a : 1;
      if (it.t === 'i') {
        var im = image(it.src);
        if (im && im.complete && im.naturalWidth) ctx.drawImage(im, it.x, it.y, it.w, it.h);
        else { ctx.fillStyle = '#e9eeeb'; ctx.fillRect(it.x, it.y, it.w, it.h); }
      } else if (it.t === 'p') {
        ctx.beginPath();
        tracePath(ctx, it.d);
        if (it.f) { ctx.fillStyle = it.f; ctx.fill(); }
        if (it.s) { ctx.strokeStyle = it.s; ctx.lineWidth = it.w || 1; ctx.stroke(); }
      } else if (it.t === 't') {
        ctx.font = fontCss(it.size, it.weight, it.font);
        ctx.textAlign = it.align === 'c' ? 'center' : it.align === 'r' ? 'right' : 'left';
        ctx.textBaseline = it.base === 'm' ? 'middle' : it.base === 't' ? 'top' : 'alphabetic';
        var x = it.x, y = it.y;
        if (it.rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(it.rot); x = 0; y = 0; }
        if (it.halo) { ctx.strokeStyle = it.halo; ctx.lineWidth = Math.max(2.6, it.size * 0.34); ctx.strokeText(it.text, x, y); }
        ctx.fillStyle = it.fill || '#000';
        ctx.fillText(it.text, x, y);
        if (it.rot) ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function svgBody(items) {
    var out = [];
    items.forEach(function (it) {
      var op = it.a != null ? ' opacity="' + it.a + '"' : '';
      if (it.t === 'i') {
        out.push('<image x="' + it.x + '" y="' + it.y + '" width="' + it.w + '" height="' + it.h + '" preserveAspectRatio="none" href="' + esc(it.src) + '"/>');
      } else if (it.t === 'p') {
        out.push('<path d="' + it.d.join(' ') + '" fill="' + (it.f || 'none') + '"' +
          (it.s ? ' stroke="' + it.s + '" stroke-width="' + (Math.round((it.w || 1) * 100) / 100) + '" stroke-linecap="round" stroke-linejoin="round"' : '') + op + '/>');
      } else if (it.t === 't') {
        var anchor = it.align === 'c' ? 'middle' : it.align === 'r' ? 'end' : 'start';
        var dy = it.base === 'm' ? ' dy="0.36em"' : it.base === 't' ? ' dy="0.85em"' : '';
        var tr = it.rot ? ' transform="rotate(' + (it.rot * 180 / Math.PI).toFixed(2) + ' ' + it.x + ' ' + it.y + ')"' : '';
        var common = ' x="' + it.x + '" y="' + it.y + '"' + dy + ' text-anchor="' + anchor + '" font-family="' + esc(FONT[it.font || 'ui']) +
          '" font-size="' + it.size + '" font-weight="' + (it.weight || 400) + '" xml:space="preserve"' + tr + op;
        if (it.halo) out.push('<text' + common + ' fill="none" stroke="' + it.halo + '" stroke-width="' + Math.max(2.6, it.size * 0.34).toFixed(1) + '" stroke-linejoin="round">' + esc(it.text) + '</text>');
        out.push('<text' + common + ' fill="' + (it.fill || '#000') + '">' + esc(it.text) + '</text>');
      }
    });
    return out.join('\n');
  }
  function toSVG(items, w, h, bg) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">\n' +
      (bg ? '<rect width="100%" height="100%" fill="' + bg + '"/>\n' : '') + svgBody(items) + '\n</svg>';
  }

  // 낱말 단위로 줄바꿈. 긴 낱말은 글자 단위로 자른다.
  function wrap(text, maxW, size, weight, font) {
    var out = [];
    String(text).split('\n').forEach(function (para) {
      if (!para.trim()) { out.push(''); return; }
      var words = para.split(/(\s+)/), line = '';
      words.forEach(function (w) {
        if (!w) return;
        var test = line + w;
        if (DM.measure(test, size, weight, font) <= maxW) { line = test; return; }
        if (line.trim()) { out.push(line.replace(/\s+$/, '')); line = ''; }
        if (/^\s+$/.test(w)) return;
        while (DM.measure(w, size, weight, font) > maxW && w.length > 1) {
          var cut = w.length - 1;
          while (cut > 1 && DM.measure(w.slice(0, cut), size, weight, font) > maxW) cut--;
          out.push(w.slice(0, cut)); w = w.slice(cut);
        }
        line = w;
      });
      if (line.trim()) out.push(line.replace(/\s+$/, ''));
    });
    return out;
  }

  DM.Draw = { FONT: FONT, fontCss: fontCss, toCanvas: toCanvas, toSVG: toSVG, svgBody: svgBody, wrap: wrap, esc: esc, tracePath: tracePath, image: image, loadImage: loadImage };
})(typeof window !== 'undefined' ? window : globalThis);
