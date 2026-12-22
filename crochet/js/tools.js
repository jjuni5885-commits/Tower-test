/* 부가 기능: 빠른 입력, 기호 목록, 보기 설정, 내 도안, 내보내기, 모양 만들기, 예시, 칸 도안 도구, 말로 입력 */
(function () {
  'use strict';
  var DM = window.DM, A = DM.App, S = A.S, St = DM.Stitch, Store = DM.Store, Grid = DM.Grid, els = A.els, cur = A.cur, view = A.view;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function icon(name) { return '<svg class="ic"><use href="#i-' + name + '"/></svg>'; }
  function segValue(box, attr, fn) {
    box.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) fn(b.getAttribute(attr)); });
  }
  var TYPE_NAME = { round: '원형', oval: '타원', rows: '왕복', color: '배색', filet: '방안뜨기' };

  // ════════ 빠른 입력 ════════
  var CHIPS = [['짧은뜨기', '짧은뜨기 '], ['늘려뜨기', '늘려뜨기 '], ['모아뜨기', '모아뜨기 '], ['( )×6', '', 'wrap'], ['끝까지', ' 끝까지', 'raw'],
    ['새 단 ↵', '', 'line'], ['사슬', '사슬 '], ['빼뜨기', '빼뜨기'], ['기둥코', '기둥코 1'], ['긴뜨기', '긴뜨기 '], ['한길긴뜨기', '한길긴뜨기 '],
    ['건너뛰기', '건너뛰기 '], ['색 바꾸기', '색: ', 'newline']];
  // 줄 첫머리에 와야 하는 것(색 바꾸기, 메모, 단 번호): 지금 줄에 글이 있으면 새 줄을 열고 넣는다
  function onNewLine(text) {
    var lines = els.src.value.split('\n');
    if ((lines[cur.line] || '').trim()) A.insert('', 'line');
    A.insert(text, 'raw');
  }
  function keepFocus(box) { box.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) e.preventDefault(); }); }
  function initChips() {
    [['undo', '되돌리기', A.undo, 'undoBtn'], ['redo', '다시 하기', A.redo, 'redoBtn']].forEach(function (u) {
      var b = el('button', 'ico');
      b.type = 'button'; b.innerHTML = icon(u[0]); b.setAttribute('aria-label', u[1]); b.title = u[1];
      b.onclick = u[2];
      els[u[3]] = b; els.chips.appendChild(b);
    });
    CHIPS.forEach(function (c) {
      var b = el('button', '', c[0]);
      b.type = 'button';
      b.onclick = function () { if (c[2] === 'newline') onNewLine(c[1]); else A.insert(c[1], c[2] || 'word'); };
      els.chips.appendChild(b);
    });
    keepFocus(els.chips);
  }

  // ════════ 기호 목록 ════════
  function k(b, m, n, x) { return St.mk(b, m, n, x); }
  var PAL = [
    { g: '기본', items: [k('ch'), k('sl'), k('sc'), k('hdc'), k('dc'), k('tr'), k('dtr'), k('ttr')] },
    { g: '단 첫머리', items: [k('ch', 'tch', 1), k('ch', 'tch', 2), k('ch', 'tch', 3), { txt: '매직링', ins: '매직링에 ', raw: true }] },
    { g: '늘려뜨기', items: [k('sc', 'inc', 2), k('sc', 'inc', 3), k('hdc', 'inc', 2), k('dc', 'inc', 2), k('dc', 'inc', 3), k('tr', 'inc', 2)] },
    { g: '모아뜨기', items: [k('sc', 'dec', 2), k('sc', 'dec', 3), k('hdc', 'dec', 2), k('dc', 'dec', 2), k('dc', 'dec', 3)] },
    { g: '이랑뜨기, 걸어뜨기', items: [k('sc', 'one', 1, { loop: 'b' }), k('sc', 'one', 1, { loop: 'f' }), k('dc', 'one', 1, { loop: 'b' }), k('dc', 'one', 1, { post: 'f' }), k('dc', 'one', 1, { post: 'b' })] },
    { g: '무늬', items: [k('dc', 'cl', 3), k('dc', 'pc', 5), k('hdc', 'puff', 3), k('ch', 'picot', 3), k('sc', 'rsc', 1), { txt: '건너뛰기', ins: '건너뛰기 ' }] },
    { g: '적는 법', items: [{ txt: '( )*6', ins: '', mode: 'wrap' }, { txt: '끝까지', ins: ' 끝까지', raw: true }, { txt: '같은 코에', ins: '같은 코에 ' }, { txt: '모든 코에', ins: '모든 코에 ' },
      { txt: '색: 연노랑', ins: '색: 연노랑', line: true },
      { txt: '7~11단:', ins: '7~11단: ', line: true }, { txt: '5단 반복', ins: ', 5단 반복', raw: true }, { txt: '# 메모', ins: '# ', line: true }] }
  ];
  function iconSvg(kind) {
    var out = [], S0 = 20, h = St.icon(out, kind, 0, 0, S0, { color: 'currentColor', lw: 1.5 });
    return '<svg viewBox="-30 ' + (-(h + 7)) + ' 60 ' + (h + 14) + '" aria-hidden="true">' + DM.Draw.svgBody(out) + '</svg>';
  }
  function initPalette() {
    var list = els.palList;
    PAL.forEach(function (grp) {
      var h = el('div', 'pal-g', grp.g), grid = el('div', 'pal-grid');
      grp.items.forEach(function (it) {
        var b = el('button'), isKind = !it.txt, name = isKind ? St.name(it, 'ko') : it.txt;
        b.type = 'button';
        if (isKind) {
          b.innerHTML = iconSvg(it);
          b.appendChild(el('span', '', name));
          b.setAttribute('data-q', (name + ' ' + St.name(it, 'en') + ' ' + St.name(it, 'sh')).toLowerCase());
          b.title = name + ' (' + St.name(it, 'en') + ')';
          b.onclick = function () { A.insert(name + (it.m === 'tch' || it.m === 'picot' || it.m === 'rsc' ? '' : ' '), 'word'); done(); };
        } else {
          b.className = 'txt'; b.textContent = name;
          b.setAttribute('data-q', name.toLowerCase());
          b.onclick = function () { if (it.line) onNewLine(it.ins); else A.insert(it.ins, it.mode || (it.raw ? 'raw' : 'word')); done(); };
        }
        grid.appendChild(b);
      });
      list.appendChild(h); list.appendChild(grid);
    });
    function done() { if (window.matchMedia('(max-width: 1180px)').matches) els.pal.classList.remove('open'); }
    keepFocus(list);
    els.palSearch.addEventListener('input', function () {
      var q = els.palSearch.value.trim().toLowerCase();
      Array.prototype.forEach.call(list.querySelectorAll('.pal-grid'), function (grid) {
        var any = false;
        Array.prototype.forEach.call(grid.children, function (b) { var ok = !q || b.getAttribute('data-q').indexOf(q) >= 0; b.hidden = !ok; if (ok) any = true; });
        grid.hidden = !any; grid.previousSibling.hidden = !any;
      });
    });
  }

  // ════════ 보기 설정 ════════
  function initView() {
    var o = function () { return S.pat.opt; };
    function set(key, val) { o()[key] = val; A.view.auto = true; A.changed(); }
    function load() {
      var p = S.pat, op = p.opt, grid = A.isGrid(p.type) && !A.symView(p);
      A.setSeg($('vLabel'), 'data-v', grid && op.label === 'box' ? 'count' : op.label);
      A.setSeg($('vFlat'), 'data-v', typeof op.flat === 'number' ? 'num' : op.flat);
      $('vFlatNWrap').hidden = typeof op.flat !== 'number';
      if (typeof op.flat === 'number') $('vFlatN').value = op.flat;
      $('vSym').value = op.sym; $('vSymO').textContent = op.sym + '%';
      $('vStroke').value = op.stroke; $('vStrokeO').textContent = op.stroke + '%';
      $('vLab').value = op.labelSize; $('vLabO').textContent = op.labelSize + '%';
      $('vInk').value = op.ink;
      A.setSeg($('vSc'), 'data-v', op.plus ? 'plus' : 'x');
      $('vGuides').checked = op.guides; $('vCollapse').checked = op.collapse; $('vLegend').checked = op.legend; $('vWritten').checked = op.written;
      A.setSeg($('vLang'), 'data-v', op.lang);
      $('vLangField').hidden = !op.written;
      $('vSign').value = op.sign; $('vMark').value = op.mark;
      // 칸 도안에 해당 없는 항목은 감춘다
      $('vFlatField').hidden = A.isGrid(p.type) || p.type === 'rows';
      ['vSc', 'vGuides', 'vCollapse', 'vStroke'].forEach(function (id) { $(id).closest('.field, .check').hidden = grid; });
    }
    els.btnView.onclick = function () { load(); A.dialog($('dlgView')); };
    segValue($('vLabel'), 'data-v', function (v) { set('label', v); load(); });
    segValue($('vFlat'), 'data-v', function (v) { set('flat', v === 'num' ? Math.max(0, parseInt($('vFlatN').value, 10) || 0) : v); load(); });
    $('vFlatN').addEventListener('input', function () { set('flat', Math.max(0, parseInt($('vFlatN').value, 10) || 0)); });
    [['vSym', 'sym', 'vSymO'], ['vStroke', 'stroke', 'vStrokeO'], ['vLab', 'labelSize', 'vLabO']].forEach(function (r) {
      $(r[0]).addEventListener('input', function () { var v = parseInt($(r[0]).value, 10); $(r[2]).textContent = v + '%'; set(r[1], v); });
    });
    $('vInk').addEventListener('input', function () { set('ink', $('vInk').value); });
    segValue($('vSc'), 'data-v', function (v) { set('plus', v === 'plus'); load(); });
    [['vGuides', 'guides'], ['vCollapse', 'collapse'], ['vLegend', 'legend'], ['vWritten', 'written']].forEach(function (r) {
      $(r[0]).addEventListener('change', function () { set(r[1], $(r[0]).checked); load(); });
    });
    segValue($('vLang'), 'data-v', function (v) { set('lang', v); load(); });
    $('vSign').addEventListener('input', function () { set('sign', $('vSign').value); });
    $('vMark').addEventListener('input', function () { set('mark', $('vMark').value); });
  }

  // ════════ 내 도안 ════════
  function metaOf(p) {
    var d = new Date(p.updatedAt), date = (d.getMonth() + 1) + '월 ' + d.getDate() + '일', size;
    if (A.isGrid(p.type) && p.grid) size = p.grid.w + '×' + p.grid.h + '칸';
    else { var m = DM.Model.build(p.text, p.type, {}); size = m.rounds.length + '단' + (m.rounds.length ? ', ' + m.total + '코' : ''); }
    return TYPE_NAME[p.type] + ' · ' + size + ' · ' + date;
  }
  function drawList() {
    var ul = $('plist'), list = S.list.slice().sort(function (a, b) { return b.updatedAt - a.updatedAt; });
    ul.textContent = '';
    $('plistEmpty').hidden = list.length > 0;
    list.forEach(function (p) {
      var li = el('li', p.id === S.pat.id ? 'cur' : ''), info = el('button', 'pinfo');
      info.type = 'button';
      info.appendChild(el('b', '', p.name || '이름 없는 도안'));
      info.appendChild(el('span', '', metaOf(p)));
      info.onclick = function () {
        if (p.id !== S.pat.id) { A.keepCurrent(); A.open(p); }
        $('dlgList').close();
      };
      var dup = el('button', 'btn icon'), del = el('button', 'btn icon');
      dup.type = del.type = 'button';
      dup.innerHTML = icon('copy'); dup.setAttribute('aria-label', '복제'); dup.title = '복제';
      del.innerHTML = icon('trash'); del.setAttribute('aria-label', '지우기'); del.title = '지우기';
      dup.onclick = function () {
        var c = Store.normalize(JSON.parse(JSON.stringify(p)));
        c.id = Store.uid(); c.name = (p.name || '이름 없는 도안') + ' 복사본'; c.updatedAt = Date.now();
        S.list.unshift(c); A.flush(); drawList();
      };
      del.onclick = function () {
        A.ask('"' + (p.name || '이름 없는 도안') + '" 도안을 지울까요? 되돌릴 수 없습니다.', '지우기', function () {
          S.list = S.list.filter(function (x) { return x.id !== p.id; });
          A.flush(); drawList();
        });
      };
      li.appendChild(info); li.appendChild(dup); li.appendChild(del);
      ul.appendChild(li);
    });
    $('storeHint').textContent = '도안은 이 기기의 브라우저에 저장됩니다. 다른 기기로 옮기거나 따로 보관하려면 내보내기의 "도안 파일"을 쓰세요.';
  }
  function saveNow() {
    var p = S.pat;
    S.ui.sample = false;
    p.updatedAt = Date.now();
    var copy = JSON.parse(JSON.stringify(p)), i, found = false;
    for (i = 0; i < S.list.length; i++) if (S.list[i].id === p.id) { S.list[i] = copy; found = true; }
    if (!found) S.list.unshift(copy);
    if (A.flush()) A.toast('"' + (p.name || '이름 없는 도안') + '" 저장했습니다. 내 도안에서 다시 열 수 있습니다.');
  }
  function initList() {
    els.btnList.onclick = function () { drawList(); A.dialog($('dlgList')); };
    els.btnSave.onclick = saveNow;
    $('btnNew').onclick = function () {
      var kept = A.keepCurrent(), type = A.isGrid(S.pat.type) ? 'round' : S.pat.type;
      A.open(Store.newPattern(type));
      $('dlgList').close();
      A.toast(kept ? '적던 도안은 내 도안에 넣어 두었습니다. 새 도안을 시작합니다.' : '새 도안을 시작합니다.');
    };
    $('btnImport').onclick = function () { $('importFile').click(); };
    $('importFile').addEventListener('change', function () {
      var f = this.files && this.files[0];
      this.value = '';
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        var arr;
        try { var d = JSON.parse(String(rd.result)); arr = Array.isArray(d) ? d : Array.isArray(d.patterns) ? d.patterns : [d]; } catch (e) { arr = null; }
        if (!arr || !arr.length || typeof arr[0] !== 'object') { A.toast('도안 파일을 읽지 못했습니다. 이 도구에서 내보낸 .json 파일인지 확인해 주세요.'); return; }
        var added = arr.slice(0, 100).map(function (x) { var p = Store.normalize(x); p.id = Store.uid(); p.updatedAt = Date.now(); return p; });
        A.keepCurrent();
        S.list = added.concat(S.list);
        A.open(added[0]);
        drawList();
        A.toast('도안 ' + added.length + '개를 불러왔습니다.');
      };
      rd.readAsText(f);
    });
  }

  // ════════ 내보내기 ════════
  function fileBase(p) {
    var n = String(p.name || '').replace(/[\\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
    return n || '코바늘 도안';
  }
  function saveBlob(blob, name) {
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  // 파일로 만들기 전에 글꼴과 표지 사진이 다 준비되기를 기다린다
  function fontsReady(sheets) {
    var txt = '', jobs = [];
    sheets.forEach(function (sh) {
      sh.items.forEach(function (it) {
        if (it.t === 't' && txt.length < 6000) txt += it.text;
        if (it.t === 'i') jobs.push(DM.Draw.loadImage(it.src));
      });
    });
    if (document.fonts && document.fonts.load) ['700 22px "Gowun Batang"', '400 13px "IBM Plex Sans KR"', '600 13px "IBM Plex Sans KR"', '700 13px "IBM Plex Sans KR"'].forEach(function (f) {
      jobs.push(document.fonts.load(f, txt || '가').catch(function () { /* 글꼴을 못 받아도 기기 글꼴로 그린다 */ }));
    });
    return Promise.race([Promise.all(jobs), new Promise(function (r) { setTimeout(r, 2500); })]).then(function () { A.clearMeasure(); });
  }
  A.sheetCanvas = function (sheet, maxPx) {
    var scale = Math.min(3, Math.sqrt((maxPx || 14e6) / (sheet.w * sheet.h))), cv = document.createElement('canvas');
    cv.width = Math.round(sheet.w * scale); cv.height = Math.round(sheet.h * scale);
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.scale(scale, scale);
    DM.Draw.toCanvas(ctx, sheet.items);
    return cv;
  };
  // 글꼴이 준비된 뒤의 도안지 (화면과 같은 내용)
  function freshSheets(pats) {
    var first = pats.map(function (p) { return A.compose(p).sheet; });
    return fontsReady(first).then(function () { return pats.map(function (p) { return A.compose(p).sheet; }); });
  }
  A.makePdf = function (pats) {
    return freshSheets(pats).then(function (sheets) {
      var mark = (pats[0].opt.mark || '').trim();
      return DM.Pdf.make(sheets, { title: fileBase(pats[0]), mark: mark });
    });
  };
  A.makePng = function () {
    return freshSheets([S.pat]).then(function (sh) {
      var cv = A.sheetCanvas(sh[0]);
      return new Promise(function (res, rej) { cv.toBlob(function (b) { if (b) res(b); else rej(new Error('png')); }, 'image/png'); });
    });
  };
  A.makeSvg = function () {
    var sh = A.compose(S.pat).sheet;
    return new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + DM.Draw.toSVG(sh.items, sh.w, sh.h, '#ffffff')], { type: 'image/svg+xml' });
  };
  // ── 도안 링크: 도안 내용을 주소 뒤에 담는다 (서버에 올리지 않는다) ──
  function b64u(bytes) {
    var s = '', i;
    for (i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64u(str) {
    var bin = atob(str.replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(bin.length), i;
    for (i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return a;
  }
  function pipe(bytes, stream) { return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(function (ab) { return new Uint8Array(ab); }); }
  A.packLink = function (p) {
    var o = { n: p.name, t: p.type, x: p.text, m: p.notes, o: {}, g: A.isGrid(p.type) ? p.grid : null }, key;
    for (key in Store.OPT) if (p.opt[key] !== Store.OPT[key]) o.o[key] = p.opt[key];
    var bytes = new TextEncoder().encode(JSON.stringify(o));
    var done = window.CompressionStream ? pipe(bytes, new CompressionStream('deflate-raw')).then(function (z) { return 'z' + b64u(z); }) : Promise.resolve('b' + b64u(bytes));
    return done.then(function (d) { return location.origin + location.pathname + '#d=' + d; });
  };
  A.unpackLink = function (d) {
    var body = unb64u(d.slice(1)), raw;
    if (d[0] === 'z') {
      if (!window.DecompressionStream) return Promise.reject(new Error('old'));
      raw = pipe(body, new DecompressionStream('deflate-raw'));
    } else raw = Promise.resolve(body);
    return raw.then(function (bytes) {
      var o = JSON.parse(new TextDecoder().decode(bytes));
      return Store.normalize({ name: o.n, type: o.t, text: o.x, notes: o.m, opt: o.o || {}, grid: o.g });
    });
  };
  function openFromHash() {
    var m = /^#d=([zb][\w-]+)$/.exec(location.hash);
    if (!m) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 주소를 못 고쳐도 도안은 연다 */ }
    A.unpackLink(m[1]).then(function (p) {
      var kept = A.keepCurrent();
      p.id = Store.uid();
      // 기본값과 다른 설정만 담겨 오므로 나머지는 기본값으로
      A.open(p);
      A.toast('링크로 받은 도안을 열었습니다. 저장을 누르면 내 도안에 들어갑니다.' + (kept ? ' 적던 도안은 내 도안에 넣어 두었습니다.' : ''));
    }, function () { A.toast('링크의 도안을 열지 못했습니다. 링크가 잘렸거나 브라우저가 오래된 것 같습니다.'); });
  }
  function shareLink(p) {
    A.packLink(p).then(function (url) {
      if (url.length > 7000) { A.toast('도안이 커서 링크에 담을 수 없습니다. 내보내기의 "도안 파일"로 보내 주세요.'); return; }
      $('dlgExport').close();
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        navigator.share({ title: fileBase(p), text: fileBase(p) + ' 도안', url: url }).catch(function () { copyText(url, '도안 링크를 복사했습니다. 붙여 넣어 보내세요.'); });
      } else copyText(url, '도안 링크를 복사했습니다. 붙여 넣어 보내세요. (표지 사진은 링크에 담기지 않습니다)');
    }, function () { A.toast('링크를 만들지 못했습니다.'); });
  }

  function exportFail() { A.toast('파일을 만들지 못했습니다. 도안을 조금 줄이거나 다른 브라우저에서 다시 해 보세요.'); }
  function doExport(kind) {
    var p = S.pat, base = fileBase(p), d = $('dlgExport');
    if (kind === 'pdf') {
      A.toast('PDF를 만드는 중입니다.');
      A.makePdf([p]).then(function (r) { saveBlob(r.blob, base + '.pdf'); d.close(); A.toast('"' + base + '.pdf" 저장했습니다 (' + r.pages + '쪽). 다운로드 폴더를 확인하세요.'); }, exportFail);
    } else if (kind === 'png') {
      A.makePng().then(function (b) { saveBlob(b, base + '.png'); d.close(); A.toast('"' + base + '.png" 저장했습니다. 다운로드 폴더를 확인하세요.'); }, exportFail);
    } else if (kind === 'svg') {
      saveBlob(A.makeSvg(), base + '.svg'); d.close(); A.toast('"' + base + '.svg" 저장했습니다.');
    } else if (kind === 'json') {
      saveBlob(new Blob([JSON.stringify({ app: 'crochet-chart-maker', v: 1, patterns: [p] }, null, 1)], { type: 'application/json' }), base + '.json');
      d.close(); A.toast('도안 파일을 저장했습니다. 내 도안의 "도안 파일 불러오기"로 다시 엽니다.');
    } else if (kind === 'txt') {
      copyText(((p.name || '').trim() ? p.name.trim() + '\n\n' : '') + A.writtenLines(p, cur.model, S.ui.lang).join('\n') + (p.notes.trim() ? '\n\n' + p.notes.trim() : ''));
      d.close();
    } else if (kind === 'link') {
      shareLink(p);
    } else if (kind === 'share') {
      A.makePdf([p]).then(function (r) {
        var f = new File([r.blob], base + '.pdf', { type: 'application/pdf' });
        return navigator.share({ files: [f], title: base });
      }).then(function () { d.close(); }, function (e) { if (!e || e.name !== 'AbortError') exportFail(); });
    }
  }
  function copyText(text, msg) {
    function ok() { A.toast(msg || '글 도안을 복사했습니다. 붙여 넣어 쓰세요.'); }
    function old() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;left:-999px;top:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) { A.toast('복사하지 못했습니다. 글 도안 화면에서 직접 길게 눌러 복사해 주세요.'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, old); else old();
  }
  function initExport() {
    var d = $('dlgExport'), xgrid = d.querySelector('.xgrid');
    var canShare = false;
    try { canShare = !!(navigator.canShare && window.File && navigator.canShare({ files: [new File([new Blob(['a'])], 'a.pdf', { type: 'application/pdf' })] })); } catch (e) { canShare = false; }
    if (canShare) {
      var sb = el('button', 'xopt');
      sb.type = 'button'; sb.setAttribute('data-x', 'share');
      sb.appendChild(el('b', '', '공유하기')); sb.appendChild(el('span', '', 'PDF를 카카오톡, 메일 같은 앱으로 바로 보냅니다.'));
      xgrid.insertBefore(sb, xgrid.children[1]);
    }
    xgrid.addEventListener('click', function (e) { var b = e.target.closest('.xopt'); if (b) doExport(b.getAttribute('data-x')); });
    els.btnExport.onclick = function () {
      var ul = $('bundle'), all = S.list.slice();
      if (!A.inList(S.pat.id)) all.unshift(S.pat);
      ul.textContent = '';
      all.forEach(function (p) {
        var li = el('li'), lab = el('label'), cb = el('input');
        cb.type = 'checkbox'; cb.value = p.id; cb.checked = p.id === S.pat.id;
        lab.appendChild(cb); lab.appendChild(el('span', '', (p.name || '이름 없는 도안') + (p.id === S.pat.id ? ' (지금 도안)' : '')));
        li.appendChild(lab); ul.appendChild(li);
      });
      $('bundleField').hidden = all.length < 2;
      $('exportHint').textContent = 'PDF와 PNG에는 보기 설정에서 켠 기호 설명, 글 도안, 서명이 그대로 들어갑니다.';
      A.dialog(d);
    };
    $('btnBundle').onclick = function () {
      var ids = Array.prototype.map.call($('bundle').querySelectorAll('input:checked'), function (c) { return c.value; });
      var pats = [];
      ids.forEach(function (id) { var p = id === S.pat.id ? S.pat : S.list.filter(function (x) { return x.id === id; })[0]; if (p) pats.push(p); });
      if (!pats.length) { A.toast('묶을 도안을 하나 이상 골라 주세요.'); return; }
      A.toast('PDF를 만드는 중입니다.');
      A.makePdf(pats).then(function (r) {
        var base = fileBase(pats[0]) + (pats.length > 1 ? ' 외 ' + (pats.length - 1) + '개' : '');
        saveBlob(r.blob, base + '.pdf'); d.close();
        A.toast('도안 ' + pats.length + '개를 한 PDF로 저장했습니다 (' + r.pages + '쪽).');
      }, exportFail);
    };
    els.btnCopy.onclick = function () { copyText(els.written.textContent); };
  }

  // ════════ 모양 만들기, 예시, 쓰는 법 ════════
  function initShapes() {
    var kind = 'disc', last = null;
    function params() {
      return { start: parseInt($('shStart').value, 10) || 6, inc: parseInt($('shInc').value, 10) || 1, even: parseInt($('shEven').value, 10) || 0,
        chain: parseInt($('shChain').value, 10) || 8, stagger: $('shStagger').checked };
    }
    function update() {
      A.setSeg($('shKind'), 'data-v', kind);
      $('shStartW').hidden = kind === 'oval'; $('shChainW').hidden = kind !== 'oval';
      $('shEvenW').hidden = kind === 'disc' || kind === 'oval';
      $('shStagger').closest('.check').hidden = kind === 'oval' || kind === 'cone';
      last = DM.Shapes.make(kind, params());
      $('shPreview').textContent = last.text;
      $('shInfo').textContent = last.rounds + '단, 마지막 단 ' + last.last + '코';
    }
    segValue($('shKind'), 'data-v', function (v) { kind = v; update(); });
    ['shStart', 'shInc', 'shEven', 'shChain', 'shStagger'].forEach(function (id) { $(id).addEventListener('input', update); });
    els.btnShape.onclick = function () { update(); A.dialog($('dlgShape')); };
    $('shReplace').onclick = function () {
      S.pat.type = last.type; S.pat.text = last.text;
      A.view.auto = true; A.loadIntoUi(); A.changed(); $('dlgShape').close();
    };
    $('shAppend').onclick = function () {
      var p = S.pat;
      if (A.isGrid(p.type) || p.type !== last.type || last.type === 'oval') {
        A.toast('모양이 달라 뒤에 붙일 수 없습니다. "이 도안으로 바꾸기"를 눌러 주세요.'); return;
      }
      // 뒤에 붙일 때는 단 번호가 적힌 줄을 "N단 반복"으로 바꿔야 번호가 어긋나지 않는다
      var add = last.text.replace(/^(\d+)~(\d+)단: (.*)$/gm, function (_, a, b, body) { return body + ', ' + (b - a + 1) + '단 반복'; });
      p.text = p.text.replace(/\s+$/, '') + (p.text.trim() ? '\n' : '') + add;
      A.view.auto = true; A.loadIntoUi(); A.changed(); $('dlgShape').close();
    };
  }
  function initExamples() {
    var ul = $('exlist');
    DM.Shapes.EXAMPLES.forEach(function (ex) {
      var li = el('li'), b = el('button', 'pinfo');
      b.type = 'button';
      b.appendChild(el('b', '', ex.name)); b.appendChild(el('span', '', TYPE_NAME[ex.type] + ' · ' + ex.desc));
      b.onclick = function () {
        var kept = A.keepCurrent(), p = Store.newPattern(ex.type), key;
        p.name = ex.name.replace(/\s*\(.*\)$/, ''); p.text = ex.text || ''; p.notes = ex.notes || '';
        if (ex.opt) for (key in ex.opt) p.opt[key] = ex.opt[key];
        if (ex.grid === 'heart') p.grid = Grid.heart(ex.type === 'filet');
        A.open(p, true);
        $('dlgEx').close();
        if (kept) A.toast('적던 도안은 내 도안에 넣어 두었습니다.');
      };
      li.appendChild(b); ul.appendChild(li);
    });
    els.btnEx.onclick = function () { A.dialog($('dlgEx')); };
    els.btnHelp.onclick = function () { A.dialog($('dlgHelp')); };
  }

  // ════════ 칸 도안 (배색, 방안) ════════
  var stroke = null, EXTRA = ['#262626', '#f0c233', '#2f6fd0', '#3f9a52', '#ee8eb0', '#8a5a3c', '#7d55c7', '#ee8a2b', '#77bde8', '#9aa1a6'];
  function pushUndo(g) { A.gUndo.push(g); if (A.gUndo.length > 60) A.gUndo.shift(); A.gRedo = []; }
  function setGrid(g, noUndo) {
    if (!noUndo) pushUndo(S.pat.grid);
    S.pat.grid = g; A.view.auto = true; A.gridUi(); A.changed();
  }
  A.gridStroke = function (px, py, start) {
    var c = A.cellAt(px, py), p = S.pat, color = p.type === 'filet' ? (S.ui.color ? 1 : 0) : S.ui.color;
    if (start) stroke = { before: p.grid, last: null, done: false };
    if (!stroke || stroke.done || !c) return;
    if (S.ui.tool === 'fill') { p.grid = Grid.fill(p.grid, c[0], c[1], color); stroke.done = true; A.schedule(); return; }
    var pts = stroke.last ? Grid.lineCells(stroke.last[0], stroke.last[1], c[0], c[1]) : [c];
    stroke.last = c;
    var ng = Grid.paint(p.grid, pts, color);
    if (ng !== p.grid) { p.grid = ng; A.schedule(); }
  };
  A.gridStrokeEnd = function () {
    if (!stroke) return;
    if (S.pat.grid !== stroke.before) { pushUndo(stroke.before); A.changed(); A.gridUi(); }
    stroke = null;
  };
  A.gridStrokeCancel = function () { if (stroke) { S.pat.grid = stroke.before; stroke = null; A.schedule(); } };

  A.gridUi = function () {
    var p = S.pat, g = p.grid, filet = p.type === 'filet', box = $('gPal');
    if (!g) return;
    var pal = filet ? ['#ffffff', p.opt.ink] : g.pal;
    if (S.ui.color >= pal.length) S.ui.color = pal.length - 1;
    box.textContent = '';
    pal.forEach(function (h, i) {
      var b = el('button', i === S.ui.color ? 'on' : '');
      b.type = 'button'; b.style.setProperty('--sw', h);
      b.setAttribute('aria-label', filet ? (i ? '채움' : '비움') : Grid.colorName(h) + (i === S.ui.color ? ' (다시 누르면 색 바꾸기)' : ''));
      b.appendChild(el('small', '', filet ? (i ? '채움' : '비움') : (i === 0 ? '바탕' : String(i))));
      b.onclick = function () {
        if (!filet && S.ui.color === i) { var ci = $('gColor'); ci.value = h; ci.click(); return; }
        S.ui.color = i; A.gridUi();
      };
      box.appendChild(b);
    });
    if (!filet && g.pal.length < Grid.MAXC) {
      var add = el('button', 'add');
      add.type = 'button'; add.innerHTML = icon('plus'); add.setAttribute('aria-label', '색 더하기');
      add.onclick = function () {
        var used = {}, pick = EXTRA[0];
        g.pal.forEach(function (c) { used[c.toLowerCase()] = 1; });
        for (var i = 0; i < EXTRA.length; i++) if (!used[EXTRA[i]]) { pick = EXTRA[i]; break; }
        var ng = Grid.normalize({ w: g.w, h: g.h, cells: g.cells, pal: g.pal.concat([pick]), dir: g.dir });
        S.ui.color = ng.pal.length - 1; setGrid(ng);
      };
      box.appendChild(add);
    }
    if (!filet && g.pal.length > 2 && S.ui.color > 0) {
      var rm = el('button', 'add');
      rm.type = 'button'; rm.innerHTML = icon('trash'); rm.setAttribute('aria-label', '고른 색 빼기'); rm.title = '고른 색 빼기';
      rm.onclick = function () {
        var idx = S.ui.color, cells = g.cells.split('').map(function (ch) { var v = Grid.CH.indexOf(ch); return Grid.CH[v === idx ? 0 : v > idx ? v - 1 : v]; });
        var np = g.pal.slice(); np.splice(idx, 1);
        S.ui.color = Math.max(1, idx - 1);
        setGrid({ w: g.w, h: g.h, cells: cells.join(''), pal: np, dir: g.dir });
      };
      box.appendChild(rm);
    }
    $('gW').value = g.w; $('gH').value = g.h;
    A.setSeg($('gDir'), 'data-dir', g.dir);
    A.setSeg($('gTools'), 'data-tool', S.ui.tool);
    $('gViewField').hidden = !filet;
    A.setSeg($('gView'), 'data-view', p.opt.filetView);
    $('gDir').closest('.field').hidden = filet;
    $('gUndo').disabled = !A.gUndo.length; $('gRedo').disabled = !A.gRedo.length;
    els.cv.classList.toggle('paint', S.ui.tool !== 'pan' && !A.symView(p));
  };

  function initGrid() {
    var ci = document.createElement('input');
    ci.type = 'color'; ci.id = 'gColor'; ci.className = 'vh'; ci.tabIndex = -1; ci.setAttribute('aria-label', '고른 색 바꾸기');
    els.gridPanel.appendChild(ci);
    var before = null;
    ci.addEventListener('input', function () {
      var g = S.pat.grid, np = g.pal.slice();
      if (!before) before = g;
      np[S.ui.color] = ci.value;
      S.pat.grid = { w: g.w, h: g.h, cells: g.cells, pal: np, dir: g.dir };
      A.gridUi(); A.schedule();
    });
    ci.addEventListener('change', function () { if (before) { pushUndo(before); before = null; A.changed(); A.gridUi(); } });

    segValue($('gTools'), 'data-tool', function (v) { S.ui.tool = v; A.gridUi(); });
    segValue($('gDir'), 'data-dir', function (v) { var g = S.pat.grid; setGrid({ w: g.w, h: g.h, cells: g.cells, pal: g.pal, dir: v }); });
    segValue($('gView'), 'data-view', function (v) { S.pat.opt.filetView = v; A.view.auto = true; A.gridUi(); A.changed(); });
    $('gUndo').onclick = function () { if (!A.gUndo.length) return; A.gRedo.push(S.pat.grid); S.pat.grid = A.gUndo.pop(); A.view.auto = true; A.gridUi(); A.changed(); };
    $('gRedo').onclick = function () { if (!A.gRedo.length) return; A.gUndo.push(S.pat.grid); S.pat.grid = A.gRedo.pop(); A.view.auto = true; A.gridUi(); A.changed(); };
    $('gResize').onclick = function () {
      var w = Math.max(2, Math.min(150, parseInt($('gW').value, 10) || 0)), h = Math.max(2, Math.min(150, parseInt($('gH').value, 10) || 0));
      setGrid(Grid.resize(S.pat.grid, w, h));
    };
    $('gFlipH').onclick = function () { setGrid(Grid.flip(S.pat.grid, true)); };
    $('gFlipV').onclick = function () { setGrid(Grid.flip(S.pat.grid, false)); };
    $('gClear').onclick = function () {
      A.ask('칸을 모두 지울까요? 되돌리기 단추로 되살릴 수 있습니다.', '모두 지우기', function () {
        var g = S.pat.grid; setGrid({ w: g.w, h: g.h, cells: new Array(g.w * g.h + 1).join('0'), pal: g.pal, dir: g.dir });
      });
    };

    // 사진으로 만들기
    var img = null, result = null;
    function preview() {
      if (!img) return;
      var w = Math.max(8, Math.min(120, parseInt($('imW').value, 10) || 40)), h = Math.max(4, Math.min(150, Math.round(w * img.height / img.width)));
      var n = Math.max(2, Math.min(10, parseInt($('imN').value, 10) || 5)), tmp = document.createElement('canvas');
      tmp.width = w; tmp.height = h;
      var tc = tmp.getContext('2d', { willReadFrequently: true });
      tc.fillStyle = '#ffffff'; tc.fillRect(0, 0, w, h);
      tc.imageSmoothingEnabled = true; tc.imageSmoothingQuality = 'high';
      tc.drawImage(img, 0, 0, w, h);
      result = Grid.fromPixels(tc.getImageData(0, 0, w, h).data, w, h, S.pat.type === 'filet' ? 2 : n);
      var pv = $('imPrev'), c = Math.max(2, Math.floor(320 / Math.max(w, h)));
      pv.width = w * c; pv.height = h * c;
      var pc = pv.getContext('2d');
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { pc.fillStyle = result.pal[Grid.at(result, x, y)]; pc.fillRect(x * c, y * c, c, c); }
      $('imInfo').textContent = '가로 ' + w + '코, 세로 ' + h + '단, 색 ' + result.pal.length + '가지. 가장 많이 쓰인 색이 바탕이 됩니다.';
    }
    $('gPhoto').onclick = function () { $('gFile').click(); };
    $('gFile').addEventListener('change', function () {
      var f = this.files && this.files[0];
      this.value = '';
      if (!f) return;
      var url = URL.createObjectURL(f), im = new Image();
      im.onload = function () { img = im; $('imN').closest('.num').hidden = S.pat.type === 'filet'; preview(); A.dialog($('dlgImg')); URL.revokeObjectURL(url); };
      im.onerror = function () { URL.revokeObjectURL(url); A.toast('사진을 읽지 못했습니다. JPG나 PNG 파일로 다시 해 보세요.'); };
      im.src = url;
    });
    $('imW').addEventListener('input', preview);
    $('imN').addEventListener('input', preview);
    $('imApply').onclick = function () {
      if (!result) return;
      result.dir = S.pat.grid ? S.pat.grid.dir : 'rows';
      S.ui.color = 1;
      setGrid(Grid.normalize(result));
      $('dlgImg').close();
    };
  }

  // ════════ 말로 입력 ════════
  function initSpeech() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null, on = false, btn = els.btnMic;
    if (!SR) return;
    btn.hidden = false;
    function stop() { on = false; btn.classList.remove('on'); btn.setAttribute('aria-label', '말로 입력'); if (rec) { try { rec.stop(); } catch (e) { /* 이미 멈춤 */ } } }
    btn.onclick = function () {
      if (on) { stop(); return; }
      rec = new SR();
      rec.lang = 'ko-KR'; rec.continuous = true; rec.interimResults = false;
      rec.onresult = function (e) {
        for (var i = e.resultIndex; i < e.results.length; i++) {
          if (!e.results[i].isFinal) continue;
          var t = e.results[i][0].transcript.replace(/곱하기\s*/g, '*').replace(/괄호\s*열고?/g, '(').replace(/괄호\s*닫고?/g, ')').replace(/쉼표/g, ',').trim();
          t.split(/(다음\s*단|다음\s*줄|줄\s*바꿈|엔터)/).forEach(function (seg) {
            if (/^(다음\s*단|다음\s*줄|줄\s*바꿈|엔터)$/.test(seg)) A.insert('', 'line');
            else if (seg.trim()) A.insert(seg.trim(), 'word');
          });
        }
      };
      rec.onerror = function (e) {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') A.toast('마이크를 쓸 수 없습니다. 브라우저에서 마이크 권한을 허용해 주세요.');
        stop();
      };
      rec.onend = function () { if (on) { try { rec.start(); } catch (e) { stop(); } } };
      try { rec.start(); on = true; btn.classList.add('on'); btn.setAttribute('aria-label', '말로 입력 멈추기'); A.toast('듣고 있습니다. "짧은뜨기 여섯 코", "다음 단"처럼 말해 보세요.'); }
      catch (e) { stop(); }
    };
  }

  // ════════ 표지 사진 ════════
  A.photoUi = function () {
    var ph = S.pat.photo, th = $('photoThumb');
    th.hidden = !ph; $('btnPhotoDel').hidden = !ph;
    if (ph) th.src = ph.data; else th.removeAttribute('src');
    $('btnPhoto').querySelector('span').textContent = ph ? '사진 바꾸기' : '사진 고르기';
  };
  function initPhoto() {
    $('btnPhoto').onclick = function () { $('photoFile').click(); };
    $('btnPhotoDel').onclick = function () { S.pat.photo = null; A.photoUi(); A.view.auto = true; A.changed(); };
    $('photoFile').addEventListener('change', function () {
      var f = this.files && this.files[0];
      this.value = '';
      if (!f) return;
      var url = URL.createObjectURL(f), im = new Image();
      im.onload = function () {
        // 저장 공간을 아끼려고 긴 쪽 900px로 줄여 둔다
        var k = Math.min(1, 900 / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k));
        var cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        var c = cv.getContext('2d');
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
        c.imageSmoothingQuality = 'high';
        c.drawImage(im, 0, 0, w, h);
        URL.revokeObjectURL(url);
        S.pat.photo = { data: cv.toDataURL('image/jpeg', 0.82), w: w, h: h };
        A.photoUi(); A.view.auto = true; A.changed();
      };
      im.onerror = function () { URL.revokeObjectURL(url); A.toast('사진을 읽지 못했습니다. JPG나 PNG 파일로 다시 해 보세요.'); };
      im.src = url;
    });
  }

  A.initTools = function () {
    initChips(); initPalette(); initView(); initList(); initExport(); initShapes(); initExamples(); initGrid(); initPhoto(); initSpeech();
  };

  A.version = '1.2.1';
  A.boot();
  $('verInfo').textContent = '코바늘 도안 메이커 ' + A.version + ' · 도안은 이 기기에만 저장되고 서버로 보내지 않습니다.';
  openFromHash();
  window.addEventListener('hashchange', openFromHash);
  // 앱처럼 설치되게, 그리고 열 때마다 새 판을 확인하게 (sw.js)
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { /* 설치 안 돼도 그대로 쓴다 */ });
})();
