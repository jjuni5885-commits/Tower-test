/* 화면의 뼈대: 상태, 입력 칸(줄 번호와 코수), 미리보기(확대, 이동, 눌러서 단 고르기), 저장
   창과 부가 기능은 tools.js 에 있다. */
(function () {
  'use strict';
  var DM = window.DM, Store = DM.Store, Grid = DM.Grid;
  function $(id) { return document.getElementById(id); }

  var A = DM.App = {};
  var S = A.S = { pat: null, list: [], ui: { tab: 'chart', lang: 'ko', follow: false, tool: 'brush', color: 1, sample: false } };
  var els = A.els = {};
  var view = A.view = { s: 1, x: 0, y: 0, auto: true, whole: false };
  var cur = A.cur = { model: null, sheet: null, line: 0, focused: false, hi: [], boxes: [] };
  var dirty = false, saveT = 0, toastT = 0;

  A.isGrid = function (t) { return t === 'color' || t === 'filet'; };
  A.symView = function (p) { return p.type === 'filet' && p.opt.filetView === 'sym'; };

  // ── 글자 폭 재기 (캔버스로 실제 글꼴을 잰다) ──
  var mctx = document.createElement('canvas').getContext('2d'), mcache = new Map();
  DM.measure = function (text, size, weight, font) {
    var f = DM.Draw.fontCss(size, weight, font), key = f + '|' + text, v = mcache.get(key);
    if (v == null) {
      mctx.font = f; v = mctx.measureText(text).width;
      if (mcache.size > 5000) mcache.clear();
      mcache.set(key, v);
    }
    return v;
  };
  A.clearMeasure = function () { mcache.clear(); };

  // ── 도안 한 장 꾸미기 (지금 도안뿐 아니라 저장된 도안도 같은 함수로) ──
  A.compose = function (p, cursorLine) {
    var model, sheet;
    if (A.isGrid(p.type)) {
      if (!p.grid) p.grid = Grid.make(24, 24, p.type === 'filet' ? ['#ffffff', '#262626'] : ['#f0e6cf', '#d9483b']);
      var filet = p.type === 'filet', g = p.grid;
      if (A.symView(p)) {
        model = DM.Model.build(Grid.filetText(g), 'rows', {});
        sheet = DM.Sheet.build({ name: p.name, notes: p.notes, opt: p.opt }, model);
      } else {
        model = { type: 'grid', rounds: [], kinds: [], colors: [], info: [], problems: 0, total: 0 };
        var cnt = Grid.counts(g), nm = Grid.names(g, filet), rows = [];
        if (filet) {
          var filled = 0;
          cnt.forEach(function (c, i) { if (i > 0) filled += c; });
          rows.push({ color: p.opt.ink, text: '채운 칸 ' + filled + '칸: 한길긴뜨기 3' });
          rows.push({ color: '#ffffff', text: '빈 칸 ' + cnt[0] + '칸: 사슬 2, 한길긴뜨기 1' });
          rows.push({ color: '#ffffff', text: '시작 사슬 ' + (g.w * 3 + 1) + '코, 단 첫머리 기둥코 3' });
        } else g.pal.forEach(function (h, i) { if (cnt[i]) rows.push({ color: h, text: nm[i] + '  ' + cnt[i] + '코' }); });
        var wl = null;
        if (p.opt.written) wl = filet ? DM.Model.written(DM.Model.build(Grid.filetText(g), 'rows', {}), p.opt.lang) : Grid.written(g, p.opt.lang);
        sheet = DM.Sheet.build(p, model, { chart: Grid.chart(g, p.opt, filet), legend: DM.Sheet.swatchLegend(filet ? '칸 설명' : '실 색', rows), written: wl });
      }
    } else {
      model = DM.Model.build(p.text, p.type, { cursorLine: cursorLine == null ? -1 : cursorLine });
      sheet = DM.Sheet.build(p, model);
    }
    return { model: model, sheet: sheet };
  };
  // 글 도안 (선택한 표기로)
  A.writtenLines = function (p, model, lang) {
    if (A.isGrid(p.type)) {
      if (p.type === 'filet') return DM.Model.written(DM.Model.build(Grid.filetText(p.grid), 'rows', {}), lang);
      return ['가로 ' + p.grid.w + '코, 세로 ' + p.grid.h + '단' + (p.grid.dir === 'tube' ? ' (원통)' : ' (왕복)')].concat(Grid.written(p.grid, lang));
    }
    return DM.Model.written(model, lang);
  };

  // ── 다시 그리기 예약 ──
  A.schedule = function () {
    if (dirty) return;
    dirty = true;
    requestAnimationFrame(function () { dirty = false; A.rebuild(); });
  };
  A.rebuild = function () {
    var p = S.pat, grid = A.isGrid(p.type), r = A.compose(p, cur.focused ? cur.line : -1);
    cur.model = r.model; cur.sheet = r.sheet;
    if (!grid) syncEditor();
    updateHi();
    drawStatus();
    drawWritten();
    drawFollow();
    if (view.auto) A.fit();
    A.render();
  };
  A.changed = function () {          // 내용이 바뀜: 그리고 저장
    S.ui.sample = false;
    A.schedule(); A.persist();
  };

  // ── 저장 ──
  A.persist = function () {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      S.pat.updatedAt = Date.now();
      for (var i = 0; i < S.list.length; i++) if (S.list[i].id === S.pat.id) S.list[i] = JSON.parse(JSON.stringify(S.pat));
      A.flush();
    }, 300);
  };
  A.flush = function () {
    var ok = Store.write({ v: 1, cur: S.pat, list: S.list, ui: { lang: S.ui.lang, sample: S.ui.sample } });
    if (!ok && !A.warnedStore) { A.warnedStore = true; A.toast('이 브라우저에는 저장할 수 없습니다. 내보내기의 "도안 파일"로 보관해 주세요.'); }
    return ok;
  };
  A.inList = function (id) { return S.list.some(function (p) { return p.id === id; }); };
  A.hasContent = function (p) { return !!(p.text.trim() || p.name.trim() || p.notes.trim() || p.grid || p.photo); };
  // 다른 도안으로 넘어가기 전에, 적던 것이 사라지지 않게 내 도안에 넣어 둔다
  A.keepCurrent = function () {
    var p = S.pat;
    if (S.ui.sample || !A.hasContent(p) || A.inList(p.id)) return false;
    S.list.unshift(JSON.parse(JSON.stringify(p)));
    return true;
  };
  A.open = function (p, asSample) {
    S.pat = Store.normalize(JSON.parse(JSON.stringify(p)));
    S.ui.sample = !!asSample;
    S.ui.follow = false;
    cur.line = 0; cur.hi = [];
    view.auto = true; view.whole = false;
    A.gUndo = []; A.gRedo = [];
    A.histReset();
    A.loadIntoUi();
    A.rebuild();
    A.flush();
  };

  // ── 글 되돌리기 (전화기에는 Ctrl+Z가 없어서 따로 둔다) ──
  var hist = [], hpos = -1, histT = 0;
  A.histReset = function () { hist = [S.pat.text]; hpos = 0; A.histUi(); };
  A.histPush = function () {
    clearTimeout(histT);
    var t = S.pat.text;
    if (hpos >= 0 && hist[hpos] === t) return;
    hist = hist.slice(0, hpos + 1); hist.push(t);
    if (hist.length > 150) hist.shift();
    hpos = hist.length - 1;
    A.histUi();
  };
  A.histSoon = function () { clearTimeout(histT); histT = setTimeout(A.histPush, 500); A.histUi(true); };
  A.histUi = function (pending) {
    if (!els.undoBtn) return;
    els.undoBtn.disabled = !(hpos > 0 || pending);
    els.redoBtn.disabled = !(hpos < hist.length - 1) || !!pending;
  };
  function histGo(d) {
    A.histPush();
    var n = hpos + d;
    if (n < 0 || n >= hist.length) return;
    hpos = n;
    S.pat.text = hist[hpos]; els.src.value = hist[hpos];
    cur.line = Math.min(cur.line, hist[hpos].split('\n').length - 1);
    A.histUi(); A.changed();
  }
  A.undo = function () { histGo(-1); };
  A.redo = function () { histGo(1); };

  // ── 알림 ──
  A.toast = function (msg, label, fn) {
    var t = els.toast;
    t.textContent = msg;
    if (label) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = label;
      b.onclick = function () { t.hidden = true; fn(); };
      t.appendChild(b);
    }
    t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.hidden = true; }, label ? 7000 : 3600);
  };
  A.dialog = function (d) {
    if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else d.setAttribute('open', '');
  };
  A.ask = function (text, yesLabel, fn) {
    $('askT').textContent = text;
    $('askYes').textContent = yesLabel || '확인';
    var d = $('dlgAsk');
    d.onclose = function () { if (d.returnValue === 'yes') fn(); d.returnValue = ''; };
    A.dialog(d);
  };

  // ════════ 입력 칸 ════════
  function lineOfPos(v, pos) { var n = 0; for (var i = 0; i < pos && i < v.length; i++) if (v.charCodeAt(i) === 10) n++; return n; }
  function lineRange(v, ln) {
    var a = 0, i;
    for (i = 0; i < ln; i++) { var nx = v.indexOf('\n', a); if (nx < 0) return [v.length, v.length]; a = nx + 1; }
    var b = v.indexOf('\n', a);
    return [a, b < 0 ? v.length : b];
  }

  function syncEditor() {
    var ta = els.src, lines = ta.value.split('\n'), mir = els.edMirror, i, d, info = cur.model.info || [];
    // 줄마다 높이를 재려고 같은 글꼴, 같은 폭의 거울에 옮겨 적는다 (긴 줄이 접혀도 번호가 맞게)
    while (mir.children.length > lines.length) mir.removeChild(mir.lastChild);
    while (mir.children.length < lines.length) mir.appendChild(document.createElement('div'));
    for (i = 0; i < lines.length; i++) { d = mir.children[i]; var t = lines[i] || '\u200b'; if (d.textContent !== t) d.textContent = t; }
    ta.style.height = 'auto';
    ta.style.height = ta.scrollHeight + 'px';
    var lh = parseFloat(getComputedStyle(ta).lineHeight) || 27, boxes = [];
    for (i = 0; i < lines.length; i++) { d = mir.children[i]; boxes.push({ top: d.offsetTop, h: d.offsetHeight }); }
    cur.boxes = boxes;

    var gut = els.edGut, cnt = els.edCnt;
    gut.textContent = ''; cnt.textContent = '';
    for (i = 0; i < lines.length; i++) {
      var inf = info[i];
      if (!inf || !boxes[i]) continue;
      var g = document.createElement('i'), c = null;
      g.style.top = boxes[i].top + 'px'; g.style.height = lh + 'px';
      if (inf.kind === 'round') { g.textContent = inf.label; if (i === cur.line) g.className = 'cur'; }
      else if (inf.kind === 'start' || inf.kind === 'color' || inf.kind === 'note') { g.textContent = inf.label; g.className = 'tag'; }
      if (g.textContent) gut.appendChild(g);
      if (inf.kind === 'round' || inf.kind === 'start') {
        c = document.createElement('i');
        c.textContent = inf.count + '코';
        var soft = inf.soft && cur.focused && i === cur.line;
        c.className = soft ? 'soft' : (inf.status === 'err' ? 'err' : inf.status === 'warn' ? 'warn' : '');
      } else if (inf.kind === 'color' && inf.color) {
        c = document.createElement('i'); c.className = 'sw'; c.style.setProperty('--sw', inf.color);
      } else if (inf.status === 'err') { c = document.createElement('i'); c.className = 'err'; c.textContent = '?'; }
      if (c) { c.style.top = boxes[i].top + 'px'; c.style.height = lh + 'px'; cnt.appendChild(c); }
    }
    var hl = els.edHl, b = boxes[cur.line], ci = info[cur.line];
    if (b && ci && (ci.kind === 'round' || ci.kind === 'start')) { hl.style.top = (b.top + 3) + 'px'; hl.style.height = (b.h - 6) + 'px'; }
    else hl.style.height = '0px';
  }

  function updateHi() {
    var m = cur.model, out = [];
    if (S.ui.follow) {
      if (m.rounds.length) { S.pat.at = Math.max(0, Math.min(S.pat.at, m.rounds.length - 1)); out.push(S.pat.at); }
    } else if (!A.isGrid(S.pat.type)) {
      m.rounds.forEach(function (r, i) { if (r.ln === cur.line) out.push(i); });
    }
    cur.hi = out;
  }

  function drawStatus() {
    var p = S.pat, m = cur.model, st = els.status, ul = els.msgs;
    if (A.isGrid(p.type)) {
      var g = p.grid, extra = '';
      if (p.type === 'filet') extra = ' · 시작 사슬 <b>' + (g.w * 3 + 1) + '코</b>';
      els.gStatus.innerHTML = '가로 <b>' + g.w + '코</b>, 세로 <b>' + g.h + '단</b>' + extra;
      return;
    }
    if (!m.rounds.length) st.textContent = '한 줄에 한 단씩 적으면 오른쪽에 코수가 나옵니다.';
    else if (S.ui.sample) st.innerHTML = '<b>예시 도안</b>입니다. 고쳐 보거나 지우고 내 도안을 적어 보세요.';
    else {
      var probs = 0;
      m.info.forEach(function (x, i) { if (x && x.msg && (x.status === 'warn' || x.status === 'err') && !(x.soft && cur.focused && i === cur.line)) probs++; });
      st.innerHTML = '<b>' + m.rounds.length + '단</b>, 마지막 단 <b>' + m.total + '코</b> · ' +
        (probs ? '확인할 곳 <b>' + probs + '군데</b>' : '<span class="ok">코수가 모두 맞습니다</span>');
    }
    ul.textContent = '';
    var shown = 0;
    if (m.notice) {
      var nl = document.createElement('li'), ns = document.createElement('span');
      ns.textContent = m.notice; nl.appendChild(ns); nl.style.cursor = 'default'; nl.className = 'info';
      ul.appendChild(nl);
    }
    m.info.forEach(function (x, i) {
      if (!x || !x.msg || (x.status !== 'warn' && x.status !== 'err')) return;
      if (x.soft && cur.focused && i === cur.line) return;
      if (++shown > 4) return;
      var li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span');
      li.className = x.status;
      b.textContent = x.kind === 'round' ? x.label + '단' : (i + 1) + '째 줄';
      s.textContent = x.msg;
      li.appendChild(b); li.appendChild(s);
      li.onclick = function () { A.gotoLine(i, true); };
      ul.appendChild(li);
    });
    // 코수는 맞지만 읽지 않고 넘어간 말이 있는 줄 (확인할 곳으로 세지 않는다)
    m.info.forEach(function (x, i) {
      if (!x || !x.hint || (cur.focused && i === cur.line) || ++shown > 4) return;
      var li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span');
      li.className = 'info';
      b.textContent = x.label + '단';
      s.textContent = x.hint;
      li.appendChild(b); li.appendChild(s);
      li.onclick = function () { A.gotoLine(i, true); };
      ul.appendChild(li);
    });
  }

  function drawWritten() {
    if (S.ui.tab !== 'text') return;
    els.written.textContent = A.writtenLines(S.pat, cur.model, S.ui.lang).join('\n') || '아직 적은 단이 없습니다.';
  }

  function drawFollow() {
    var on = S.ui.follow && !A.isGrid(S.pat.type) && S.ui.tab === 'chart';
    els.followBar.hidden = !on;
    els.btnFollow.setAttribute('aria-pressed', S.ui.follow ? 'true' : 'false');
    if (!on) return;
    var R = cur.model.rounds, r = R[S.pat.at];
    if (!r) { els.fNo.textContent = '단 없음'; els.fText.textContent = '먼저 도안을 적어 주세요.'; return; }
    els.fNo.textContent = r.no + '단 / ' + R.length + '단';
    var body = DM.Model.fmtItems(r.items, S.ui.lang === 'en' ? 'en' : S.ui.lang === 'sh' ? 'sh' : 'ko', cur.model.type === 'rows');
    els.fText.textContent = body + '  → ' + r.n + '코';
  }

  // 줄로 이동. focus=true면 글자판도 올린다(전화기에서는 메시지를 눌렀을 때만)
  A.gotoLine = function (ln, focus) {
    var ta = els.src, rg = lineRange(ta.value, ln);
    cur.line = ln;
    try { ta.setSelectionRange(rg[1], rg[1]); } catch (e) { /* 일부 브라우저는 숨은 칸에서 막는다 */ }
    if (focus) ta.focus();
    A.schedule();
    var b = cur.boxes[ln];
    if (b && els.side.scrollHeight > els.side.clientHeight) {
      var y = els.ed.offsetTop + b.top - els.side.clientHeight / 2;
      els.side.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  };

  function onCursor() {
    var ta = els.src, ln = lineOfPos(ta.value, ta.selectionStart);
    if (ln !== cur.line) { cur.line = ln; A.schedule(); }
  }

  /* 낱말 넣기. 앞에 쉼표를 알아서 붙이고, 적다 만 낱말이면 바꿔 넣는다.
     mode: 'word'(기호 이름) | 'raw'(그대로) | 'wrap'(괄호로 감싸기) | 'line'(새 줄) */
  // 글 바꿔 넣기. 입력 칸에 커서가 있으면 되돌리기(Ctrl+Z)가 되는 방식으로 넣는다
  function replaceRange(a, b, text) {
    var ta = els.src, done = false;
    if (cur.focused && document.activeElement === ta) {
      ta.setSelectionRange(a, b);
      try { done = document.execCommand('insertText', false, text); } catch (e) { done = false; }
    }
    if (!done) ta.setRangeText(text, a, b, 'end');
  }
  A.insert = function (text, mode) {
    var ta = els.src, v = ta.value, a = ta.selectionStart, b = ta.selectionEnd;
    if (a == null || !cur.focused) { var rg = lineRange(v, cur.line); a = b = rg[1]; }
    if (mode === 'wrap') {
      var sel = v.slice(a, b);
      replaceRange(a, b, '(' + sel + ')*6');
      if (!sel) ta.setSelectionRange(a + 1, a + 1);
    } else if (mode === 'line') {
      var e = lineRange(v, lineOfPos(v, a))[1];
      replaceRange(e, e, '\n');
    } else if (mode === 'raw') {
      replaceRange(a, b, text);
    } else {
      var ls = v.lastIndexOf('\n', a - 1) + 1, before = v.slice(ls, a), trimmed = before.replace(/\s+$/, '');
      var m = /([가-힣a-zA-Z]+)$/.exec(trimmed);
      if (m && m[1].length < text.length && text.indexOf(m[1]) === 0) trimmed = trimmed.slice(0, -m[1].length).replace(/\s+$/, '');
      var sep = !trimmed ? '' : /[(\[{]$/.test(trimmed) ? '' : /[,:：*×+]$/.test(trimmed) ? ' ' : ', ';
      if (/^\s*[)\]}]/.test(v.slice(b))) text = text.replace(/\s+$/, '');     // 괄호 안에서는 끝 공백을 붙이지 않는다
      replaceRange(ls + trimmed.length, b, sep + text);
    }
    cur.line = lineOfPos(ta.value, ta.selectionStart);
    S.pat.text = ta.value;
    A.histPush();
    A.changed();
  };

  // ════════ 미리보기 ════════
  function targetRect() {
    var sh = cur.sheet, tb = null, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    if (view.whole) return { x: 0, y: 0, w: sh.w, h: sh.h };
    sh.blocks.forEach(function (b) {
      if (b.kind === 'title' && !tb) tb = b;
      if (b.kind !== 'chart') return;
      x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x + b.w); y0 = Math.min(y0, b.y); y1 = Math.max(y1, b.y + b.h);
    });
    if (x0 === Infinity) return { x: 0, y: 0, w: sh.w, h: sh.h };
    if (tb) { x0 = Math.min(x0, tb.x); x1 = Math.max(x1, tb.x + tb.w); y0 = tb.y; }
    return { x: x0 - 12, y: y0 - 10, w: x1 - x0 + 24, h: y1 - y0 + 20 };
  }
  A.fit = function () {
    var cv = els.cv, cw = cv.clientWidth, ch = cv.clientHeight, t = targetRect();
    if (!cw || !ch) return;
    var padT = 54, padB = S.ui.follow && !els.followBar.hidden ? 116 : 50, padX = 10;
    var s = Math.min((cw - 2 * padX) / t.w, (ch - padT - padB) / t.h, 1.9);
    s = Math.max(s, 0.04);
    view.s = s;
    view.x = (cw - t.w * s) / 2 - t.x * s;
    view.y = padT + Math.max(0, (ch - padT - padB - t.h * s) / 2) - t.y * s;
  };
  A.render = function () {
    var cv = els.cv, sh = cur.sheet;
    if (!sh) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 3), cw = cv.clientWidth, ch = cv.clientHeight;
    if (!cw || !ch) return;
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    ctx.save();
    ctx.translate(view.x, view.y); ctx.scale(view.s, view.s);
    ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 5;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, sh.w, sh.h);
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    var marks = [];
    cur.hi.forEach(function (ri) { if (sh.marks[ri]) marks.push(sh.marks[ri]); });
    if (marks.length) DM.Draw.toCanvas(ctx, marks);
    DM.Draw.toCanvas(ctx, sh.items);
    ctx.restore();
    els.zoomPct.textContent = Math.round(view.s * 100) + '%';
  };
  A.zoomAt = function (px, py, f) {
    var s = Math.max(0.04, Math.min(8, view.s * f)), k = s / view.s;
    view.x = px - (px - view.x) * k; view.y = py - (py - view.y) * k; view.s = s; view.auto = false;
    A.render();
  };
  function toSheet(px, py) { return { x: (px - view.x) / view.s, y: (py - view.y) / view.s }; }
  A.cellAt = function (px, py) {
    var sh = cur.sheet, cb = null, ch = sh.chart, p = toSheet(px, py);
    sh.blocks.forEach(function (b) { if (b.kind === 'chart') cb = b; });
    if (!cb || !ch.grid) return null;
    return [Math.floor((p.x - cb.x - ch.ox) / ch.cell), Math.floor((p.y - cb.y - ch.oy) / ch.cell)];
  };

  function tap(px, py) {
    if (A.symView(S.pat)) { A.toast('칸을 고치려면 왼쪽에서 "칸으로 보기"를 눌러 주세요.'); return; }
    var p = toSheet(px, py), best = -1, bd = Math.pow(22 / view.s + 6, 2);
    cur.sheet.hits.forEach(function (h) { var d = (h.x - p.x) * (h.x - p.x) + (h.y - p.y) * (h.y - p.y); if (d < bd) { bd = d; best = h.r; } });
    if (best < 0) return;
    if (S.ui.follow) { S.pat.at = best; A.schedule(); A.persist(); }
    else A.gotoLine(cur.model.rounds[best].ln, false);
  }

  function bindCanvas() {
    var cv = els.cv, ptrs = new Map(), drag = null, pinch = null, moved = 0, t0 = 0, painting = false, last = null;
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function two() { var a = Array.from(ptrs.values()); return { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1, cx: (a[0].x + a[1].x) / 2, cy: (a[0].y + a[1].y) / 2 }; }
    function canPaint() { return A.isGrid(S.pat.type) && S.ui.tab === 'chart' && S.ui.tool !== 'pan' && !A.symView(S.pat); }

    cv.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 오래된 브라우저 */ }
      var p = pos(e);
      ptrs.set(e.pointerId, p);
      if (ptrs.size === 1) {
        moved = 0; t0 = Date.now();
        drag = { x: p.x, y: p.y, vx: view.x, vy: view.y };
        if (canPaint()) { painting = true; last = null; A.gridStroke(p.x, p.y, true); }
        else cv.classList.add('drag');
      } else if (ptrs.size === 2) {
        if (painting) { painting = false; A.gridStrokeCancel(); }
        var t = two();
        pinch = { d: t.d, cx: t.cx, cy: t.cy, s: view.s, vx: view.x, vy: view.y };
      }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!ptrs.has(e.pointerId)) return;
      var p = pos(e);
      ptrs.set(e.pointerId, p);
      if (pinch && ptrs.size >= 2) {
        var t = two(), s = Math.max(0.04, Math.min(8, pinch.s * t.d / pinch.d)), k = s / pinch.s;
        view.s = s;
        view.x = t.cx - (pinch.cx - pinch.vx) * k; view.y = t.cy - (pinch.cy - pinch.vy) * k;
        view.auto = false;
        A.render();
        return;
      }
      if (!drag) return;
      moved = Math.max(moved, Math.hypot(p.x - drag.x, p.y - drag.y));
      if (painting) { A.gridStroke(p.x, p.y, false); return; }
      if (moved > 4) { view.x = drag.vx + (p.x - drag.x); view.y = drag.vy + (p.y - drag.y); view.auto = false; A.render(); }
    });
    function up(e) {
      if (!ptrs.has(e.pointerId)) return;
      var p = ptrs.get(e.pointerId);
      ptrs.delete(e.pointerId);
      if (pinch) { if (ptrs.size < 2) { pinch = null; drag = null; } return; }
      if (painting) { painting = false; A.gridStrokeEnd(); }
      else if (drag && moved < 6 && Date.now() - t0 < 500 && e.type === 'pointerup') tap(p.x, p.y);
      drag = null;
      cv.classList.remove('drag');
    }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', function (e) {
      e.preventDefault();
      var p = pos(e);
      A.zoomAt(p.x, p.y, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)));
    }, { passive: false });
    cv.addEventListener('dblclick', function () { view.auto = true; A.fit(); A.render(); });
    if (window.ResizeObserver) new ResizeObserver(function () { if (view.auto) A.fit(); A.render(); }).observe(els.stage);
    else window.addEventListener('resize', function () { if (view.auto) A.fit(); A.render(); });
  }

  // ════════ 화면에 값 넣기, 단추 잇기 ════════
  function setSeg(box, attr, val) {
    Array.prototype.forEach.call(box.querySelectorAll('button'), function (b) { b.classList.toggle('on', b.getAttribute(attr) === String(val)); });
  }
  A.setSeg = setSeg;

  A.loadIntoUi = function () {
    var p = S.pat, grid = A.isGrid(p.type);
    els.name.value = p.name;
    els.src.value = p.text;
    els.notes.value = p.notes;
    setSeg(els.types, 'data-type', p.type);
    els.textPanel.hidden = grid;
    els.gridPanel.hidden = !grid;
    els.cv.classList.toggle('paint', grid && S.ui.tool !== 'pan' && !A.symView(p));
    els.btnFollow.hidden = grid;
    if (grid && A.gridUi) A.gridUi();
    if (A.photoUi) A.photoUi();
    A.setTab(S.ui.tab);
  };
  A.setTab = function (tab) {
    S.ui.tab = tab;
    els.tabChart.classList.toggle('on', tab === 'chart'); els.tabChart.setAttribute('aria-selected', tab === 'chart');
    els.tabText.classList.toggle('on', tab === 'text'); els.tabText.setAttribute('aria-selected', tab === 'text');
    els.textPane.hidden = tab !== 'text';
    document.querySelector('.zoom').hidden = tab !== 'chart';
    setSeg(els.textPane.querySelector('.seg'), 'data-lang', S.ui.lang);
    drawWritten(); drawFollow();
  };
  A.setType = function (type) {
    var p = S.pat;
    if (p.type === type) return;
    var toGrid = A.isGrid(type);
    if (toGrid && !p.grid) p.grid = Grid.make(24, 24, type === 'filet' ? ['#ffffff', '#262626'] : ['#f0e6cf', '#d9483b']);
    p.type = type;
    S.ui.follow = false;
    view.auto = true;
    A.loadIntoUi();
    A.changed();
  };

  function bind() {
    ['top', 'name', 'btnList', 'btnSave', 'btnExport', 'stage', 'tabChart', 'tabText', 'btnFollow', 'btnView', 'btnPal', 'cv', 'zoomOut', 'zoomPct',
      'zoomIn', 'zoomFit', 'followBar', 'fPrev', 'fNo', 'fText', 'fNext', 'textPane', 'btnCopy', 'written', 'side', 'types', 'textPanel', 'btnShape',
      'btnEx', 'btnHelp', 'btnMic', 'ed', 'edHl', 'edGut', 'src', 'edCnt', 'edMirror', 'chips', 'status', 'msgs', 'gridPanel', 'gStatus', 'notes',
      'pal', 'palClose', 'palSearch', 'palList', 'toast'].forEach(function (id) { els[id] = $(id); });

    els.name.addEventListener('input', function () { S.pat.name = els.name.value; A.changed(); });
    els.notes.addEventListener('input', function () { S.pat.notes = els.notes.value; A.changed(); });

    var ta = els.src;
    ta.addEventListener('input', function () { S.pat.text = ta.value; cur.line = lineOfPos(ta.value, ta.selectionStart); A.histSoon(); A.changed(); });
    ta.addEventListener('focus', function () {
      cur.focused = true;
      if (window.matchMedia('(max-width: 760px)').matches) document.body.classList.add('typing');
      onCursor(); A.schedule();
    });
    ta.addEventListener('blur', function () { cur.focused = false; document.body.classList.remove('typing'); A.schedule(); });
    ['keyup', 'click', 'select'].forEach(function (ev) { ta.addEventListener(ev, onCursor); });
    document.addEventListener('selectionchange', function () { if (document.activeElement === ta) onCursor(); });

    els.types.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) A.setType(b.getAttribute('data-type')); });
    els.tabChart.onclick = function () { A.setTab('chart'); A.render(); };
    els.tabText.onclick = function () { A.setTab('text'); };
    els.textPane.querySelector('.seg').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      S.ui.lang = b.getAttribute('data-lang'); A.setTab('text'); A.flush();
    });
    els.btnFollow.onclick = function () {
      S.ui.follow = !S.ui.follow;
      if (S.ui.follow) A.setTab('chart');
      view.auto = true;
      A.schedule();
    };
    els.fPrev.onclick = function () { S.pat.at = Math.max(0, S.pat.at - 1); A.schedule(); A.persist(); };
    els.fNext.onclick = function () { S.pat.at = Math.min(cur.model.rounds.length - 1, S.pat.at + 1); A.schedule(); A.persist(); };

    els.zoomIn.onclick = function () { A.zoomAt(els.cv.clientWidth / 2, els.cv.clientHeight / 2, 1.25); };
    els.zoomOut.onclick = function () { A.zoomAt(els.cv.clientWidth / 2, els.cv.clientHeight / 2, 0.8); };
    els.zoomFit.onclick = function () {       // 한 번 누르면 차트에 맞춤, 또 누르면 도안지 전체
      view.whole = view.auto ? !view.whole : false;
      view.auto = true; A.fit(); A.render();
    };
    els.btnPal.onclick = function () { els.pal.classList.toggle('open'); };
    els.palClose.onclick = function () { els.pal.classList.remove('open'); };

    // 창: 바깥을 누르면 닫힌다
    Array.prototype.forEach.call(document.querySelectorAll('dialog'), function (d) {
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    });
    document.addEventListener('keydown', function (e) {
      if (!S.ui.follow || e.target.closest('input, textarea, dialog')) return;
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); els.fNext.click(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); els.fPrev.click(); }
    });
    window.addEventListener('pagehide', A.flush);
    bindCanvas();
  }

  A.boot = function () {
    bind();
    var d = Store.read(), first = !d || !d.cur;
    if (d && Array.isArray(d.list)) S.list = d.list.slice(0, 300).map(Store.normalize);
    if (d && d.ui && typeof d.ui.lang === 'string' && ['ko', 'sh', 'en'].indexOf(d.ui.lang) >= 0) S.ui.lang = d.ui.lang;
    if (first) {
      var ex = DM.Shapes.EXAMPLES[0], p = Store.newPattern(ex.type);
      p.name = '인형 머리'; p.text = ex.text; p.notes = ex.notes;
      S.pat = p; S.ui.sample = true;
    } else { S.pat = Store.normalize(d.cur); S.ui.sample = !!(d.ui && d.ui.sample); }
    A.gUndo = []; A.gRedo = [];
    if (A.initTools) A.initTools();
    A.histReset();
    DM.onImage = A.schedule;      // 표지 사진이 다 읽히면 다시 그린다
    A.loadIntoUi();
    A.rebuild();
    // 웹 글꼴이 도착하면 글자 폭이 달라지므로 다시 잰다
    if (document.fonts && document.fonts.addEventListener) {
      document.fonts.addEventListener('loadingdone', function () { A.clearMeasure(); A.schedule(); });
      if (document.fonts.ready) document.fonts.ready.then(function () { A.clearMeasure(); A.schedule(); });
    }
    window.__cr = A;      // 시험용 손잡이
  };
})();
